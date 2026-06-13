import type { MarketSnapshot } from "../../domain/entities/market.js";
import type { MarketDataProvider } from "../../domain/services/market-data.js";

const universe = [
  { symbol: "RELIANCE", exchange: "NSE" as const },
  { symbol: "TCS", exchange: "NSE" as const },
  { symbol: "SBIN", exchange: "NSE" as const },
  { symbol: "INFY", exchange: "NSE" as const },
  { symbol: "LT", exchange: "NSE" as const },
  { symbol: "ITC", exchange: "NSE" as const },
  { symbol: "BSE", exchange: "BSE" as const },
  { symbol: "BANKBARODA", exchange: "NSE" as const }
];

export class MockMarketDataProvider implements MarketDataProvider {
  async listUniverse(): Promise<Array<{ symbol: string; exchange: "NSE" | "BSE" }>> {
    return universe;
  }

  async getSnapshots(symbols: Array<{ symbol: string; exchange: "NSE" | "BSE" }>): Promise<MarketSnapshot[]> {
    return symbols.map((instrument, index) => {
      const base = 100 + index * 35;
      const candles1m = Array.from({ length: 25 }, (_, candleIndex) => {
        const open = base + candleIndex * 0.4;
        const close = open + 0.3 + (candleIndex > 19 ? 0.8 : 0.15);
        return {
          timestamp: new Date(Date.now() - (25 - candleIndex) * 60_000),
          open,
          high: close + 0.2,
          low: open - 0.1,
          close,
          volume: candleIndex > 19 ? 200_000 + candleIndex * 20_000 : 25_000 + candleIndex * 1_500,
          vwap: open + 0.12
        };
      });

      const last = candles1m.at(-1)!;
      return {
        symbol: instrument.symbol,
        exchange: instrument.exchange,
        lastPrice: last.close,
        previousClose: base,
        open: candles1m[0].open,
        intradayHigh: last.close,
        intradayLow: candles1m[0].low,
        vwap: last.vwap,
        tradedValueCrore: 55 + index * 7,
        inUpperCircuit: false,
        inLowerCircuit: false,
        orderImbalance: 0.54 + index * 0.01,
        bidAskSpreadPct: 0.0012,
        candles1m
      };
    });
  }
}
