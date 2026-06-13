# AWS Deployment Guide

## Target Topology

- `EC2`: Runs Dockerized API and web services.
- `RDS PostgreSQL`: Persistent storage for trades, orders, signals, and analytics.
- `ElastiCache Redis`: Cache for market snapshots, rate limiting, and lightweight pub/sub.
- `CloudWatch Logs`: Structured application logs and operational alerts.

## Steps

1. Provision networking.
   - Create a VPC with public subnets for the load balancer and private subnets for RDS and Redis.
   - Restrict inbound access to the API through an Application Load Balancer and security groups.
2. Provision data stores.
   - Create an RDS PostgreSQL 16 instance with automated backups.
   - Create an ElastiCache Redis cluster or single-node instance for non-production.
3. Launch EC2.
   - Use Amazon Linux 2023 or Ubuntu 24.04.
   - Install Docker Engine and Docker Compose plugin.
   - Attach an IAM role with CloudWatch Logs write permissions and Secrets Manager read access if used.
4. Configure environment variables.
   - Set `DATABASE_URL`, `REDIS_URL`, broker credentials, and risk parameters.
   - Keep live trading credentials in AWS Systems Manager Parameter Store or Secrets Manager.
5. Deploy.
   - Copy the `platform` workspace to the EC2 host.
   - Run `docker compose build` and `docker compose up -d`.
   - Apply database migration `db/migrations/001_init.sql`.
6. Enable observability.
   - Ship API logs using the CloudWatch agent or Docker awslogs driver.
   - Configure alarms for failed health checks, elevated error rates, and daily loss limit breaches.

## Suggested CloudWatch Metrics

- `scanner.signals.generated`
- `trading.orders.submitted`
- `trading.orders.failed`
- `risk.daily_loss_pct`
- `risk.consecutive_losses`
- `positions.open_count`

## Release Process

- Run unit tests and backtest suites before each deployment.
- Deploy first in paper mode.
- Promote to live mode only after verifying broker connectivity and order acknowledgements.
