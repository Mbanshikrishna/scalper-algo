import { config } from "dotenv";
import { z } from "zod";

config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().default("postgresql://postgres:postgres@localhost:5432/momentum"),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  MARKET_DATA_PROVIDER: z.string().default("mock"),
  BROKER_PROVIDER: z.enum(["paper", "dhan", "angelone"]).default("paper"),
  DHAN_CLIENT_ID: z.string().optional(),
  DHAN_ACCESS_TOKEN: z.string().optional(),
  ANGEL_CLIENT_ID: z.string().optional(),
  ANGEL_PASSWORD: z.string().optional(),
  ANGEL_TOTP_SECRET: z.string().optional(),
  ANGEL_JWT_TOKEN: z.string().optional(),
  CAPITAL: z.coerce.number().default(1_000_000),
  MAX_DAILY_LOSS_PCT: z.coerce.number().default(0.03),
  MAX_RISK_PER_TRADE_PCT: z.coerce.number().default(0.01),
  MAX_SIMULTANEOUS_POSITIONS: z.coerce.number().default(3),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info")
});

export const env = envSchema.parse(process.env);
