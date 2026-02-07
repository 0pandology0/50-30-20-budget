import db from '../db/connection';
import { CreateSpecialBudgetInput, UpdateSpecialBudgetInput, CreateContributionInput } from '../validators/specialBudgets';

export interface SpecialBudget {
  id: number;
  user_id: number;
  name: string;
  description: string | null;
  goal_cents: number | null;
  is_ongoing: number;
  is_closed: number;
  created_at: string;
  closed_at: string | null;
}

export interface SpecialBudgetWithBalance extends SpecialBudget {
  total_contributions: number;
  total_spent: number;
  balance: number;
}

export interface Contribution {
  id: number;
  special_budget_id: number;
  user_id: number;
  amount_cents: number;
  source: 'surplus' | 'manual';
  month: string;
  note: string | null;
  created_at: string;
}

export function findAll(userId: number, includesClosed = false): SpecialBudgetWithBalance[] {
  const closedFilter = includesClosed ? '' : 'AND sb.is_closed = 0';
  return db.prepare(`
    SELECT sb.*,
      COALESCE((SELECT SUM(amount_cents) FROM special_budget_contributions WHERE special_budget_id = sb.id), 0) as total_contributions,
      COALESCE((SELECT SUM(amount_cents) FROM expenses WHERE special_budget_id = sb.id), 0) as total_spent,
      COALESCE((SELECT SUM(amount_cents) FROM special_budget_contributions WHERE special_budget_id = sb.id), 0) -
      COALESCE((SELECT SUM(amount_cents) FROM expenses WHERE special_budget_id = sb.id), 0) as balance
    FROM special_budgets sb
    WHERE sb.user_id = ? ${closedFilter}
    ORDER BY sb.created_at DESC
  `).all(userId) as SpecialBudgetWithBalance[];
}

export function findById(userId: number, id: number): SpecialBudgetWithBalance | undefined {
  return db.prepare(`
    SELECT sb.*,
      COALESCE((SELECT SUM(amount_cents) FROM special_budget_contributions WHERE special_budget_id = sb.id), 0) as total_contributions,
      COALESCE((SELECT SUM(amount_cents) FROM expenses WHERE special_budget_id = sb.id), 0) as total_spent,
      COALESCE((SELECT SUM(amount_cents) FROM special_budget_contributions WHERE special_budget_id = sb.id), 0) -
      COALESCE((SELECT SUM(amount_cents) FROM expenses WHERE special_budget_id = sb.id), 0) as balance
    FROM special_budgets sb
    WHERE sb.id = ? AND sb.user_id = ?
  `).get(id, userId) as SpecialBudgetWithBalance | undefined;
}

export function create(userId: number, input: CreateSpecialBudgetInput): SpecialBudgetWithBalance {
  const isOngoing = typeof input.is_ongoing === 'boolean' ? (input.is_ongoing ? 1 : 0) : (input.is_ongoing ?? 0);
  const result = db.prepare(
    'INSERT INTO special_budgets (user_id, name, description, goal_cents, is_ongoing) VALUES (?, ?, ?, ?, ?)'
  ).run(userId, input.name, input.description ?? null, input.goal_cents ?? null, isOngoing);
  return findById(userId, result.lastInsertRowid as number)!;
}

export function update(userId: number, id: number, input: UpdateSpecialBudgetInput): SpecialBudgetWithBalance | undefined {
  const existing = db.prepare('SELECT * FROM special_budgets WHERE id = ? AND user_id = ?').get(id, userId) as SpecialBudget | undefined;
  if (!existing) return undefined;

  const name = input.name ?? existing.name;
  const description = input.description !== undefined ? input.description : existing.description;
  const goalCents = input.goal_cents !== undefined ? input.goal_cents : existing.goal_cents;
  const isOngoing = input.is_ongoing !== undefined
    ? (typeof input.is_ongoing === 'boolean' ? (input.is_ongoing ? 1 : 0) : input.is_ongoing)
    : existing.is_ongoing;

  db.prepare(
    'UPDATE special_budgets SET name = ?, description = ?, goal_cents = ?, is_ongoing = ? WHERE id = ? AND user_id = ?'
  ).run(name, description, goalCents, isOngoing, id, userId);
  return findById(userId, id);
}

export function close(userId: number, id: number): SpecialBudgetWithBalance | undefined {
  db.prepare(
    "UPDATE special_budgets SET is_closed = 1, closed_at = datetime('now') WHERE id = ? AND user_id = ?"
  ).run(id, userId);
  return findById(userId, id);
}

export function remove(userId: number, id: number): boolean {
  const result = db.prepare('DELETE FROM special_budgets WHERE id = ? AND user_id = ?').run(id, userId);
  return result.changes > 0;
}

export function getContributions(budgetId: number): Contribution[] {
  return db.prepare(
    'SELECT * FROM special_budget_contributions WHERE special_budget_id = ? ORDER BY created_at DESC'
  ).all(budgetId) as Contribution[];
}

export function addContribution(userId: number, budgetId: number, input: CreateContributionInput): Contribution {
  const result = db.prepare(
    'INSERT INTO special_budget_contributions (special_budget_id, user_id, amount_cents, source, month, note) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(budgetId, userId, input.amount_cents, input.source, input.month, input.note ?? null);
  return db.prepare('SELECT * FROM special_budget_contributions WHERE id = ?').get(result.lastInsertRowid) as Contribution;
}
