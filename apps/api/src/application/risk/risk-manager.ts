import type { ClosedTrade, DailyRiskState, PositionPlan, SignalDecision } from "../../domain/entities/trading.js";

export interface RiskLimits {
  capital: number;
  maxRiskPerTradePct: number;
  maxDailyLossPct: number;
  maxSimultaneousPositions: number;
  maxConsecutiveLosses: number;
}

export class RiskManager {
  constructor(private readonly limits: RiskLimits) {}

  canOpenNewPosition(state: DailyRiskState): { allowed: boolean; reason?: string } {
    const dailyLossPct = Math.abs(Math.min(state.realizedPnl, 0)) / this.limits.capital;

    if (state.halted) {
      return { allowed: false, reason: "trading_halted" };
    }

    if (dailyLossPct >= this.limits.maxDailyLossPct) {
      return { allowed: false, reason: "max_daily_loss_reached" };
    }

    if (state.consecutiveLosses >= this.limits.maxConsecutiveLosses) {
      return { allowed: false, reason: "consecutive_loss_limit_reached" };
    }

    if (state.openPositions >= this.limits.maxSimultaneousPositions) {
      return { allowed: false, reason: "position_limit_reached" };
    }

    return { allowed: true };
  }

  buildPositionPlan(signal: SignalDecision): PositionPlan {
    const riskCapital = this.limits.capital * this.limits.maxRiskPerTradePct;
    const perShareRisk = Math.max(signal.entryPrice - signal.stopLossPrice, signal.entryPrice * 0.0025);
    const quantity = Math.max(1, Math.floor(riskCapital / perShareRisk));

    return {
      symbol: signal.symbol,
      quantity,
      capitalAtRisk: quantity * perShareRisk,
      entryPrice: signal.entryPrice,
      stopLossPrice: signal.stopLossPrice
    };
  }

  registerClosedTrade(state: DailyRiskState, trade: ClosedTrade): DailyRiskState {
    const consecutiveLosses = trade.pnl < 0 ? state.consecutiveLosses + 1 : 0;
    const realizedPnl = state.realizedPnl + trade.pnl;
    const dailyLossPct = Math.abs(Math.min(realizedPnl, 0)) / this.limits.capital;

    return {
      ...state,
      realizedPnl,
      consecutiveLosses,
      openPositions: Math.max(0, state.openPositions - 1),
      halted: dailyLossPct >= this.limits.maxDailyLossPct || consecutiveLosses >= this.limits.maxConsecutiveLosses
    };
  }
}
