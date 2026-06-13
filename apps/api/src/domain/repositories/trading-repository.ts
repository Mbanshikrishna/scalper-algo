import type { ClosedTrade, DailyRiskState, OrderResult, PositionState, SignalDecision } from "../entities/trading.js";

export interface DashboardSnapshot {
  recentSignals: SignalDecision[];
  activePositions: PositionState[];
  dailyRiskState: DailyRiskState;
  trades: ClosedTrade[];
}

export interface TradingRepository {
  saveSignal(signal: SignalDecision): Promise<void>;
  saveOrder(signalId: string | undefined, order: OrderResult, symbol: string): Promise<void>;
  upsertPosition(position: PositionState): Promise<void>;
  closePosition(positionId: string, closePrice: number, reason: string, closedAt: Date): Promise<void>;
  recordClosedTrade(trade: ClosedTrade): Promise<void>;
  listOpenPositions(): Promise<PositionState[]>;
  getDailyRiskState(day: string, startingCapital: number): Promise<DailyRiskState>;
  saveDailyRiskState(day: string, state: DailyRiskState): Promise<void>;
  getDashboardSnapshot(day: string, startingCapital: number): Promise<DashboardSnapshot>;
}
