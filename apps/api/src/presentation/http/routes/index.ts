import { Router } from "express";
import type { TradingController } from "../controllers/trading-controller.js";

export function buildRoutes(controller: TradingController): Router {
  const router = Router();

  router.get("/health", controller.health);
  router.get("/api/dashboard", controller.getDashboard);
  router.post("/api/trading/run-cycle", controller.runScanCycle);
  router.post("/api/trading/monitor", controller.monitorPositions);
  router.post("/api/backtests/run", controller.runBacktest);

  return router;
}
