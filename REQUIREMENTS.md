# 50/30/20 Budget App — Requirements

## 1. Overview

50/30/20 budgeting is a methodology where total after-tax income is split into three buckets: **50% Needs** (housing, groceries, utilities), **30% Wants** (dining out, entertainment, hobbies), and **20% Savings**.

This application is a web-based budget tracker built around that methodology. It is designed to run locally for personal use but can be hosted on a web server for remote access.

What differentiates this app from other 50/30/20 tools is that it accounts for people who run their spending through **revolving credit** (credit cards) and pay them off monthly. Spending is tracked per purchase method — giving a running total per card over time — alongside the standard budget buckets and categories.

The app also supports **special budgets**: dedicated savings pools contributed to over multiple months (e.g., a vacation fund), from which expenses can be pulled without affecting the standard monthly 50/30/20 allocation.

## 2. Core Budget Tracking

- Monthly after-tax income is entered by the user and stored per month.
- Income is automatically split into Needs (50%), Wants (30%), and Savings (20%) buckets.
- **Bucket overrides** allow the user to temporarily adjust bucket percentages for any given month (e.g., 60/25/15). Custom percentages must sum to 100.
- Historical income records are retained for reference.

## 3. Expense Management

- A ledger allows full CRUD (create, read, update, delete) of individual expenses.
- Each expense records: date, vendor, amount, category, purchase method, and optional note.
- Expenses are filterable by date range, category, bucket, vendor, and purchase method.
- Vendor autocomplete suggests previously used vendor names.
- Each category is mapped to a bucket (Needs, Wants, or Savings), so expenses are automatically classified by bucket through their category.

## 4. Bank Statement Import

- Users can upload OFX/QFX files exported from banks or credit card providers.
- The server parses the file and extracts debit transactions.
- **Duplicate detection** flags transactions that closely match existing expenses (by date, amount, and vendor).
- Before uploading, users can **pre-select** a default category and purchase method to apply to all imported rows.
- After parsing, each transaction is displayed in an editable table where the user can:
  - Modify the vendor name
  - Assign a category and purchase method per row
  - Add a note
  - Select or deselect individual transactions
  - Apply default category/method to all rows at once
- Duplicates are highlighted and deselected by default.
- Only selected transactions with a category and purchase method assigned are eligible for import.

## 5. Special Budgets

- Users can create named special budgets (e.g., "Vacation 2026", "Clothing Fund").
- Special budgets can be designated as **ongoing** (no end date) or **one-time** (specific purpose).
- Contributions are made to special budgets from month-end surplus allocation.
- Expenses can be charged against a special budget instead of the standard monthly 50/30/20 allocation.
- Special budgets can be closed out; any remaining surplus can be reallocated.
- Each special budget has a detail view showing contributions, expenses, and current balance.

## 6. Month-End Processing

- At month's end, the app identifies surplus (unspent budget) in each bucket.
- The user is presented with options for disposing of surpluses:
  - Allocate to savings
  - Contribute to one or more special budgets
- Months can be closed to finalize allocations.

## 7. Dashboard & Analytics

### Monthly Dashboard
- **Bucket summary cards** showing spent vs. budget with progress bars for Needs, Wants, and Savings.
- **Burn-up chart** plotting cumulative actual spend per bucket against ideal pace lines over the days of the month.
- **Pace status chips** indicating whether each bucket is on track, needs watching, or is over-pacing.
- **Spending by Bucket** doughnut chart.
- **Spending by Category** bar chart (colored by bucket).
- **Daily Spending Timeline** line chart with daily and cumulative series.
- **Purchase Methods** summary list showing spend per method.
- **Recent Expenses** table with links to the full ledger.

### Insights Page
A dedicated analytics page with a configurable time window (3, 6, or 12 months):
- **Spending by Card Over Time** — stacked bar chart showing monthly spend broken down by purchase method.
- **Purchase Method × Bucket Heatmap** — table with color-intensity cells showing how much each card is used for Needs, Wants, and Savings.
- **Category Breakdown by Bucket** — expandable panels per bucket with horizontal bar charts of category spending; filterable by purchase method.
- **Top Vendors** — horizontal bar chart of highest-spend vendors with fuzzy normalization (grouping similar vendor names) and transaction counts.
- **Day-of-Week Spending** — bar chart showing average daily spend by day of the week.

## 8. Purchase Method Tracking

- Users can create and manage purchase methods (credit cards, checking accounts, cash).
- Each purchase method has a detail view showing:
  - Monthly spending totals
  - Spending trends over time
- Purchase methods use soft deletes (`is_active` flag) so historical expense references remain valid.

## 9. Settings

- **Theme toggle** — switch between light and dark mode.
- **Bucket overrides** — configure custom bucket percentages for the current month.

## 10. Design

- The web app uses open-source components suited to charts, graphs, ledgers, and dashboards.
- **Vue 3** with **Vuetify 3** (Material Design) for the UI framework.
- **vue-chartjs** (Chart.js) for all chart visualizations.
- **Pinia** for client-side state management.
- **Express** with **TypeScript** on the server.
- **SQLite** (via better-sqlite3) for the database — no external database server required.
- **Zod** for request validation.
- All monetary values stored as integers (cents) to avoid floating-point precision issues.
