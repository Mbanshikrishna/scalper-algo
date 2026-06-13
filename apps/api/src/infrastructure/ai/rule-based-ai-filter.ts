import type { MarketSnapshot } from "../../domain/entities/market.js";
import type { SignalDecision } from "../../domain/entities/trading.js";
import type { AiSignalFilter, SignalQualityAssessment } from "../../domain/services/ai-signal-filter.js";

export class RuleBasedAiSignalFilter implements AiSignalFilter {
  assess(snapshot: MarketSnapshot, signal: SignalDecision): SignalQualityAssessment {
    const reasons: string[] = [];
    let score = 50;
    const recentCandles = snapshot.candles1m.slice(-5);
    const recentRange = recentCandles.map((candle) => candle.high - candle.low);
    const avgRange = recentRange.reduce((sum, value) => sum + value, 0) / Math.max(recentRange.length, 1);
    const bodyStrength =
      recentCandles.reduce((sum, candle) => sum + (candle.close - candle.open), 0) / Math.max(avgRange, 0.01);
    const wickPenalty = recentCandles.reduce((sum, candle) => sum + (candle.high - candle.close), 0);
    const spreadPct = snapshot.bidAskSpreadPct ?? 0.001;
    const imbalance = snapshot.orderImbalance ?? 0.55;

    if (bodyStrength > 2) {
      score += 15;
      reasons.push("Strong consecutive candle bodies");
    } else {
      reasons.push("Breakout body strength is moderate");
    }

    if (wickPenalty > avgRange * 2) {
      score -= 12;
      reasons.push("Upper wick suggests false-breakout risk");
    }

    if (spreadPct < 0.002) {
      score += 8;
      reasons.push("Tight spread supports execution quality");
    } else {
      score -= 10;
      reasons.push("Wide spread increases slippage risk");
    }

    if (imbalance > 0.58) {
      score += 10;
      reasons.push("Buy-side imbalance confirms demand");
    }

    const recentVolumes = recentCandles.map((candle) => candle.volume);
    const decayingVolume = recentVolumes.every((volume, index, array) => index === 0 || volume <= array[index - 1]);
    if (decayingVolume) {
      score -= 15;
      reasons.push("Volume is fading into breakout");
    }

    if (snapshot.lastPrice < snapshot.vwap) {
      score -= 20;
      reasons.push("Price lost VWAP support");
    }

    const accepted = score >= 65;
    if (!accepted) {
      reasons.push("Rejected due to low confidence");
    }

    return {
      accepted,
      score: Math.max(1, Math.min(100, Math.round(score))),
      reasons
    };
  }
}
