import type { BacktestRequestDto, BacktestResultDto, BacktestTradeDto, HistoricalCandleDto } from "@momentum/shared";

export class BacktestEngine {
  run(request: BacktestRequestDto): BacktestResultDto {
    const candles = [...request.candles].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    let equity = request.initialCapital;
    let peakEquity = equity;
    let maxDrawdown = 0;
    const equityCurve: Array<{ timestamp: string; equity: number }> = [];
    const trades: BacktestTradeDto[] = [];
    let grossProfit = 0;
    let grossLoss = 0;

    const grouped = this.groupBySymbol(candles);

    for (const [symbol, symbolCandles] of grouped.entries()) {
      for (let index = 20; index < symbolCandles.length; index += 1) {
        const window = symbolCandles.slice(index - 20, index + 1);
        const candidate = window[window.length - 1];
        const priorFive = window.slice(-6, -1);
        const priorFifteen = window.slice(-20, -5);
        const movePct = (candidate.close - priorFive[0].open) / priorFive[0].open;
        const recentVolume = priorFive.reduce((sum, candle) => sum + candle.volume, 0);
        const avgVolume =
          priorFifteen.reduce((sum, candle) => sum + candle.volume, 0) / Math.max(priorFifteen.length, 1);

        if (
          movePct < 0.02 ||
          recentVolume < avgVolume * 5 ||
          candidate.close <= candidate.vwap ||
          candidate.tradedValueCrore < 50
        ) {
          equityCurve.push({ timestamp: candidate.timestamp, equity });
          continue;
        }

        const entryPrice = candidate.close * (1 + request.slippagePct);
        const stopLoss = entryPrice * 0.99;
        const exitWindow = symbolCandles.slice(index + 1, Math.min(index + 6, symbolCandles.length));
        const exitCandle = exitWindow.find((candle) => candle.close < candle.vwap || candle.low <= stopLoss) ?? exitWindow.at(-1);

        if (!exitCandle) {
          continue;
        }

        const exitPrice = Math.max(exitCandle.close * (1 - request.slippagePct), stopLoss);
        const pnl = exitPrice - entryPrice - request.brokeragePerTrade;
        equity += pnl;
        peakEquity = Math.max(peakEquity, equity);
        maxDrawdown = Math.max(maxDrawdown, (peakEquity - equity) / peakEquity);

        if (pnl >= 0) {
          grossProfit += pnl;
        } else {
          grossLoss += Math.abs(pnl);
        }

        trades.push({
          symbol,
          entryAt: candidate.timestamp,
          exitAt: exitCandle.timestamp,
          entryPrice,
          exitPrice,
          pnl,
          returnPct: pnl / entryPrice,
          reason: exitCandle.low <= stopLoss ? "trailing_stop_hit" : "momentum_fade"
        });
        equityCurve.push({ timestamp: exitCandle.timestamp, equity });
      }
    }

    const returns = this.toReturns(equityCurve);
    const winRate = trades.length === 0 ? 0 : trades.filter((trade) => trade.pnl > 0).length / trades.length;
    const profitFactor = grossLoss === 0 ? grossProfit : grossProfit / grossLoss;

    return {
      equityCurve,
      sharpeRatio: this.computeSharpe(returns),
      profitFactor,
      maxDrawdown,
      winRate,
      totalTrades: trades.length,
      netPnl: equity - request.initialCapital,
      trades
    };
  }

  private groupBySymbol(candles: HistoricalCandleDto[]): Map<string, HistoricalCandleDto[]> {
    return candles.reduce((map, candle) => {
      const bucket = map.get(candle.symbol) ?? [];
      bucket.push(candle);
      map.set(candle.symbol, bucket);
      return map;
    }, new Map<string, HistoricalCandleDto[]>());
  }

  private toReturns(curve: Array<{ timestamp: string; equity: number }>): number[] {
    return curve.slice(1).map((point, index) => (point.equity - curve[index].equity) / curve[index].equity);
  }

  private computeSharpe(returns: number[]): number {
    if (returns.length < 2) {
      return 0;
    }

    const mean = returns.reduce((sum, value) => sum + value, 0) / returns.length;
    const variance = returns.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (returns.length - 1);
    const stdDev = Math.sqrt(variance);
    return stdDev === 0 ? 0 : (mean / stdDev) * Math.sqrt(252);
  }
}
