import type { DashboardDto } from "@momentum/shared";

const fallbackDashboard: DashboardDto = {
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

export async function fetchDashboard(): Promise<DashboardDto> {
  const baseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";
  try {
    const response = await fetch(`${baseUrl}/api/dashboard`);
    if (!response.ok) {
      throw new Error("Dashboard request failed");
    }
    return (await response.json()) as DashboardDto;
  } catch {
    return fallbackDashboard;
  }
}
