# 50/30/20 Budget App

A personal budgeting web application built around the [50/30/20 rule](https://en.wikipedia.org/wiki/50/30/20_budget_rule) — allocate 50% of after-tax income to **Needs**, 30% to **Wants**, and 20% to **Savings**.

## What Makes This Different

Most budget apps assume you pay for everything from a checking account. This one is built for people who **run their spending through credit cards** and pay them off monthly. It tracks spending per purchase method (credit cards, checking, cash) alongside the standard budget buckets, giving you a running total per card over time.

It also supports **special budgets** — dedicated savings pools you contribute to over multiple months (e.g., a vacation fund or holiday shopping budget). When you spend from a special budget, the expense pulls from that pool instead of your standard monthly 50/30/20 allocation.

## Features

- **Monthly Dashboard** — Doughnut, bar, and line charts showing spending vs. budget by bucket, category, and over time; burn-up chart comparing actual spend against ideal pace per bucket; pace status chips (on track / watch / over-pacing)
- **Insights & Analytics** — Dedicated analytics page with configurable time windows (3 / 6 / 12 months):
  - Spending by card over time (stacked bar)
  - Purchase method × bucket heatmap
  - Category breakdown by bucket with purchase method filter
  - Top vendors with fuzzy normalization
  - Day-of-week average spending patterns
- **OFX/QFX Import** — Upload bank or credit card statements; server-side parsing with duplicate detection, pre-select default category and purchase method, inline editing of vendor/category/method per row, select/deselect individual transactions before committing
- **Expense Ledger** — Full CRUD with filtering by date, category, bucket, vendor, and purchase method
- **Income Management** — Set monthly after-tax income with historical tracking
- **Category Management** — Create categories mapped to Needs, Wants, or Savings buckets
- **Purchase Method Tracking** — Track spending per credit card, checking account, or cash with per-method dashboards
- **Special Budgets** — Create ongoing or one-time savings goals, contribute from surplus, and spend against them
- **Month-End Surplus Allocation** — Identify unspent budget at month's end and allocate surplus to savings or special budgets
- **Bucket Overrides** — Temporarily adjust the 50/30/20 split for months when needs exceed 50% (custom percentages must sum to 100)
- **Settings** — Theme toggle (light/dark) and bucket percentage configuration

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Monorepo** | npm workspaces (`server/`, `client/`) |
| **Server** | Express 4, TypeScript, better-sqlite3, Zod |
| **Client** | Vue 3, Vuetify 3 (Material Design), Vite, Pinia, vue-chartjs |
| **Database** | SQLite (file-based, no external DB needed) |

## Prerequisites

- **Node.js** >= 18 (tested with v25)
- **npm** >= 8 (for workspace support)

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/0pandology0/50_30_20.git
cd 50_30_20
```

### 2. Install dependencies

From the project root:

```bash
npm install
```

This installs dependencies for both the server and client workspaces.

### 3. Start the development servers

```bash
npm run dev
```

This starts both servers concurrently:

- **Client** — [http://localhost:5173](http://localhost:5173)
- **API Server** — [http://localhost:3001](http://localhost:3001)

The client proxies API requests to the server automatically, so just open the client URL.

### 4. That's it

On first launch the server will:
- Create the SQLite database (`server/budget.db`)
- Run all migrations to set up the schema
- Seed a default user with starter categories (Rent, Groceries, Dining Out, etc.) and purchase methods (Primary Checking, Main Credit Card, Cash)

No environment variables or external services required.

## Project Structure

```
50_30_20/
├── package.json              # Workspace root
├── server/
│   ├── src/
│   │   ├── index.ts          # Express app entry point
│   │   ├── db/
│   │   │   ├── connection.ts # SQLite setup (WAL mode)
│   │   │   ├── migrate.ts    # Migration runner
│   │   │   ├── seed.ts       # Default data seeding
│   │   │   └── migrations/   # Schema definitions
│   │   ├── middleware/       # Auth context, error handling
│   │   ├── routes/           # API route handlers
│   │   ├── models/           # Business logic & DB queries
│   │   └── validators/       # Zod request schemas
│   └── budget.db             # SQLite database (auto-created)
├── client/
│   ├── src/
│   │   ├── App.vue           # Root layout with nav drawer
│   │   ├── views/            # Page components (12 views)
│   │   ├── components/       # Shared components
│   │   ├── composables/      # Reusable logic (currency, month, snackbar)
│   │   ├── api/              # Axios API client layer
│   │   ├── stores/           # Pinia state management
│   │   ├── router/           # Vue Router config
│   │   └── plugins/          # Vuetify setup
│   └── vite.config.ts        # Dev server & API proxy config
```

## API Overview

All endpoints are prefixed with `/api/v1`. The server uses POC authentication (hardcoded user) — this is a local-first app, not production auth.

| Endpoint | Description |
|----------|-------------|
| `GET /api/v1/health` | Health check |
| `/api/v1/categories` | CRUD for expense categories |
| `/api/v1/purchase-methods` | CRUD for payment methods |
| `/api/v1/income` | Set and retrieve monthly income |
| `/api/v1/expenses` | Create/read/filter expenses, vendor suggestions |
| `/api/v1/dashboard` | Monthly budget breakdown, chart data, and insights (purchase method trends, bucket heatmap, category breakdown, top vendors, day-of-week spending) |
| `/api/v1/import` | Parse and bulk-import OFX/QFX bank statement files |
| `/api/v1/special-budgets` | CRUD for special budgets with contributions |
| `/api/v1/months` | Month status, surplus allocation, bucket overrides |

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start both client and server in dev mode |
| `npm run build` | Build both client and server for production |
| `npm run lint` | Type-check both workspaces |

## Design Decisions

- **All money is stored as integers (cents)** to avoid floating-point precision issues
- **Soft deletes** — Categories and purchase methods use an `is_active` flag so historical expenses retain their references
- **SQLite with WAL mode** — No database server to install; the DB is a single file that gets created automatically
- **No `.env` required** — Sensible defaults for local development; `PORT` and `DB_PATH` can be overridden via environment variables if needed

## License

This project is provided as-is for personal use.
