import { randomUUID } from "node:crypto";
import type { DashboardDto } from "@momentum/shared";
import type { MarketSnapshot } from "../../domain/entities/market.js";
import type { ClosedTrade, DailyRiskState, PositionState } from "../../domain/entities/trading.js";
import type { TradingRepository } from "../../domain/repositories/trading-repository.js";
import type { AiSignalFilter } from "../../domain/services/ai-signal-filter.js";
import type { Broker } from "../../domain/services/broker.js";
import type { MarketDataProvider } from "../../domain/services/market-data.js";
import { RiskManager } from "../risk/risk-manager.js";
import { MomentumBreakoutStrategy } from "../strategy/momentum-breakout-strategy.js";

export class TradingSessionService {
  constructor(
    private readonly marketDataProvider: MarketDataProvider,
    private readonly broker: Broker,
    private readonly strategy: MomentumBreakoutStrategy,
    private readonly riskManager: RiskManager,
    private readonly aiSignalFilter: AiSignalFilter,
    private readonly repository: TradingRepository,
    private readonly capital: number,
    private readonly mode: "paper" | "live"
  ) {}

  async runScanCycle(now = new Date()): Promise<{ evaluated: number; executed: number; rejected: number }> {
    const day = now.toISOString().slice(0, 10);
    let riskState = await this.repository.getDailyRiskState(day, this.capital);
    const riskGate = this.riskManager.canOpenNewPosition(riskState);

    if (!riskGate.allowed) {
      return { evaluated: 0, executed: 0, rejected: 0 };
    }

    const universe = await this.marketDataProvider.listUniverse();
    const snapshots = await this.marketDataProvider.getSnapshots(universe);
    const topMovers = this.rankMomentum(snapshots).slice(0, 30);
    let executed = 0;
    let rejected = 0;

    for (const snapshot of topMovers) {
      const currentGate = this.riskManager.canOpenNewPosition(riskState);
      if (!currentGate.allowed) {
        break;
      }

      const signal = this.strategy.evaluate(snapshot, { now, capital: this.capital });
      if (!signal) {
        continue;
      }

      const assessment = this.aiSignalFilter.assess(snapshot, signal);
      signal.confidenceScore = assessment.score;
      signal.reasons = [...signal.reasons, ...assessment.reasons];
      signal.status = assessment.accepted ? "accepted" : "rejected";
      await this.repository.saveSignal(signal);

      if (!assessment.accepted) {
        rejected += 1;
        continue;
      }

      const plan = this.riskManager.buildPositionPlan(signal);
      const order = await this.withRetries(() =>
        this.broker.placeOrder({
          symbol: signal.symbol,
          exchange: signal.exchange,
          side: "BUY",
          quantity: plan.quantity,
          orderType: "MARKET",
          productType: "INTRADAY",
          mode: this.mode
        })
      );

      await this.repository.saveOrder(signal.id, order, signal.symbol);
      if (order.status !== "FILLED" && order.status !== "PLACED") {
        rejected += 1;
        continue;
      }

      const fillPrice = order.averagePrice ?? signal.entryPrice;
      const position: PositionState = {
        id: randomUUID(),
        symbol: signal.symbol,
        exchange: signal.exchange,
        mode: this.mode,
        quantity: plan.quantity,
        entryPrice: fillPrice,
        currentPrice: fillPrice,
        stopLossPrice: signal.stopLossPrice,
        trailingStopPrice: fillPrice * (1 - signal.trailingStopPct),
        highestPrice: fillPrice,
        vwapAtEntry: snapshot.vwap,
        status: "OPEN",
        openedAt: now
      };

      await this.repository.upsertPosition(position);
      riskState = {
        ...riskState,
        openPositions: riskState.openPositions + 1
      };
      await this.repository.saveDailyRiskState(day, riskState);
      executed += 1;
    }

    return {
      evaluated: topMovers.length,
      executed,
      rejected
    };
  }

  async manageOpenPositions(now = new Date()): Promise<{ closed: number }> {
    const day = now.toISOString().slice(0, 10);
    const positions = await this.repository.listOpenPositions();
    let riskState = await this.repository.getDailyRiskState(day, this.capital);
    let closed = 0;

    if (positions.length === 0) {
      return { closed };
    }

    const snapshots = await this.marketDataProvider.getSnapshots(
      positions.map((position) => ({
        symbol: position.symbol,
        exchange: position.exchange
      }))
    );
    const bySymbol = new Map(snapshots.map((snapshot) => [snapshot.symbol, snapshot]));

    for (const position of positions) {
      const snapshot = bySymbol.get(position.symbol);
      if (!snapshot) {
        continue;
      }

      const updatedPosition = this.refreshTrailingStop(position, snapshot);
      await this.repository.upsertPosition(updatedPosition);

      const exitReason = this.strategy.shouldExit(
        {
          currentPrice: snapshot.lastPrice,
          trailingStopPrice: updatedPosition.trailingStopPrice,
          vwap: snapshot.vwap,
          recentVolumes: snapshot.candles1m.slice(-10).map((candle) => candle.volume)
        },
        now
      );

      if (!exitReason) {
        continue;
      }

      const exitOrder = await this.withRetries(() =>
        this.broker.placeOrder({
          symbol: position.symbol,
          exchange: position.exchange,
          side: "SELL",
          quantity: position.quantity,
          orderType: "MARKET",
          productType: "INTRADAY",
          mode: this.mode
        })
      );

      await this.repository.saveOrder(undefined, exitOrder, position.symbol);
      const closePrice = exitOrder.averagePrice ?? snapshot.lastPrice;
      await this.repository.closePosition(position.id, closePrice, exitReason, now);

      const trade: ClosedTrade = {
        positionId: position.id,
        symbol: position.symbol,
        pnl: (closePrice - position.entryPrice) * position.quantity,
        returnPct: (closePrice - position.entryPrice) / position.entryPrice,
        exitReason,
        closedAt: now
      };
      await this.repository.recordClosedTrade(trade);
      riskState = this.riskManager.registerClosedTrade(riskState, trade);
      await this.repository.saveDailyRiskState(day, riskState);
      closed += 1;
    }

    return { closed };
  }

  async getDashboard(now = new Date()): Promise<DashboardDto> {
    const day = now.toISOString().slice(0, 10);
    const dashboard = await this.repository.getDashboardSnapshot(day, this.capital);
    const universe = await this.marketDataProvider.listUniverse();
    const snapshots = await this.marketDataProvider.getSnapshots(universe);
    const ordered = this.rankMomentum(snapshots);
    const losers = [...snapshots].sort((a, b) => this.dayChangePct(a) - this.dayChangePct(b)).slice(0, 8);
    const volumeBreakouts = [...snapshots]
      .sort((a, b) => this.volumeSurge(b) - this.volumeSurge(a))
      .slice(0, 8);

    return {
      topGainers: ordered.slice(0, 8).map((snapshot) => this.toSnapshotDto(snapshot)),
      topLosers: losers.map((snapshot) => this.toSnapshotDto(snapshot)),
      volumeBreakouts: volumeBreakouts.map((snapshot) => this.toSnapshotDto(snapshot)),
      activeTrades: dashboard.activePositions.map((position) => ({
        symbol: position.symbol,
        mode: position.mode,
        entryPrice: position.entryPrice,
        currentPrice: position.currentPrice,
        stopLoss: position.stopLossPrice,
        trailingStop: position.trailingStopPrice,
        quantity: position.quantity,
        pnl: (position.currentPrice - position.entryPrice) * position.quantity,
        pnlPct: (position.currentPrice - position.entryPrice) / position.entryPrice
      })),
      recentSignals: dashboard.recentSignals.map((signal) => ({
        symbol: signal.symbol,
        confidence: signal.confidenceScore,
        status: signal.status,
        reasons: signal.reasons,
        entryPrice: signal.entryPrice,
        stopLoss: signal.stopLossPrice,
        quantity: 0
      })),
      dailyMetrics: {
        realizedPnl: dashboard.dailyRiskState.realizedPnl,
        unrealizedPnl: dashboard.activePositions.reduce(
          (sum, position) => sum + (position.currentPrice - position.entryPrice) * position.quantity,
          0
        ),
        dailyLossPct: Math.abs(Math.min(dashboard.dailyRiskState.realizedPnl, 0)) / this.capital,
        consecutiveLosses: dashboard.dailyRiskState.consecutiveLosses,
        openPositions: dashboard.dailyRiskState.openPositions,
        winRate:
          dashboard.trades.length === 0
            ? 0
            : dashboard.trades.filter((trade) => trade.pnl > 0).length / dashboard.trades.length
      }
    };
  }

  private rankMomentum(snapshots: MarketSnapshot[]): MarketSnapshot[] {
    return [...snapshots]
      .sort((left, right) => this.dayChangePct(right) - this.dayChangePct(left))
      .filter((snapshot) => this.dayChangePct(snapshot) > 0);
  }

  private dayChangePct(snapshot: MarketSnapshot): number {
    return (snapshot.lastPrice - snapshot.previousClose) / snapshot.previousClose;
  }

  private volumeSurge(snapshot: MarketSnapshot): number {
    const recent = snapshot.candles1m.slice(-5).reduce((sum, candle) => sum + candle.volume, 0);
    const prior = snapshot.candles1m.slice(-20, -5).reduce((sum, candle) => sum + candle.volume, 0) / 15;
    return prior === 0 ? 0 : recent / prior;
  }

  private refreshTrailingStop(position: PositionState, snapshot: MarketSnapshot): PositionState {
    const highestPrice = Math.max(position.highestPrice, snapshot.lastPrice);
    const trailingStopPrice = Math.max(position.trailingStopPrice, highestPrice * 0.99);
    return {
      ...position,
      currentPrice: snapshot.lastPrice,
      highestPrice,
      trailingStopPrice
    };
  }

  private toSnapshotDto(snapshot: MarketSnapshot) {
    return {
      symbol: snapshot.symbol,
      exchange: snapshot.exchange,
      lastPrice: snapshot.lastPrice,
      intradayHigh: snapshot.intradayHigh,
      intradayLow: snapshot.intradayLow,
      vwap: snapshot.vwap,
      previousClose: snapshot.previousClose,
      minuteVolumes: snapshot.candles1m.map((candle) => candle.volume),
      candleCloses: snapshot.candles1m.map((candle) => candle.close),
      candleHighs: snapshot.candles1m.map((candle) => candle.high),
      candleLows: snapshot.candles1m.map((candle) => candle.low),
      tradedValueCrore: snapshot.tradedValueCrore,
      upperCircuit: snapshot.inUpperCircuit,
      lowerCircuit: snapshot.inLowerCircuit
    };
  }

  private async withRetries<T>(operation: () => Promise<T>, maxAttempts = 3): Promise<T> {
    let lastError: unknown;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        await new Promise((resolve) => setTimeout(resolve, attempt * 200));
      }
    }
    throw lastError;
  }
}
