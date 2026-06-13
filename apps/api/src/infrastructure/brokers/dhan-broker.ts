import axios, { AxiosInstance } from "axios";
import type { OrderRequest, OrderResult, PositionState } from "../../domain/entities/trading.js";
import type { Broker } from "../../domain/services/broker.js";

export class DhanBroker implements Broker {
  readonly name = "dhan";
  private readonly client: AxiosInstance;

  constructor(accessToken: string) {
    this.client = axios.create({
      baseURL: "https://api.dhan.co",
      headers: {
        "access-token": accessToken,
        "Content-Type": "application/json"
      },
      timeout: 10_000
    });
  }

  async placeOrder(request: OrderRequest): Promise<OrderResult> {
    const payload = {
      securityId: request.symbol,
      exchangeSegment: request.exchange,
      transactionType: request.side,
      quantity: request.quantity,
      orderType: request.orderType,
      productType: request.productType,
      price: request.price ?? 0,
      triggerPrice: request.stopPrice ?? 0
    };
    const { data } = await this.client.post("/orders", payload);
    return {
      id: data.orderId ?? data.id,
      externalOrderId: data.orderId ?? data.id,
      status: data.orderStatus === "TRADED" ? "FILLED" : "PLACED",
      averagePrice: Number(data.averageTradedPrice ?? request.price ?? 0)
    };
  }

  async cancelOrder(orderId: string): Promise<void> {
    await this.client.delete(`/orders/${orderId}`);
  }

  async getPositions(): Promise<PositionState[]> {
    return [];
  }
}
