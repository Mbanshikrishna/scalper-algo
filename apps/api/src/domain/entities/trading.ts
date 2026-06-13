import type { OrderSide, OrderStatus, PositionStatus, SignalStatus, TradingMode } from "@momentum/shared";

export interface SignalDecision {
  id: string;
  symbol: string;
  exchange: "NSE" | "BSE";
  strategyName: string;
  status: SignalStatus;
  confidenceScore: number;
  reasons: string[];
  entryPrice: number;
  stopLossPrice: number;
  trailingStopPct: number;
  detectedAt: Date;
  metadata: Record<string, unknown>;
}

export interface PositionPlan {
  symbol: string;
  quantity: number;
  capitalAtRisk: number;
  entryPrice: number;
  stopLossPrice: number;
}

export interface OrderRequest {
  symbol: string;
  exchange: "NSE" | "BSE";
  side: OrderSide;
  quantity: number;
  orderType: "MARKET" | "LIMIT" | "SL-M";
  price?: number;
  stopPrice?: number;
  productType: "INTRADAY";
  mode: TradingMode;
}

export interface OrderResult {
  id: string;
  externalOrderId?: string;
  status: OrderStatus;
  averagePrice?: number;
  message?: string;
}

export interface PositionState {
  id: string;
  symbol: string;
  exchange: "NSE" | "BSE";
  mode: TradingMode;
  quantity: number;
  entryPrice: number;
  currentPrice: number;
  stopLossPrice: number;
  trailingStopPrice: number;
  highestPrice: number;
  vwapAtEntry: number;
  status: PositionStatus;
  openedAt: Date;
  closedAt?: Date;
}

export interface ClosedTrade {
  positionId: string;
  symbol: string;
  pnl: number;
  returnPct: number;
  exitReason: string;
  closedAt: Date;
}

export interface DailyRiskState {
  capital: number;
  realizedPnl: number;
  consecutiveLosses: number;
  openPositions: number;
  halted: boolean;
}
