import type { ClosedTrade, DailyRiskState, OrderResult, PositionState, SignalDecision } from "../../domain/entities/trading.js";
import type { DashboardSnapshot, TradingRepository } from "../../domain/repositories/trading-repository.js";

export class InMemoryTradingRepository implements TradingRepository {
  private readonly signals = new Map<string, SignalDecision>();
  private readonly positions = new Map<string, PositionState>();
  private readonly trades: ClosedTrade[] = [];
  private readonly dailyStates = new Map<string, DailyRiskState>();

  async saveSignal(signal: SignalDecision): Promise<void> {
    this.signals.set(signal.id, signal);
  }

  async saveOrder(_signalId: string | undefined, _order: OrderResult, _symbol: string): Promise<void> {
    return;
  }

  async upsertPosition(position: PositionState): Promise<void> {
    this.positions.set(position.id, position);
  }

  async closePosition(positionId: string, closePrice: number, _reason: string, closedAt: Date): Promise<void> {
    const existing = this.positions.get(positionId);
    if (!existing) {
      return;
    }

    this.positions.set(positionId, {
      ...existing,
      currentPrice: closePrice,
      status: "CLOSED",
      closedAt
    });
  }

  async recordClosedTrade(trade: ClosedTrade): Promise<void> {
    this.trades.unshift(trade);
  }

  async listOpenPositions(): Promise<PositionState[]> {
    return [...this.positions.values()].filter((position) => position.status === "OPEN");
  }

  async getDailyRiskState(day: string, startingCapital: number): Promise<DailyRiskState> {
    return (
      this.dailyStates.get(day) ?? {
        capital: startingCapital,
        realizedPnl: 0,
        consecutiveLosses: 0,
        openPositions: 0,
        halted: false
      }
    );
  }

  async saveDailyRiskState(day: string, state: DailyRiskState): Promise<void> {
    this.dailyStates.set(day, state);
  }

  async getDashboardSnapshot(day: string, startingCapital: number): Promise<DashboardSnapshot> {
    return {
      recentSignals: [...this.signals.values()].sort((left, right) => right.detectedAt.getTime() - left.detectedAt.getTime()).slice(0, 10),
      activePositions: await this.listOpenPositions(),
      dailyRiskState: await this.getDailyRiskState(day, startingCapital),
      trades: this.trades.slice(0, 20)
    };
  }
}
