export interface IntradayCandle {
  timestamp: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  vwap: number;
}

export interface MarketSnapshot {
  symbol: string;
  exchange: "NSE" | "BSE";
  lastPrice: number;
  previousClose: number;
  open: number;
  intradayHigh: number;
  intradayLow: number;
  vwap: number;
  tradedValueCrore: number;
  inUpperCircuit: boolean;
  inLowerCircuit: boolean;
  orderImbalance?: number;
  bidAskSpreadPct?: number;
  candles1m: IntradayCandle[];
}

export interface StrategyContext {
  now: Date;
  capital: number;
}
