# Trovynx

Daily US market theme strength, participation, and peer comparison dashboard.

## Features

- **47 Curated Themes** with overlapping stock memberships (Biotechnology hidden by default, toggleable).
- **1D / 1W / 1M Horizons** computed with outlier-resistant medians and advancing participation counts.
- **Instant Ticker Search (`/` or `⌘K`)** showing every theme a stock belongs to and jumping directly to peer comparison with the stock highlighted.
- **Liquidity Filtering** (`All`, `$50M+`, `$100M+`, `$500M+` average dollar volume).
- **Keyless Auto-Sync** via TradingView's public scanner endpoint and a DST-aware post-close GitHub Actions workflow (`America/New_York` 16:20+ check covering both EDT and EST).

## Local Development

```bash
npm install --legacy-peer-deps
npm run sync
npm run dev
```

## Verification

```bash
npm test
npm run build
```
