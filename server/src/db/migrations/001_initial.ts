import Database from 'better-sqlite3';

export function up(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS monthly_income (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      month TEXT NOT NULL,
      amount_cents INTEGER NOT NULL CHECK(amount_cents >= 0),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, month)
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      name TEXT NOT NULL,
      bucket TEXT NOT NULL CHECK(bucket IN ('needs', 'wants', 'savings')),
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, name)
    );

    CREATE TABLE IF NOT EXISTS purchase_methods (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('credit_card', 'checking', 'cash', 'other')),
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, name)
    );

    CREATE TABLE IF NOT EXISTS special_budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      name TEXT NOT NULL,
      description TEXT,
      goal_cents INTEGER,
      is_ongoing INTEGER NOT NULL DEFAULT 0,
      is_closed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      closed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      date TEXT NOT NULL,
      vendor TEXT NOT NULL,
      amount_cents INTEGER NOT NULL CHECK(amount_cents > 0),
      category_id INTEGER NOT NULL REFERENCES categories(id),
      purchase_method_id INTEGER NOT NULL REFERENCES purchase_methods(id),
      special_budget_id INTEGER REFERENCES special_budgets(id),
      note TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_expenses_user_date ON expenses(user_id, date);
    CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category_id);
    CREATE INDEX IF NOT EXISTS idx_expenses_purchase_method ON expenses(purchase_method_id);
    CREATE INDEX IF NOT EXISTS idx_expenses_special_budget ON expenses(special_budget_id);

    CREATE TABLE IF NOT EXISTS special_budget_contributions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      special_budget_id INTEGER NOT NULL REFERENCES special_budgets(id),
      user_id INTEGER NOT NULL REFERENCES users(id),
      amount_cents INTEGER NOT NULL CHECK(amount_cents > 0),
      source TEXT NOT NULL CHECK(source IN ('surplus', 'manual')),
      month TEXT NOT NULL,
      note TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS surplus_allocations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      month TEXT NOT NULL,
      bucket TEXT NOT NULL CHECK(bucket IN ('needs', 'wants', 'savings')),
      amount_cents INTEGER NOT NULL CHECK(amount_cents > 0),
      target_type TEXT NOT NULL CHECK(target_type IN ('savings', 'special_budget')),
      target_special_budget_id INTEGER REFERENCES special_budgets(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS month_status (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      month TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'closed')),
      closed_at TEXT,
      UNIQUE(user_id, month)
    );

    CREATE TABLE IF NOT EXISTS bucket_overrides (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      month TEXT NOT NULL,
      needs_pct INTEGER NOT NULL CHECK(needs_pct >= 0 AND needs_pct <= 100),
      wants_pct INTEGER NOT NULL CHECK(wants_pct >= 0 AND wants_pct <= 100),
      savings_pct INTEGER NOT NULL CHECK(savings_pct >= 0 AND savings_pct <= 100),
      CHECK(needs_pct + wants_pct + savings_pct = 100),
      UNIQUE(user_id, month)
    );
  `);
}
