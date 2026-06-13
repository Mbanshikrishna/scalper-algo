import { describe, expect, it } from "vitest";
import { BacktestEngine } from "../src/application/backtest/backtest-engine.js";

describe("BacktestEngine", () => {
  it("generates equity and summary metrics from historical candles", () => {
    const engine = new BacktestEngine();
    const candles = Array.from({ length: 30 }, (_, index) => ({
      timestamp: new Date(Date.UTC(2026, 5, 10, 4, index)).toISOString(),
      symbol: "TCS",
      open: 100 + index * 0.2,
      high: 100.5 + index * 0.25,
      low: 99.9 + index * 0.18,
      close: index < 20 ? 100.2 + index * 0.2 : 102 + index * 0.55,
      volume: index < 20 ? 12000 : 90000,
      vwap: 100 + index * 0.18,
      tradedValueCrore: 70
    }));

    const result = engine.run({
      initialCapital: 100000,
      brokeragePerTrade: 10,
      slippagePct: 0.001,
      candles
    });

    expect(result.equityCurve.length).toBeGreaterThan(0);
    expect(result.totalTrades).toBeGreaterThan(0);
    expect(result.maxDrawdown).toBeGreaterThanOrEqual(0);
  });
});
