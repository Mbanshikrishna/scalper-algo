import { describe, expect, it } from "vitest";
import { RuleBasedAiSignalFilter } from "../src/infrastructure/ai/rule-based-ai-filter.js";

describe("RuleBasedAiSignalFilter", () => {
  it("rejects likely false breakouts with fading volume and weak structure", () => {
    const filter = new RuleBasedAiSignalFilter();
    const assessment = filter.assess(
      {
        symbol: "INFY",
        exchange: "NSE",
        lastPrice: 101,
        previousClose: 99,
        open: 99.5,
        intradayHigh: 102,
        intradayLow: 98.8,
        vwap: 101.5,
        tradedValueCrore: 75,
        inUpperCircuit: false,
        inLowerCircuit: false,
        orderImbalance: 0.5,
        bidAskSpreadPct: 0.004,
        candles1m: [
          { timestamp: new Date(), open: 99.5, high: 100.8, low: 99.4, close: 100.5, volume: 150000, vwap: 100.1 },
          { timestamp: new Date(), open: 100.5, high: 101.9, low: 100.2, close: 101.1, volume: 140000, vwap: 100.6 },
          { timestamp: new Date(), open: 101.1, high: 102.4, low: 100.9, close: 101.3, volume: 120000, vwap: 100.9 },
          { timestamp: new Date(), open: 101.3, high: 102.5, low: 101.0, close: 101.2, volume: 90000, vwap: 101.1 },
          { timestamp: new Date(), open: 101.2, high: 102.2, low: 100.8, close: 101.0, volume: 75000, vwap: 101.3 }
        ]
      },
      {
        id: "sig-1",
        symbol: "INFY",
        exchange: "NSE",
        strategyName: "intraday_momentum_breakout_v1",
        status: "accepted",
        confidenceScore: 50,
        reasons: [],
        entryPrice: 101,
        stopLossPrice: 99.99,
        trailingStopPct: 0.01,
        detectedAt: new Date(),
        metadata: {}
      }
    );

    expect(assessment.accepted).toBe(false);
    expect(assessment.score).toBeLessThan(65);
  });
});
