import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import type { ClosedTrade, DailyRiskState, OrderResult, PositionState, SignalDecision } from "../../domain/entities/trading.js";
import type { DashboardSnapshot, TradingRepository } from "../../domain/repositories/trading-repository.js";

export class PostgresTradingRepository implements TradingRepository {
  constructor(private readonly pool: Pool) {}

  async saveSignal(signal: SignalDecision): Promise<void> {
    await this.ensureStock(signal.symbol, signal.exchange);
    await this.pool.query(
      `
        INSERT INTO signals (id, stock_id, strategy_name, signal_type, status, confidence_score, rationale, snapshot, generated_at)
        SELECT $1, id, $2, 'BUY', $3, $4, $5::jsonb, $6::jsonb, $7
        FROM stocks
        WHERE symbol = $8
      `,
      [
        signal.id,
        signal.strategyName,
        signal.status,
        signal.confidenceScore,
        JSON.stringify({ reasons: signal.reasons }),
        JSON.stringify(signal.metadata),
        signal.detectedAt,
        signal.symbol
      ]
    );
  }

  async saveOrder(signalId: string | undefined, order: OrderResult, symbol: string): Promise<void> {
    await this.pool.query(
      `
        INSERT INTO orders (id, external_order_id, broker, stock_id, signal_id, side, order_type, status, quantity, filled_price, placed_at, metadata)
        SELECT $1, $2, $3, id, $4, 'BUY', 'MARKET', $5, 0, $6, NOW(), '{}'::jsonb
        FROM stocks
        WHERE symbol = $7
      `,
      [randomUUID(), order.externalOrderId ?? order.id, "platform", signalId, order.status, order.averagePrice ?? null, symbol]
    );
  }

  async upsertPosition(position: PositionState): Promise<void> {
    await this.ensureStock(position.symbol, position.exchange);
    await this.pool.query(
      `
        INSERT INTO positions (
          id, stock_id, broker, mode, side, quantity, entry_price, current_price, stop_loss_price,
          trailing_stop_price, vwap_at_entry, highest_price, status, opened_at, closed_at, metadata
        )
        SELECT
          $1, id, 'platform', $2, 'BUY', $3, $4, $5, $6,
          $7, $8, $9, $10, $11, $12, '{}'::jsonb
        FROM stocks
        WHERE symbol = $13
        ON CONFLICT (id) DO UPDATE
        SET current_price = EXCLUDED.current_price,
            stop_loss_price = EXCLUDED.stop_loss_price,
            trailing_stop_price = EXCLUDED.trailing_stop_price,
            highest_price = EXCLUDED.highest_price,
            status = EXCLUDED.status,
            closed_at = EXCLUDED.closed_at
      `,
      [
        position.id,
        position.mode,
        position.quantity,
        position.entryPrice,
        position.currentPrice,
        position.stopLossPrice,
        position.trailingStopPrice,
        position.vwapAtEntry,
        position.highestPrice,
        position.status,
        position.openedAt,
        position.closedAt ?? null,
        position.symbol
      ]
    );
  }

  async closePosition(positionId: string, closePrice: number, _reason: string, closedAt: Date): Promise<void> {
    await this.pool.query(
      `
        UPDATE positions
        SET current_price = $2,
            status = 'CLOSED',
            closed_at = $3
        WHERE id = $1
      `,
      [positionId, closePrice, closedAt]
    );
  }

  async recordClosedTrade(trade: ClosedTrade): Promise<void> {
    await this.pool.query(
      `
        INSERT INTO trades (id, position_id, entry_order_id, gross_pnl, net_pnl, fees, return_pct, exit_reason)
        VALUES ($1, $2, $3, $4, $5, 0, $6, $7)
      `,
      [randomUUID(), trade.positionId, randomUUID(), trade.pnl, trade.pnl, trade.returnPct, trade.exitReason]
    );
  }

  async listOpenPositions(): Promise<PositionState[]> {
    const result = await this.pool.query(
      `
        SELECT
          p.id,
          s.symbol,
          s.exchange,
          p.mode,
          p.quantity,
          p.entry_price,
          p.current_price,
          p.stop_loss_price,
          p.trailing_stop_price,
          p.highest_price,
          p.vwap_at_entry,
          p.status,
          p.opened_at,
          p.closed_at
        FROM positions p
        INNER JOIN stocks s ON s.id = p.stock_id
        WHERE p.status = 'OPEN'
        ORDER BY p.opened_at DESC
      `
    );

    return result.rows.map((row) => ({
      id: row.id,
      symbol: row.symbol,
      exchange: row.exchange,
      mode: row.mode,
      quantity: Number(row.quantity),
      entryPrice: Number(row.entry_price),
      currentPrice: Number(row.current_price),
      stopLossPrice: Number(row.stop_loss_price),
      trailingStopPrice: Number(row.trailing_stop_price),
      highestPrice: Number(row.highest_price),
      vwapAtEntry: Number(row.vwap_at_entry),
      status: row.status,
      openedAt: row.opened_at,
      closedAt: row.closed_at ?? undefined
    }));
  }

  async getDailyRiskState(day: string, startingCapital: number): Promise<DailyRiskState> {
    const result = await this.pool.query(
      `SELECT realized_pnl, consecutive_losses, risk_state FROM daily_statistics WHERE trading_day = $1`,
      [day]
    );

    if (result.rows.length === 0) {
      return {
        capital: startingCapital,
        realizedPnl: 0,
        consecutiveLosses: 0,
        openPositions: 0,
        halted: false
      };
    }

    const openPositions = (await this.listOpenPositions()).length;
    return {
      capital: startingCapital,
      realizedPnl: Number(result.rows[0].realized_pnl),
      consecutiveLosses: Number(result.rows[0].consecutive_losses),
      openPositions,
      halted: Boolean(result.rows[0].risk_state?.halted ?? false)
    };
  }

  async saveDailyRiskState(day: string, state: DailyRiskState): Promise<void> {
    await this.pool.query(
      `
        INSERT INTO daily_statistics (
          id, trading_day, starting_capital, ending_capital, realized_pnl, unrealized_pnl,
          total_trades, winning_trades, losing_trades, consecutive_losses, max_drawdown, risk_state
        )
        VALUES ($1, $2, $3, $4, $5, 0, 0, 0, 0, $6, 0, $7::jsonb)
        ON CONFLICT (trading_day) DO UPDATE
        SET ending_capital = EXCLUDED.ending_capital,
            realized_pnl = EXCLUDED.realized_pnl,
            consecutive_losses = EXCLUDED.consecutive_losses,
            risk_state = EXCLUDED.risk_state,
            updated_at = NOW()
      `,
      [
        randomUUID(),
        day,
        state.capital,
        state.capital + state.realizedPnl,
        state.realizedPnl,
        state.consecutiveLosses,
        JSON.stringify({ halted: state.halted })
      ]
    );
  }

  async getDashboardSnapshot(day: string, startingCapital: number): Promise<DashboardSnapshot> {
    const [signalsResult, tradesResult] = await Promise.all([
      this.pool.query(
        `
          SELECT sg.id, s.symbol, s.exchange, sg.strategy_name, sg.status, sg.confidence_score, sg.rationale, sg.snapshot, sg.generated_at
          FROM signals sg
          INNER JOIN stocks s ON s.id = sg.stock_id
          ORDER BY sg.generated_at DESC
          LIMIT 10
        `
      ),
      this.pool.query(
        `
          SELECT position_id, net_pnl, return_pct, exit_reason, created_at
          FROM trades
          ORDER BY created_at DESC
          LIMIT 20
        `
      )
    ]);

    return {
      recentSignals: signalsResult.rows.map((row) => ({
        id: row.id,
        symbol: row.symbol,
        exchange: row.exchange,
        strategyName: row.strategy_name,
        status: row.status,
        confidenceScore: Number(row.confidence_score),
        reasons: row.rationale?.reasons ?? [],
        entryPrice: Number(row.snapshot?.entryPrice ?? 0),
        stopLossPrice: Number(row.snapshot?.stopLossPrice ?? 0),
        trailingStopPct: Number(row.snapshot?.trailingStopPct ?? 0.01),
        detectedAt: row.generated_at,
        metadata: row.snapshot ?? {}
      })),
      activePositions: await this.listOpenPositions(),
      dailyRiskState: await this.getDailyRiskState(day, startingCapital),
      trades: tradesResult.rows.map((row) => ({
        positionId: row.position_id,
        symbol: "",
        pnl: Number(row.net_pnl),
        returnPct: Number(row.return_pct),
        exitReason: row.exit_reason,
        closedAt: row.created_at
      }))
    };
  }

  private async ensureStock(symbol: string, exchange: "NSE" | "BSE"): Promise<void> {
    await this.pool.query(
      `
        INSERT INTO stocks (id, symbol, exchange, name)
        VALUES ($1, $2, $3, $2)
        ON CONFLICT (symbol) DO NOTHING
      `,
      [randomUUID(), symbol, exchange]
    );
  }
}
