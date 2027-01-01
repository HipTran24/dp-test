# DP-Test Order & Telemetry Gateway

Sample production-style Node.js microservice repository connected to **DevSphere** (`DPT` project) for end-to-end PM lifecycle verification:

- **DPT-3**: Core order ledger validation & GitHub Actions CI workflow
- **DPT-4**: Rolling latency percentile telemetry aggregator
- **DPT-5**: Tiered volume discount & regional tax calculator (`PR #1` - Merged)
- **DPT-7**: Bounded retry queue with dead-letter quarantine (`PR #2` - Open in Review)
- **DPT-9**: Sliding-window burst limiter boundary fix (`PR #3` - Open in Progress)
- **DPT-19**: Batch order reconciliation engine & discrepancy alerting (`src/reconciliation.js`)
