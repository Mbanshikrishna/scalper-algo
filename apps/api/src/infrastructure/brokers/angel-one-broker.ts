import axios, { AxiosInstance } from "axios";
import type { OrderRequest, OrderResult, PositionState } from "../../domain/entities/trading.js";
import type { Broker } from "../../domain/services/broker.js";

export class AngelOneBroker implements Broker {
  readonly name = "angelone";
  private readonly client: AxiosInstance;

  constructor(jwtToken: string) {
    this.client = axios.create({
      baseURL: "https://apiconnect.angelone.in/rest/secure/angelbroking",
      headers: {
        Authorization: `Bearer ${jwtToken}`,
        "Content-Type": "application/json"
      },
      timeout: 10_000
    });
  }

  async placeOrder(request: OrderRequest): Promise<OrderResult> {
    const payload = {
      tradingsymbol: request.symbol,
      exchange: request.exchange,
      transactiontype: request.side,
      ordertype: request.orderType,
      producttype: request.productType,
      quantity: request.quantity,
      price: request.price ?? 0,
      triggerprice: request.stopPrice ?? 0
    };
    const { data } = await this.client.post("/v1/placeOrder", payload);
    return {
      id: data.data?.orderid ?? data.orderid,
      externalOrderId: data.data?.orderid ?? data.orderid,
      status: "PLACED",
      averagePrice: request.price
    };
  }

  async cancelOrder(orderId: string): Promise<void> {
    await this.client.post("/v1/cancelOrder", { orderid: orderId });
  }

  async getPositions(): Promise<PositionState[]> {
    return [];
  }
}
