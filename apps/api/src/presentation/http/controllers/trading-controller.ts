import type { Request, Response } from "express";
import { BacktestEngine } from "../../../application/backtest/backtest-engine.js";
import type { TradingSessionService } from "../../../application/services/trading-session-service.js";
import { backtestRequestSchema } from "../schemas/trading-schemas.js";

export class TradingController {
  private readonly backtestEngine = new BacktestEngine();

  constructor(private readonly tradingSession: TradingSessionService) {}

  health = async (_request: Request, response: Response): Promise<void> => {
    response.json({
      ok: true,
      service: "momentum-breakout-api",
      timestamp: new Date().toISOString()
    });
  };

  getDashboard = async (_request: Request, response: Response): Promise<void> => {
    const dashboard = await this.tradingSession.getDashboard();
    response.json(dashboard);
  };

  runScanCycle = async (_request: Request, response: Response): Promise<void> => {
    const result = await this.tradingSession.runScanCycle();
    response.status(202).json(result);
  };

  monitorPositions = async (_request: Request, response: Response): Promise<void> => {
    const result = await this.tradingSession.manageOpenPositions();
    response.status(202).json(result);
  };

  runBacktest = async (request: Request, response: Response): Promise<void> => {
    const payload = backtestRequestSchema.parse(request.body);
    response.json(this.backtestEngine.run(payload));
  };
}
