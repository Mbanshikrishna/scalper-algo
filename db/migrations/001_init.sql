CREATE TABLE IF NOT EXISTS stocks (
  id UUID PRIMARY KEY,
  symbol VARCHAR(32) NOT NULL UNIQUE,
  exchange VARCHAR(8) NOT NULL,
  isin VARCHAR(16),
  name VARCHAR(255) NOT NULL,
  sector VARCHAR(128),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS market_data (
  id BIGSERIAL PRIMARY KEY,
  stock_id UUID NOT NULL REFERENCES stocks(id),
  candle_start TIMESTAMPTZ NOT NULL,
  interval VARCHAR(8) NOT NULL,
  open NUMERIC(14, 4) NOT NULL,
  high NUMERIC(14, 4) NOT NULL,
  low NUMERIC(14, 4) NOT NULL,
  close NUMERIC(14, 4) NOT NULL,
  volume BIGINT NOT NULL,
  vwap NUMERIC(14, 4) NOT NULL,
  traded_value NUMERIC(18, 2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (stock_id, candle_start, interval)
);

CREATE TABLE IF NOT EXISTS signals (
  id UUID PRIMARY KEY,
  stock_id UUID NOT NULL REFERENCES stocks(id),
  strategy_name VARCHAR(64) NOT NULL,
  signal_type VARCHAR(16) NOT NULL,
  status VARCHAR(16) NOT NULL,
  confidence_score INTEGER NOT NULL,
  rationale JSONB NOT NULL,
  snapshot JSONB NOT NULL,
  generated_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY,
  external_order_id VARCHAR(128),
  broker VARCHAR(32) NOT NULL,
  stock_id UUID NOT NULL REFERENCES stocks(id),
  signal_id UUID REFERENCES signals(id),
  side VARCHAR(8) NOT NULL,
  order_type VARCHAR(16) NOT NULL,
  status VARCHAR(16) NOT NULL,
  quantity INTEGER NOT NULL,
  requested_price NUMERIC(14, 4),
  filled_price NUMERIC(14, 4),
  placed_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB
);

CREATE TABLE IF NOT EXISTS positions (
  id UUID PRIMARY KEY,
  stock_id UUID NOT NULL REFERENCES stocks(id),
  broker VARCHAR(32) NOT NULL,
  mode VARCHAR(16) NOT NULL,
  side VARCHAR(8) NOT NULL,
  quantity INTEGER NOT NULL,
  entry_price NUMERIC(14, 4) NOT NULL,
  current_price NUMERIC(14, 4) NOT NULL,
  stop_loss_price NUMERIC(14, 4) NOT NULL,
  trailing_stop_price NUMERIC(14, 4) NOT NULL,
  vwap_at_entry NUMERIC(14, 4) NOT NULL,
  highest_price NUMERIC(14, 4) NOT NULL,
  status VARCHAR(16) NOT NULL,
  opened_at TIMESTAMPTZ NOT NULL,
  closed_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB
);

CREATE TABLE IF NOT EXISTS trades (
  id UUID PRIMARY KEY,
  position_id UUID NOT NULL REFERENCES positions(id),
  entry_order_id UUID NOT NULL REFERENCES orders(id),
  exit_order_id UUID REFERENCES orders(id),
  gross_pnl NUMERIC(18, 2) NOT NULL DEFAULT 0,
  net_pnl NUMERIC(18, 2) NOT NULL DEFAULT 0,
  fees NUMERIC(18, 2) NOT NULL DEFAULT 0,
  return_pct NUMERIC(10, 6) NOT NULL DEFAULT 0,
  exit_reason VARCHAR(32),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS daily_statistics (
  id UUID PRIMARY KEY,
  trading_day DATE NOT NULL UNIQUE,
  starting_capital NUMERIC(18, 2) NOT NULL,
  ending_capital NUMERIC(18, 2) NOT NULL,
  realized_pnl NUMERIC(18, 2) NOT NULL DEFAULT 0,
  unrealized_pnl NUMERIC(18, 2) NOT NULL DEFAULT 0,
  total_trades INTEGER NOT NULL DEFAULT 0,
  winning_trades INTEGER NOT NULL DEFAULT 0,
  losing_trades INTEGER NOT NULL DEFAULT 0,
  consecutive_losses INTEGER NOT NULL DEFAULT 0,
  max_drawdown NUMERIC(10, 6) NOT NULL DEFAULT 0,
  risk_state JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS strategy_parameters (
  id UUID PRIMARY KEY,
  strategy_name VARCHAR(64) NOT NULL,
  version VARCHAR(32) NOT NULL,
  parameters JSONB NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (strategy_name, version)
);

CREATE INDEX IF NOT EXISTS idx_market_data_stock_interval_time
  ON market_data (stock_id, interval, candle_start DESC);

CREATE INDEX IF NOT EXISTS idx_signals_generated_at
  ON signals (generated_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_placed_at
  ON orders (placed_at DESC);

CREATE INDEX IF NOT EXISTS idx_positions_status
  ON positions (status, opened_at DESC);

CREATE INDEX IF NOT EXISTS idx_trades_created_at
  ON trades (created_at DESC);
