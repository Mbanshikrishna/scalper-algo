import type { OrderRequest, OrderResult, PositionState } from "../entities/trading.js";

export interface Broker {
  readonly name: string;
  placeOrder(request: OrderRequest): Promise<OrderResult>;
  cancelOrder(orderId: string): Promise<void>;
  getPositions(): Promise<PositionState[]>;
}
