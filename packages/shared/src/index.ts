export type TradingMode = "paper" | "live";
export type SignalStatus = "accepted" | "rejected" | "executed";
export type OrderSide = "BUY" | "SELL";
export type OrderStatus = "PENDING" | "PLACED" | "FILLED" | "CANCELLED" | "REJECTED";
export type PositionStatus = "OPEN" | "CLOSED";

export interface StockSnapshotDto {
  symbol: string;
  exchange: "NSE" | "BSE";
  lastPrice: number;
  intradayHigh: number;
  intradayLow: number;
  vwap: number;
  previousClose: number;
  minuteVolumes: number[];
  candleCloses: number[];
  candleHighs: number[];
  candleLows: number[];
  tradedValueCrore: number;
  upperCircuit: boolean;
  lowerCircuit: boolean;
}

export interface SignalDto {
  symbol: string;
  confidence: number;
  status: SignalStatus;
  reasons: string[];
  entryPrice: number;
  stopLoss: number;
  quantity: number;
}

export interface ActiveTradeDto {
  symbol: string;
  mode: TradingMode;
  entryPrice: number;
  currentPrice: number;
  stopLoss: number;
  trailingStop: number;
  quantity: number;
  pnl: number;
  pnlPct: number;
}

export interface DailyMetricsDto {
  realizedPnl: number;
  unrealizedPnl: number;
  dailyLossPct: number;
  consecutiveLosses: number;
  openPositions: number;
  winRate: number;
}

export interface DashboardDto {
  topGainers: StockSnapshotDto[];
  topLosers: StockSnapshotDto[];
  volumeBreakouts: StockSnapshotDto[];
  activeTrades: ActiveTradeDto[];
  recentSignals: SignalDto[];
  dailyMetrics: DailyMetricsDto;
}

export interface BacktestRequestDto {
  initialCapital: number;
  brokeragePerTrade: number;
  slippagePct: number;
  candles: HistoricalCandleDto[];
}

export interface HistoricalCandleDto {
  timestamp: string;
  symbol: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  vwap: number;
  tradedValueCrore: number;
}

export interface BacktestTradeDto {
  symbol: string;
  entryAt: string;
  exitAt: string;
  entryPrice: number;
  exitPrice: number;
  pnl: number;
  returnPct: number;
  reason: string;
}

export interface BacktestResultDto {
  equityCurve: Array<{ timestamp: string; equity: number }>;
  sharpeRatio: number;
  profitFactor: number;
  maxDrawdown: number;
  winRate: number;
  totalTrades: number;
  netPnl: number;
  trades: BacktestTradeDto[];
}
