import { randomUUID } from "node:crypto";
import type { MarketSnapshot, StrategyContext } from "../../domain/entities/market.js";
import type { SignalDecision } from "../../domain/entities/trading.js";

export class MomentumBreakoutStrategy {
  private readonly minFiveMinuteMovePct = 0.02;
  private readonly volumeMultiplier = 5;
  private readonly minTradedValueCrore = 50;
  private readonly trailingStopPct = 0.01;

  evaluate(snapshot: MarketSnapshot, context: StrategyContext): SignalDecision | null {
    if (snapshot.candles1m.length < 20) {
      return null;
    }

    if (snapshot.inUpperCircuit || snapshot.inLowerCircuit) {
      return null;
    }

    const lastFive = snapshot.candles1m.slice(-5);
    const previousFifteen = snapshot.candles1m.slice(-20, -5);
    const fiveMinuteBase = lastFive[0]?.open ?? snapshot.previousClose;
    const fiveMinuteMovePct = (snapshot.lastPrice - fiveMinuteBase) / fiveMinuteBase;
    const fiveMinuteVolume = lastFive.reduce((sum, candle) => sum + candle.volume, 0);
    const avgFifteenVolume =
      previousFifteen.reduce((sum, candle) => sum + candle.volume, 0) / Math.max(previousFifteen.length, 1);

    const brokeIntradayHigh = snapshot.lastPrice >= snapshot.intradayHigh;
    const aboveVwap = snapshot.lastPrice > snapshot.vwap;
    const volumeConfirmed = avgFifteenVolume > 0 && fiveMinuteVolume >= avgFifteenVolume * this.volumeMultiplier;

    const reasons = [
      `5m move ${(fiveMinuteMovePct * 100).toFixed(2)}%`,
      `5m volume ${fiveMinuteVolume} vs avg15 ${avgFifteenVolume.toFixed(0)}`,
      `VWAP ${snapshot.vwap.toFixed(2)}`,
      `Traded value ₹${snapshot.tradedValueCrore.toFixed(2)}cr`
    ];

    if (
      fiveMinuteMovePct < this.minFiveMinuteMovePct ||
      !volumeConfirmed ||
      !aboveVwap ||
      !brokeIntradayHigh ||
      snapshot.tradedValueCrore < this.minTradedValueCrore
    ) {
      return null;
    }

    return {
      id: randomUUID(),
      symbol: snapshot.symbol,
      exchange: snapshot.exchange,
      strategyName: "intraday_momentum_breakout_v1",
      status: "accepted",
      confidenceScore: 50,
      reasons,
      entryPrice: snapshot.lastPrice,
      stopLossPrice: snapshot.lastPrice * (1 - this.trailingStopPct),
      trailingStopPct: this.trailingStopPct,
      detectedAt: context.now,
      metadata: {
        fiveMinuteMovePct,
        fiveMinuteVolume,
        avgFifteenVolume
      }
    };
  }

  shouldExit(position: { currentPrice: number; trailingStopPrice: number; vwap: number; recentVolumes: number[] }, now: Date): string | null {
    const closeToSessionEnd = now.getHours() === 15 && now.getMinutes() >= 15;
    if (closeToSessionEnd) {
      return "session_end";
    }

    if (position.currentPrice <= position.trailingStopPrice) {
      return "trailing_stop_hit";
    }

    if (position.currentPrice < position.vwap) {
      return "below_vwap";
    }

    const recent = position.recentVolumes.slice(-3);
    const prior = position.recentVolumes.slice(-8, -3);
    const recentAvg = recent.reduce((sum, value) => sum + value, 0) / Math.max(recent.length, 1);
    const priorAvg = prior.reduce((sum, value) => sum + value, 0) / Math.max(prior.length, 1);

    if (priorAvg > 0 && recentAvg < priorAvg * 0.4) {
      return "volume_fade";
    }

    return null;
  }
}
