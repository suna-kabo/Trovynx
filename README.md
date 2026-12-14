# Trovynx

A fast, dark-first daily US equity theme performance dashboard with keyless market data sync and instant peer comparison.

**Live:** [trovynx.vercel.app](https://trovynx.vercel.app)

## Overview

Trovynx tracks daily (`1D`), weekly (`1W`), and monthly (`1M`) performance across 36 curated US market themes using outlier-resistant medians and advancing participation counts. Stocks can belong to multiple overlapping themes, making it straightforward to inspect peer strength from any ticker.

## Highlights

- **Curated Themes with Overlap:** 36 market themes spanning 1,460+ active US equities (Common stocks + ADRs) where multi-theme leaders (e.g., `NVDA`, `MU`, `COIN`, `PLTR`, `TSLA`, `IREN`) appear in every relevant basket. Biotechnology is included and hidden by default with a one-click toggle.
- **Instant Ticker-to-Theme Search (`/` or `⌘K`):** Jump directly from any ticker or company name to every theme it belongs to, opening the peer table with the selected stock highlighted.
- **Scanner & Liquidity Filtering:** Dynamically enforces US equity eligibility (`Market Cap ≥ $100M`, `Price ≥ $5`, `NYSE & NASDAQ`, `Common Stock + ADR`, `10D Avg Vol > 500K`, `1M Rolling Dollar Vol > $1B`), plus on-the-fly daily dollar volume filters (`All`, `$50M+`, `$100M+`, `$500M+`).
- **Overview & Table Views:** Switch between a luminance-graded theme grid and a sortable performance leaderboard, plus one-click TradingView chart links and watchlist copy.
- **Keyless Daily Auto-Sync:** Powered by TradingView's public scanner endpoint (no API keys required) and a DST-aware GitHub Actions schedule that automatically handles US Eastern Daylight Time (EDT) and Standard Time (EST) after market close while skipping weekends and US market holidays.

## Tech Stack

- **Framework:** Next.js 16 (App Router, Static Pre-rendering) & React 19
- **Language & Styling:** TypeScript, Tailwind CSS v4, Motion, Sonner
- **Testing:** Vitest
- **Automation & Hosting:** GitHub Actions + Vercel

## Local Development

```bash
git clone https://github.com/suna-kabo/Trovynx.git
cd Trovynx
npm install
npm run sync
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start local development server |
| `npm run sync` | Fetch latest keyless market data into `src/data/snapshot.json` |
| `npm test` | Run unit tests (median math, overlap search, liquidity floors, DST sync gate) |
| `npm run build` | Build production static bundle |

## Customizing Themes

Edit [`src/data/themes.json`](src/data/themes.json) to add, rename, or reorganize themes and overlapping stock memberships, then run `npm run sync`.

## Automated Daily Updates

[`.github/workflows/daily-sync.yml`](.github/workflows/daily-sync.yml) triggers weekdays at `20:30 UTC` and `21:30 UTC`. The sync script checks `America/New_York` time (`>= 16:20`), skips weekends and US market holidays, and ensures only one post-close commit runs per trading session—automatically triggering a fresh Vercel deployment.

## License

[MIT](LICENSE)
