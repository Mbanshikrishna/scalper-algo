import { SignalQualityBadge } from "../components/dashboard/SignalQualityBadge";
import { StatCard } from "../components/dashboard/StatCard";
import { useDashboard } from "../hooks/useDashboard";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(value);
}

function formatPct(value: number) {
  return `${(value * 100).toFixed(2)}%`;
}

export function DashboardPage() {
  const { dashboard, loading } = useDashboard();

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <section className="rounded-[2rem] border border-white/60 bg-white/75 p-8 shadow-panel backdrop-blur">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-display text-sm uppercase tracking-[0.3em] text-accent">AI-Powered Momentum Breakout</p>
            <h1 className="mt-2 font-display text-4xl text-ink sm:text-5xl">Indian Intraday Scanner Dashboard</h1>
            <p className="mt-3 max-w-2xl text-slate-600">
              Monitor live breakout candidates, signal quality, active positions, and risk posture across paper or live sessions.
            </p>
          </div>
          <div className="rounded-2xl bg-ink px-5 py-4 text-white">
            <div className="text-xs uppercase tracking-[0.24em] text-slate-300">Status</div>
            <div className="mt-2 text-lg font-semibold">{loading ? "Refreshing..." : "Market pulse updated"}</div>
          </div>
        </div>
      </section>

      <section className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Realized P&L" value={formatCurrency(dashboard.dailyMetrics.realizedPnl)} tone={dashboard.dailyMetrics.realizedPnl >= 0 ? "positive" : "negative"} />
        <StatCard label="Unrealized P&L" value={formatCurrency(dashboard.dailyMetrics.unrealizedPnl)} tone={dashboard.dailyMetrics.unrealizedPnl >= 0 ? "positive" : "negative"} />
        <StatCard label="Daily Loss" value={formatPct(dashboard.dailyMetrics.dailyLossPct)} tone={dashboard.dailyMetrics.dailyLossPct > 0.02 ? "negative" : "default"} />
        <StatCard label="Win Rate" value={formatPct(dashboard.dailyMetrics.winRate)} tone="positive" />
      </section>

      <section className="mt-8 grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-panel">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl text-ink">Scanner View</h2>
            <span className="rounded-full bg-accentSoft px-4 py-2 text-xs font-semibold text-accent">Top gainers, losers, and volume bursts</span>
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <MarketList title="Top Gainers" items={dashboard.topGainers} positive />
            <MarketList title="Top Losers" items={dashboard.topLosers} />
            <MarketList title="Volume Breakouts" items={dashboard.volumeBreakouts} positive />
          </div>
        </div>

        <div className="rounded-[2rem] border border-white/70 bg-ink p-6 text-white shadow-panel">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl">Risk Radar</h2>
            <span className="rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-slate-100">
              {dashboard.dailyMetrics.openPositions} open / 3 max
            </span>
          </div>
          <div className="mt-6 space-y-4">
            <RadarRow label="Consecutive losses" value={`${dashboard.dailyMetrics.consecutiveLosses}/3`} />
            <RadarRow label="Daily loss cap" value="3.00%" />
            <RadarRow label="Risk per trade" value="1.00%" />
            <RadarRow label="Session exit" value="3:15 PM IST" />
          </div>
        </div>
      </section>

      <section className="mt-8 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-panel">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl text-ink">Active Trades</h2>
            <span className="text-sm text-slate-500">Trailing stop and live P&L</span>
          </div>
          <div className="mt-5 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-slate-500">
                <tr>
                  <th className="pb-3">Symbol</th>
                  <th className="pb-3">Mode</th>
                  <th className="pb-3">Entry</th>
                  <th className="pb-3">LTP</th>
                  <th className="pb-3">Trail</th>
                  <th className="pb-3">P&L</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.activeTrades.map((trade) => (
                  <tr key={trade.symbol} className="border-t border-slate-200/70">
                    <td className="py-3 font-semibold">{trade.symbol}</td>
                    <td className="py-3 uppercase">{trade.mode}</td>
                    <td className="py-3">{trade.entryPrice.toFixed(2)}</td>
                    <td className="py-3">{trade.currentPrice.toFixed(2)}</td>
                    <td className="py-3">{trade.trailingStop.toFixed(2)}</td>
                    <td className={`py-3 font-semibold ${trade.pnl >= 0 ? "text-mint" : "text-danger"}`}>{formatCurrency(trade.pnl)}</td>
                  </tr>
                ))}
                {dashboard.activeTrades.length === 0 ? (
                  <tr>
                    <td className="py-4 text-slate-500" colSpan={6}>
                      No active positions. Trigger a scan cycle or switch the backend from mock data to a broker-connected market data provider.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-[2rem] border border-white/70 bg-white/80 p-6 shadow-panel">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl text-ink">Recent Signals</h2>
            <span className="text-sm text-slate-500">AI confidence filter</span>
          </div>
          <div className="mt-5 space-y-4">
            {dashboard.recentSignals.map((signal) => (
              <div key={`${signal.symbol}-${signal.entryPrice}`} className="rounded-2xl border border-slate-200/80 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-ink">{signal.symbol}</div>
                    <div className="text-sm text-slate-500">{signal.status.toUpperCase()}</div>
                  </div>
                  <SignalQualityBadge score={signal.confidence} />
                </div>
                <div className="mt-3 text-sm text-slate-600">{signal.reasons.join(" • ")}</div>
              </div>
            ))}
            {dashboard.recentSignals.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-500">
                Signals will appear here once the scanner evaluates live or mock intraday snapshots.
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </main>
  );
}

function MarketList({
  title,
  items,
  positive = false
}: {
  title: string;
  items: Array<{ symbol: string; lastPrice: number; previousClose: number; tradedValueCrore: number }>;
  positive?: boolean;
}) {
  return (
    <div className="rounded-3xl bg-slate-50 p-4">
      <div className="font-semibold text-ink">{title}</div>
      <div className="mt-4 space-y-3">
        {items.map((item) => {
          const changePct = ((item.lastPrice - item.previousClose) / item.previousClose) * 100;
          return (
            <div key={item.symbol} className="flex items-center justify-between rounded-2xl bg-white px-4 py-3">
              <div>
                <div className="font-semibold text-ink">{item.symbol}</div>
                <div className="text-xs text-slate-500">₹{item.tradedValueCrore.toFixed(1)}cr traded</div>
              </div>
              <div className={`font-semibold ${positive ? "text-mint" : "text-danger"}`}>{changePct.toFixed(2)}%</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function RadarRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-white/5 px-4 py-3">
      <span className="text-slate-300">{label}</span>
      <span className="font-semibold text-white">{value}</span>
    </div>
  );
}
