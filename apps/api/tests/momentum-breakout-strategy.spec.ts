import { describe, expect, it } from "vitest";
import { MomentumBreakoutStrategy } from "../src/application/strategy/momentum-breakout-strategy.js";

function buildSnapshot() {
  const candles1m = Array.from({ length: 25 }, (_, index) => {
    const open = 100 + index * 0.15;
    const close = index < 20 ? open + 0.12 : open + 1.1;
    return {
      timestamp: new Date(Date.now() - (25 - index) * 60_000),
      open,
      high: close + 0.2,
      low: open - 0.1,
      close,
      volume: index < 20 ? 10_000 : 90_000,
      vwap: open + 0.05
    };
  });

  return {
    symbol: "SBIN",
    exchange: "NSE" as const,
    lastPrice: candles1m.at(-1)!.close,
    previousClose: 100,
    open: 100,
    intradayHigh: candles1m.at(-1)!.close,
    intradayLow: 99.8,
    vwap: candles1m.at(-1)!.vwap,
    tradedValueCrore: 90,
    inUpperCircuit: false,
    inLowerCircuit: false,
    candles1m
  };
}

describe("MomentumBreakoutStrategy", () => {
  it("accepts a clean breakout that satisfies momentum, volume, VWAP, and liquidity rules", () => {
    const strategy = new MomentumBreakoutStrategy();
    const signal = strategy.evaluate(buildSnapshot(), { now: new Date(), capital: 1_000_000 });

    expect(signal).not.toBeNull();
    expect(signal?.symbol).toBe("SBIN");
    expect(signal?.stopLossPrice).toBeLessThan(signal!.entryPrice);
  });

  it("rejects a stock that has not crossed the traded value threshold", () => {
    const strategy = new MomentumBreakoutStrategy();
    const snapshot = buildSnapshot();
    snapshot.tradedValueCrore = 25;

    expect(strategy.evaluate(snapshot, { now: new Date(), capital: 1_000_000 })).toBeNull();
  });
});
