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

  // Bucket timeline for burn-up chart
  const bucketTimeline = getBucketTimeline(userId, month);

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
      bucketTimeline,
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

function getMonthsCutoff(months: number): string {
  const row = db.prepare(`
    SELECT date(substr(?, 1, 7) || '-01', '-' || ? || ' months') as cutoff
  `).get(new Date().toISOString().slice(0, 10), months) as { cutoff: string };
  return row.cutoff;
}

export function getCategoryBreakdownByBucket(userId: number, months: number = 6, purchaseMethodId?: number) {
  const cutoff = getMonthsCutoff(months);
  const params: (number | string)[] = [userId, cutoff];
  let pmFilter = '';
  if (purchaseMethodId) {
    pmFilter = 'AND e.purchase_method_id = ?';
    params.push(purchaseMethodId);
  }

  return db.prepare(`
    SELECT c.id as category_id, c.name as category_name, c.bucket,
      SUM(e.amount_cents) as spent_cents, COUNT(e.id) as count
    FROM expenses e
    JOIN categories c ON c.id = e.category_id
    WHERE e.user_id = ? AND e.date >= ? AND e.special_budget_id IS NULL ${pmFilter}
    GROUP BY c.id
    ORDER BY c.bucket, spent_cents DESC
  `).all(...params) as {
    category_id: number;
    category_name: string;
    bucket: string;
    spent_cents: number;
    count: number;
  }[];
}

export function normalizeVendor(vendor: string): string {
  let v = vendor.toLowerCase();
  // Strip POS prefixes
  v = v.replace(/^(sq \*|tst\*|sp \*|sq\*)/, '');
  // Remove trailing transaction IDs like *AB5678 or #1234
  v = v.replace(/[*#][a-z0-9]{4,}$/i, '');
  // Strip trailing digits/punctuation noise
  v = v.replace(/[\d\s.*#]+$/, '');
  return v.trim();
}

export function getTopVendors(userId: number, months: number = 6, limit: number = 10) {
  const cutoff = getMonthsCutoff(months);

  const rows = db.prepare(`
    SELECT e.vendor, SUM(e.amount_cents) as spent_cents, COUNT(e.id) as count
    FROM expenses e
    WHERE e.user_id = ? AND e.date >= ? AND e.special_budget_id IS NULL
    GROUP BY e.vendor
  `).all(userId, cutoff) as { vendor: string; spent_cents: number; count: number }[];

  // Normalize and merge
  const merged = new Map<string, { normalized: string; spent_cents: number; count: number }>();
  for (const row of rows) {
    const norm = normalizeVendor(row.vendor);
    const key = norm || row.vendor.toLowerCase().trim();
    const existing = merged.get(key);
    if (existing) {
      existing.spent_cents += row.spent_cents;
      existing.count += row.count;
    } else {
      merged.set(key, { normalized: key, spent_cents: row.spent_cents, count: row.count });
    }
  }

  return [...merged.values()]
    .sort((a, b) => b.spent_cents - a.spent_cents)
    .slice(0, limit);
}

export function getDayOfWeekSpending(userId: number, months: number = 6) {
  const cutoff = getMonthsCutoff(months);

  return db.prepare(`
    SELECT CAST(strftime('%w', e.date) AS INTEGER) as day_of_week,
      SUM(e.amount_cents) as total_cents,
      COUNT(DISTINCT substr(e.date, 1, 4) || '-' || strftime('%W', e.date)) as week_count,
      COUNT(e.id) as transaction_count
    FROM expenses e
    WHERE e.user_id = ? AND e.date >= ? AND e.special_budget_id IS NULL
    GROUP BY day_of_week
    ORDER BY day_of_week
  `).all(userId, cutoff) as {
    day_of_week: number;
    total_cents: number;
    week_count: number;
    transaction_count: number;
  }[];
}

export function getBucketTimeline(userId: number, month: string) {
  return db.prepare(`
    SELECT e.date, c.bucket, SUM(e.amount_cents) as spent_cents
    FROM expenses e
    JOIN categories c ON c.id = e.category_id
    WHERE e.user_id = ? AND substr(e.date, 1, 7) = ? AND e.special_budget_id IS NULL
    GROUP BY e.date, c.bucket
    ORDER BY e.date
  `).all(userId, month) as { date: string; bucket: string; spent_cents: number }[];
}
