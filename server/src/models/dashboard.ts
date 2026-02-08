import db from '../db/connection';
import * as incomeModel from './income';

export function getMonthlyDashboard(userId: number, month: string) {
  const bucketBreakdown = incomeModel.getBucketBreakdown(userId, month);

  // Spending by bucket (excluding special budget expenses)
  const bucketSpending = db.prepare(`
    SELECT c.bucket, COALESCE(SUM(e.amount_cents), 0) as spent_cents
    FROM expenses e
    JOIN categories c ON c.id = e.category_id
    WHERE e.user_id = ? AND substr(e.date, 1, 7) = ? AND e.special_budget_id IS NULL
    GROUP BY c.bucket
  `).all(userId, month) as { bucket: string; spent_cents: number }[];

  const spentByBucket: Record<string, number> = { needs: 0, wants: 0, savings: 0 };
  for (const row of bucketSpending) {
    spentByBucket[row.bucket] = row.spent_cents;
  }

  // Spending by category
  const categorySpending = db.prepare(`
    SELECT c.id, c.name, c.bucket, SUM(e.amount_cents) as spent_cents, COUNT(e.id) as count
    FROM expenses e
    JOIN categories c ON c.id = e.category_id
    WHERE e.user_id = ? AND substr(e.date, 1, 7) = ? AND e.special_budget_id IS NULL
    GROUP BY c.id
    ORDER BY spent_cents DESC
  `).all(userId, month) as { id: number; name: string; bucket: string; spent_cents: number; count: number }[];

  // Purchase method breakdown
  const purchaseMethodSpending = db.prepare(`
    SELECT pm.id, pm.name, pm.type, SUM(e.amount_cents) as spent_cents, COUNT(e.id) as count
    FROM expenses e
    JOIN purchase_methods pm ON pm.id = e.purchase_method_id
    WHERE e.user_id = ? AND substr(e.date, 1, 7) = ?
    GROUP BY pm.id
    ORDER BY spent_cents DESC
  `).all(userId, month) as { id: number; name: string; type: string; spent_cents: number; count: number }[];

  // Daily spending timeline
  const timeline = db.prepare(`
    SELECT e.date, SUM(e.amount_cents) as spent_cents, COUNT(e.id) as count
    FROM expenses e
    WHERE e.user_id = ? AND substr(e.date, 1, 7) = ? AND e.special_budget_id IS NULL
    GROUP BY e.date
    ORDER BY e.date
  `).all(userId, month) as { date: string; spent_cents: number; count: number }[];

  // Recent expenses
  const recentExpenses = db.prepare(`
    SELECT e.*, c.name as category_name, c.bucket as category_bucket,
      pm.name as purchase_method_name, pm.type as purchase_method_type,
      sb.name as special_budget_name
    FROM expenses e
    JOIN categories c ON c.id = e.category_id
    JOIN purchase_methods pm ON pm.id = e.purchase_method_id
    LEFT JOIN special_budgets sb ON sb.id = e.special_budget_id
    WHERE e.user_id = ? AND substr(e.date, 1, 7) = ?
    ORDER BY e.date DESC, e.id DESC
    LIMIT 10
  `).all(userId, month);

  return {
    month,
    income: bucketBreakdown,
    spending: {
      byBucket: spentByBucket,
      byCategory: categorySpending,
      byPurchaseMethod: purchaseMethodSpending,
      timeline,
    },
    recentExpenses,
  };
}

export function getPurchaseMethodTrends(userId: number, months: number = 6) {
  const cutoff = db.prepare(`
    SELECT date(substr(?, 1, 7) || '-01', '-' || ? || ' months') as cutoff
  `).get(new Date().toISOString().slice(0, 10), months) as { cutoff: string };

  return db.prepare(`
    SELECT substr(e.date, 1, 7) as month,
      pm.id as purchase_method_id, pm.name as purchase_method_name,
      SUM(e.amount_cents) as spent_cents
    FROM expenses e
    JOIN purchase_methods pm ON pm.id = e.purchase_method_id
    WHERE e.user_id = ? AND e.date >= ?
    GROUP BY substr(e.date, 1, 7), pm.id
    ORDER BY month, pm.name
  `).all(userId, cutoff.cutoff) as {
    month: string;
    purchase_method_id: number;
    purchase_method_name: string;
    spent_cents: number;
  }[];
}

export function getPurchaseMethodBucketHeatmap(userId: number, months: number = 6) {
  const cutoff = db.prepare(`
    SELECT date(substr(?, 1, 7) || '-01', '-' || ? || ' months') as cutoff
  `).get(new Date().toISOString().slice(0, 10), months) as { cutoff: string };

  return db.prepare(`
    SELECT pm.id as purchase_method_id, pm.name as purchase_method_name,
      c.bucket, SUM(e.amount_cents) as spent_cents
    FROM expenses e
    JOIN purchase_methods pm ON pm.id = e.purchase_method_id
    JOIN categories c ON c.id = e.category_id
    WHERE e.user_id = ? AND e.date >= ? AND e.special_budget_id IS NULL
    GROUP BY pm.id, c.bucket
    ORDER BY pm.name, c.bucket
  `).all(userId, cutoff.cutoff) as {
    purchase_method_id: number;
    purchase_method_name: string;
    bucket: string;
    spent_cents: number;
  }[];
}

export function getMultiMonthTrends(userId: number, months: number = 6) {
  return db.prepare(`
    SELECT substr(e.date, 1, 7) as month, c.bucket,
      SUM(e.amount_cents) as spent_cents
    FROM expenses e
    JOIN categories c ON c.id = e.category_id
    WHERE e.user_id = ? AND e.special_budget_id IS NULL
    GROUP BY substr(e.date, 1, 7), c.bucket
    ORDER BY month DESC
    LIMIT ?
  `).all(userId, months * 3) as { month: string; bucket: string; spent_cents: number }[];
}
