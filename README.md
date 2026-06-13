# Momentum Breakout Trading Platform

Production-oriented monorepo for an intraday momentum breakout bot focused on Indian equities across NSE and BSE.

## Workspace Layout

- `apps/api`: Express + TypeScript trading API, orchestration engine, backtesting, paper/live execution.
- `apps/web`: React 19 + Vite + Tailwind dashboard for scanner, active trades, P&L, and risk.
- `packages/shared`: Shared DTOs and enums used by backend and frontend.
- `db/migrations`: PostgreSQL schema and indexes.
- `infra`: Docker and AWS deployment assets.
- `docs`: Deployment and operations runbooks.

## Key Capabilities

- Momentum breakout scanner with VWAP, volume, traded value, and intraday-high breakout checks.
- AI-assisted signal quality scoring to reject likely false breakouts.
- Paper trading and live trading modes behind a broker abstraction.
- Risk controls for per-trade risk, max daily loss, consecutive losses, and position caps.
- Backtesting engine with Sharpe ratio, max drawdown, profit factor, win rate, and equity curve output.

## Quick Start

```bash
npm install
cp .env.example .env
docker compose up -d postgres redis
npm run dev --workspace @momentum/api
npm run dev --workspace @momentum/web
```

## Notes

- Live broker adapters are structured for Dhan and Angel One but require credentials and exchange-approved deployment.
- The default market data provider is `mock` so the dashboard and test suite can run before broker wiring is complete.
