import db from '../db/connection';
import * as incomeModel from './income';
import { SurplusAllocationInput, BucketOverrideInput } from '../validators/months';

export function getSurplus(userId: number, month: string) {
  const bucketBreakdown = incomeModel.getBucketBreakdown(userId, month);
  if (!bucketBreakdown) return null;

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

  const surplus = {
    needs: Math.max(0, bucketBreakdown.needs - spentByBucket.needs),
    wants: Math.max(0, bucketBreakdown.wants - spentByBucket.wants),
    savings: Math.max(0, bucketBreakdown.savings - spentByBucket.savings),
  };

  const totalSurplus = surplus.needs + surplus.wants + surplus.savings;

  // Check existing allocations
  const existingAllocations = db.prepare(`
    SELECT * FROM surplus_allocations WHERE user_id = ? AND month = ?
  `).all(userId, month);

  const allocatedTotal = (existingAllocations as any[]).reduce(
    (sum: number, a: any) => sum + a.amount_cents, 0
  );

  // Check month status
  const monthStatus = db.prepare(
    'SELECT * FROM month_status WHERE user_id = ? AND month = ?'
  ).get(userId, month) as { status: string } | undefined;

  return {
    month,
    budget: bucketBreakdown,
    spent: spentByBucket,
    surplus,
    totalSurplus,
    allocatedTotal,
    remainingSurplus: totalSurplus - allocatedTotal,
    existingAllocations,
    monthStatus: monthStatus?.status ?? 'open',
  };
}

export function allocateSurplus(userId: number, input: SurplusAllocationInput) {
  const insertAllocation = db.prepare(`
    INSERT INTO surplus_allocations (user_id, month, bucket, amount_cents, target_type, target_special_budget_id)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertContribution = db.prepare(`
    INSERT INTO special_budget_contributions (special_budget_id, user_id, amount_cents, source, month, note)
    VALUES (?, ?, ?, 'surplus', ?, 'Surplus allocation')
  `);

  return db.transaction(() => {
    const results = [];
    for (const allocation of input.allocations) {
      const result = insertAllocation.run(
        userId, input.month, allocation.bucket, allocation.amount_cents,
        allocation.target_type, allocation.target_special_budget_id ?? null
      );

      if (allocation.target_type === 'special_budget' && allocation.target_special_budget_id) {
        insertContribution.run(
          allocation.target_special_budget_id, userId, allocation.amount_cents, input.month
        );
      }

      results.push({ id: result.lastInsertRowid, ...allocation });
    }
    return results;
  })();
}

export function closeMonth(userId: number, month: string) {
  db.prepare(`
    INSERT INTO month_status (user_id, month, status, closed_at)
    VALUES (?, ?, 'closed', datetime('now'))
    ON CONFLICT(user_id, month) DO UPDATE SET
      status = 'closed', closed_at = datetime('now')
  `).run(userId, month);

  return db.prepare(
    'SELECT * FROM month_status WHERE user_id = ? AND month = ?'
  ).get(userId, month);
}

export function getMonthStatus(userId: number, month: string) {
  return db.prepare(
    'SELECT * FROM month_status WHERE user_id = ? AND month = ?'
  ).get(userId, month) as { status: string; closed_at: string } | undefined;
}

export function getBucketOverrides(userId: number, month: string) {
  return db.prepare(
    'SELECT * FROM bucket_overrides WHERE user_id = ? AND month = ?'
  ).get(userId, month);
}

export function upsertBucketOverride(userId: number, input: BucketOverrideInput) {
  db.prepare(`
    INSERT INTO bucket_overrides (user_id, month, needs_pct, wants_pct, savings_pct)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id, month) DO UPDATE SET
      needs_pct = excluded.needs_pct,
      wants_pct = excluded.wants_pct,
      savings_pct = excluded.savings_pct
  `).run(userId, input.month, input.needs_pct, input.wants_pct, input.savings_pct);

  return getBucketOverrides(userId, input.month);
}

export function deleteBucketOverride(userId: number, month: string): boolean {
  const result = db.prepare(
    'DELETE FROM bucket_overrides WHERE user_id = ? AND month = ?'
  ).run(userId, month);
  return result.changes > 0;
}
