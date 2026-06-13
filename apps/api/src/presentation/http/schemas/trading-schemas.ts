import { z } from "zod";

export const backtestRequestSchema = z.object({
  initialCapital: z.number().positive(),
  brokeragePerTrade: z.number().min(0),
  slippagePct: z.number().min(0).max(0.05),
  candles: z.array(
    z.object({
      timestamp: z.string(),
      symbol: z.string(),
      open: z.number(),
      high: z.number(),
      low: z.number(),
      close: z.number(),
      volume: z.number(),
      vwap: z.number(),
      tradedValueCrore: z.number()
    })
  )
});
