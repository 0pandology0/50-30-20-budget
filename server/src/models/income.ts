import db from '../db/connection';
import { UpsertIncomeInput } from '../validators/income';

export interface MonthlyIncome {
  id: number;
  user_id: number;
  month: string;
  amount_cents: number;
  created_at: string;
  updated_at: string;
}

export function findByMonth(userId: number, month: string): MonthlyIncome | undefined {
  return db.prepare(
    'SELECT * FROM monthly_income WHERE user_id = ? AND month = ?'
  ).get(userId, month) as MonthlyIncome | undefined;
}

export function findAll(userId: number): MonthlyIncome[] {
  return db.prepare(
    'SELECT * FROM monthly_income WHERE user_id = ? ORDER BY month DESC'
  ).all(userId) as MonthlyIncome[];
}

export function upsert(userId: number, input: UpsertIncomeInput): MonthlyIncome {
  db.prepare(`
    INSERT INTO monthly_income (user_id, month, amount_cents)
    VALUES (?, ?, ?)
    ON CONFLICT(user_id, month) DO UPDATE SET
      amount_cents = excluded.amount_cents,
      updated_at = datetime('now')
  `).run(userId, input.month, input.amount_cents);
  return findByMonth(userId, input.month)!;
}

export function getBucketBreakdown(userId: number, month: string) {
  const income = findByMonth(userId, month);
  if (!income) return null;

  // Check for bucket overrides
  const override = db.prepare(
    'SELECT * FROM bucket_overrides WHERE user_id = ? AND month = ?'
  ).get(userId, month) as { needs_pct: number; wants_pct: number; savings_pct: number } | undefined;

  const needsPct = override?.needs_pct ?? 50;
  const wantsPct = override?.wants_pct ?? 30;
  const savingsPct = override?.savings_pct ?? 20;

  return {
    income: income.amount_cents,
    needs: Math.round(income.amount_cents * needsPct / 100),
    wants: Math.round(income.amount_cents * wantsPct / 100),
    savings: Math.round(income.amount_cents * savingsPct / 100),
    percentages: { needs: needsPct, wants: wantsPct, savings: savingsPct },
  };
}
