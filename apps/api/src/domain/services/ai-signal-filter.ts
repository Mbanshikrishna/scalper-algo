import type { MarketSnapshot } from "../entities/market.js";
import type { SignalDecision } from "../entities/trading.js";

export interface SignalQualityAssessment {
  accepted: boolean;
  score: number;
  reasons: string[];
}

export interface AiSignalFilter {
  assess(snapshot: MarketSnapshot, signal: SignalDecision): SignalQualityAssessment;
}
