import type { MarketSnapshot } from "../entities/market.js";

export interface MarketDataProvider {
  listUniverse(): Promise<Array<{ symbol: string; exchange: "NSE" | "BSE" }>>;
  getSnapshots(symbols: Array<{ symbol: string; exchange: "NSE" | "BSE" }>): Promise<MarketSnapshot[]>;
}
