import { randomUUID } from "node:crypto";
import type { OrderRequest, OrderResult, PositionState } from "../../domain/entities/trading.js";
import type { Broker } from "../../domain/services/broker.js";

export class PaperBroker implements Broker {
  readonly name = "paper";
  private readonly positions = new Map<string, PositionState>();

  async placeOrder(request: OrderRequest): Promise<OrderResult> {
    return {
      id: randomUUID(),
      status: "FILLED",
      averagePrice: request.price ?? 0,
      message: `Simulated ${request.side} execution`
    };
  }

  async cancelOrder(_orderId: string): Promise<void> {
    return;
  }

  async getPositions(): Promise<PositionState[]> {
    return [...this.positions.values()];
  }
}
