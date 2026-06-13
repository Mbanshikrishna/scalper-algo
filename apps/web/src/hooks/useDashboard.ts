import { startTransition, useEffect, useState } from "react";
import type { DashboardDto } from "@momentum/shared";
import { fetchDashboard } from "../lib/api";

const emptyDashboard: DashboardDto = {
  topGainers: [],
  topLosers: [],
  volumeBreakouts: [],
  activeTrades: [],
  recentSignals: [],
  dailyMetrics: {
    realizedPnl: 0,
    unrealizedPnl: 0,
    dailyLossPct: 0,
    consecutiveLosses: 0,
    openPositions: 0,
    winRate: 0
  }
};

export function useDashboard() {
  const [dashboard, setDashboard] = useState<DashboardDto>(emptyDashboard);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const data = await fetchDashboard();
      if (cancelled) {
        return;
      }

      startTransition(() => {
        setDashboard(data);
        setLoading(false);
      });
    };

    void load();
    const timer = window.setInterval(load, 15000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  return { dashboard, loading };
}
