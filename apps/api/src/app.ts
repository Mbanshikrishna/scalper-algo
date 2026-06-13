import cors from "cors";
import express from "express";
import pinoHttp from "pino-http";
import { RiskManager } from "./application/risk/risk-manager.js";
import { TradingSessionService } from "./application/services/trading-session-service.js";
import { MomentumBreakoutStrategy } from "./application/strategy/momentum-breakout-strategy.js";
import { RuleBasedAiSignalFilter } from "./infrastructure/ai/rule-based-ai-filter.js";
import { AngelOneBroker } from "./infrastructure/brokers/angel-one-broker.js";
import { DhanBroker } from "./infrastructure/brokers/dhan-broker.js";
import { PaperBroker } from "./infrastructure/brokers/paper-broker.js";
import { env } from "./infrastructure/config/env.js";
import { logger } from "./infrastructure/logging/logger.js";
import { MockMarketDataProvider } from "./infrastructure/marketdata/mock-market-data-provider.js";
import { InMemoryTradingRepository } from "./infrastructure/repositories/in-memory-trading-repository.js";
import { TradingController } from "./presentation/http/controllers/trading-controller.js";
import { buildRoutes } from "./presentation/http/routes/index.js";

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "2mb" }));
  app.use(pinoHttp({ logger }));

  const repository = new InMemoryTradingRepository();
  const strategy = new MomentumBreakoutStrategy();
  const riskManager = new RiskManager({
    capital: env.CAPITAL,
    maxDailyLossPct: env.MAX_DAILY_LOSS_PCT,
    maxRiskPerTradePct: env.MAX_RISK_PER_TRADE_PCT,
    maxSimultaneousPositions: env.MAX_SIMULTANEOUS_POSITIONS,
    maxConsecutiveLosses: 3
  });
  const aiSignalFilter = new RuleBasedAiSignalFilter();
  const marketDataProvider = new MockMarketDataProvider();
  const broker =
    env.BROKER_PROVIDER === "dhan"
      ? new DhanBroker(env.DHAN_ACCESS_TOKEN ?? "")
      : env.BROKER_PROVIDER === "angelone"
        ? new AngelOneBroker(env.ANGEL_JWT_TOKEN ?? "")
        : new PaperBroker();
  const tradingSession = new TradingSessionService(
    marketDataProvider,
    broker,
    strategy,
    riskManager,
    aiSignalFilter,
    repository,
    env.CAPITAL,
    env.BROKER_PROVIDER === "paper" ? "paper" : "live"
  );
  const controller = new TradingController(tradingSession);

  app.use(buildRoutes(controller));

  app.use((error: Error, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
    logger.error({ error }, "Unhandled API error");
    response.status(500).json({
      message: error.message
    });
  });

  return app;
}
