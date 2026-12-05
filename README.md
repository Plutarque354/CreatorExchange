# CreatorExchange

[Open the live demo](https://plutarque354.github.io/CreatorExchange/)

An English-language paper exchange for 12 fictional creator businesses. Each browser starts with CAD 10,000. Choose Echo Vale on the market page, inspect its chart and profile, review a demo order and confirm it. Open Portfolio to inspect the receipt and position.

## Run locally

Use Node.js 22 or newer and npm. From the project directory:

```sh
npm ci
npm run dev
```

Open the localhost address printed by Vite. Browser storage and Web Locks require localhost or HTTPS. To preview the production build, run `npm run build` and `npm run preview`. No API keys or accounts are needed.

## Routes

| Route | Function |
| --- | --- |
| `#/market` | Search, filter, sort and save creators |
| `#/creator/ECHO` | Chart, profile, discovery, order book and ticket |
| `#/portfolio` | Cash, average-cost positions, reservations, receipts and performance |
| `#/watchlist` | Saved creators |
| `#/studio` | Local mock issuer application and review |
| `#/settings` | Fee rate, simulated clock, methodology and confirmed reset |

## How the market works

The initial 365 days consist of deterministic hourly synthetic OHLCV bars. Time windows select the latest 24, 168, 720, 2,160 or 8,760 hours, or all observations. Aggregation uses fixed UTC buckets with the earliest open, extrema, latest close and summed share volume. At inception 1Y and ALL cover the same history. Clock advances without executions carry the last price forward with zero volume. The sidebar and header identify the paper account. Discovery starts with the current category, followed by other fictional creators in seed order.

A single synthetic counterparty posts a bid and ask with finite depth. The market clock advances only on request. A market order takes the displayed side, with any excess cancelled. Limit orders may rest and fill in installments. Higher bids and lower asks take precedence, followed by submission order. Open buys reserve limit-price cash plus a conservative per-share fee ceiling to cover split fills. Open sells reserve shares. Cancelling releases reserves. Fee changes affect newly submitted orders. Each secondary fill charges one commission, initially 50 basis points rounded half-up to the cent. Weighted-average cost includes buy fees. Sales release basis proportionally and realize net proceeds less that basis.

Each company starts with 10,000–21,000 issued shares held by the synthetic counterparty. Up to 1,000 additional shares can be subscribed through the primary offering at a fixed price. They increase issued shares and issuer cash at zero commission. Secondary trading transfers existing shares. Market cap uses actual issued shares and last secondary trade price. Account equity is cash plus positions marked to that price. Portfolio snapshots are recorded per account event, so the horizontal axis is event sequence.

## Implementation

React, TypeScript, Vite and TradingView Lightweight Charts. The relative asset base and hash routes support a private local build and hosting under /CreatorExchange/. The code uses fictional initial avatars. All external creator profile buttons are disabled. No social data is scraped.

- `market.ts` defines listings, prices in integer cents, seeded history and aggregation.
- `engine.ts` applies atomic simulated events and computes fill records, holdings, issuer proceeds and reserves.
- `repository.ts` defines the storage interface and versioned account journal. Replay derives balances and positions. Request IDs deduplicate repeated commands. A Web Lock serializes updates across tabs, while a changed trading revision forces a fresh review. Incompatible or corrupt data opens a recovery screen with a confirmed reset.
- Page components handle navigation, ticket preview, interactive charts, discovery and local drafts. Clearing site data clears the account. Local data is editable by the device owner and unsuitable for real funds. Replay is intended for short validation sessions.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run smoke
```

Browser tests exercise the project subpath at 320 and 1440 pixels. Set CHROMIUM_PATH to use an existing Chromium binary.

## GitHub workflow

Target private repository: Plutarque354/CreatorExchange. Initialize main, then push the implementation to feature/paper-exchange. If starting with this ZIP and an initialized repository, clone the repository, create the feature branch from main, and copy the project contents including .github into the checkout. Commit, push and open a pull request against main. The Check application workflow runs lint, typecheck, unit tests, production build and browser tests. Merge after CI passes. If public hosting is explicitly chosen later and the account supports Pages, select GitHub Actions as the Pages source and manually run Publish demo manually on main. Validate a direct creator route after deployment.

## Future work

The validation roadmap and assumed budgets are in docs/Project-Plan.md. A real service would require a separate implementation and specialist Canadian securities review. Planned architecture includes a server-authoritative transactional PostgreSQL ledger, verified issuer identity and consent, audited disclosures, MFA, role-based authorization, idempotent orders, market surveillance, custody and settlement partners, and independent security review. No real-money integration is present.

Chart attribution: TradingView Lightweight Charts™ v5.0.9. Copyright © 2025 TradingView, Inc. Apache License 2.0. https://www.tradingview.com/
