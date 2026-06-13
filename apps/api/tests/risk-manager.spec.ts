import { describe, expect, it } from "vitest";
import { RiskManager } from "../src/application/risk/risk-manager.js";

describe("RiskManager", () => {
  const manager = new RiskManager({
    capital: 1_000_000,
    maxRiskPerTradePct: 0.01,
    maxDailyLossPct: 0.03,
    maxSimultaneousPositions: 3,
    maxConsecutiveLosses: 3
  });

  it("sizes positions from risk per trade", () => {
    const plan = manager.buildPositionPlan({
      id: "1",
      symbol: "RELIANCE",
      exchange: "NSE",
      strategyName: "intraday_momentum_breakout_v1",
      status: "accepted",
      confidenceScore: 84,
      reasons: [],
      entryPrice: 1000,
      stopLossPrice: 990,
      trailingStopPct: 0.01,
      detectedAt: new Date(),
      metadata: {}
    });

    expect(plan.quantity).toBe(1000);
    expect(plan.capitalAtRisk).toBe(10000);
  });

  it("halts new entries after three consecutive losses", () => {
    const gate = manager.canOpenNewPosition({
      capital: 1_000_000,
      realizedPnl: -10_000,
      consecutiveLosses: 3,
      openPositions: 0,
      halted: false
    });

    expect(gate.allowed).toBe(false);
    expect(gate.reason).toBe("consecutive_loss_limit_reached");
  });
});
