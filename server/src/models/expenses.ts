import db from '../db/connection';
import { CreateExpenseInput, UpdateExpenseInput, ExpenseFilter } from '../validators/expenses';

export interface Expense {
  id: number;
  user_id: number;
  date: string;
  vendor: string;
  amount_cents: number;
  category_id: number;
  purchase_method_id: number;
  special_budget_id: number | null;
  note: string | null;
  created_at: string;
}

export interface ExpenseWithDetails extends Expense {
  category_name: string;
  category_bucket: string;
  purchase_method_name: string;
  purchase_method_type: string;
  special_budget_name: string | null;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function findAll(userId: number, filters: ExpenseFilter): PaginatedResult<ExpenseWithDetails> {
  const conditions: string[] = ['e.user_id = ?'];
  const params: any[] = [userId];

  if (filters.month) {
    conditions.push("substr(e.date, 1, 7) = ?");
    params.push(filters.month);
  }
  if (filters.category_id) {
    conditions.push('e.category_id = ?');
    params.push(filters.category_id);
  }
  if (filters.purchase_method_id) {
    conditions.push('e.purchase_method_id = ?');
    params.push(filters.purchase_method_id);
  }
  if (filters.special_budget_id) {
    conditions.push('e.special_budget_id = ?');
    params.push(filters.special_budget_id);
  }
  if (filters.vendor) {
    conditions.push('e.vendor LIKE ?');
    params.push(`%${filters.vendor}%`);
  }

  const whereClause = conditions.join(' AND ');

  const countResult = db.prepare(
    `SELECT COUNT(*) as count FROM expenses e WHERE ${whereClause}`
  ).get(...params) as { count: number };

  const offset = (filters.page - 1) * filters.limit;

  const data = db.prepare(`
    SELECT e.*,
      c.name as category_name, c.bucket as category_bucket,
      pm.name as purchase_method_name, pm.type as purchase_method_type,
      sb.name as special_budget_name
    FROM expenses e
    JOIN categories c ON c.id = e.category_id
    JOIN purchase_methods pm ON pm.id = e.purchase_method_id
    LEFT JOIN special_budgets sb ON sb.id = e.special_budget_id
    WHERE ${whereClause}
    ORDER BY e.date DESC, e.id DESC
    LIMIT ? OFFSET ?
  `).all(...params, filters.limit, offset) as ExpenseWithDetails[];

  return {
    data,
    total: countResult.count,
    page: filters.page,
    limit: filters.limit,
    totalPages: Math.ceil(countResult.count / filters.limit),
  };
}

export function findById(userId: number, id: number): ExpenseWithDetails | undefined {
  return db.prepare(`
    SELECT e.*,
      c.name as category_name, c.bucket as category_bucket,
      pm.name as purchase_method_name, pm.type as purchase_method_type,
      sb.name as special_budget_name
    FROM expenses e
    JOIN categories c ON c.id = e.category_id
    JOIN purchase_methods pm ON pm.id = e.purchase_method_id
    LEFT JOIN special_budgets sb ON sb.id = e.special_budget_id
    WHERE e.id = ? AND e.user_id = ?
  `).get(id, userId) as ExpenseWithDetails | undefined;
}

export function create(userId: number, input: CreateExpenseInput): ExpenseWithDetails {
  const result = db.prepare(`
    INSERT INTO expenses (user_id, date, vendor, amount_cents, category_id, purchase_method_id, special_budget_id, note)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(userId, input.date, input.vendor, input.amount_cents, input.category_id, input.purchase_method_id, input.special_budget_id ?? null, input.note ?? null);
  return findById(userId, result.lastInsertRowid as number)!;
}

export function update(userId: number, id: number, input: UpdateExpenseInput): ExpenseWithDetails | undefined {
  const existing = db.prepare('SELECT * FROM expenses WHERE id = ? AND user_id = ?').get(id, userId) as Expense | undefined;
  if (!existing) return undefined;

  const date = input.date ?? existing.date;
  const vendor = input.vendor ?? existing.vendor;
  const amountCents = input.amount_cents ?? existing.amount_cents;
  const categoryId = input.category_id ?? existing.category_id;
  const purchaseMethodId = input.purchase_method_id ?? existing.purchase_method_id;
  const specialBudgetId = input.special_budget_id !== undefined ? input.special_budget_id : existing.special_budget_id;
  const note = input.note !== undefined ? input.note : existing.note;

  db.prepare(`
    UPDATE expenses SET date = ?, vendor = ?, amount_cents = ?, category_id = ?,
      purchase_method_id = ?, special_budget_id = ?, note = ?
    WHERE id = ? AND user_id = ?
  `).run(date, vendor, amountCents, categoryId, purchaseMethodId, specialBudgetId, note, id, userId);
  return findById(userId, id);
}

export function remove(userId: number, id: number): boolean {
  const result = db.prepare('DELETE FROM expenses WHERE id = ? AND user_id = ?').run(id, userId);
  return result.changes > 0;
}

export function getVendors(userId: number, search?: string): string[] {
  let query = 'SELECT DISTINCT vendor FROM expenses WHERE user_id = ?';
  const params: any[] = [userId];
  if (search) {
    query += ' AND vendor LIKE ?';
    params.push(`%${search}%`);
  }
  query += ' ORDER BY vendor LIMIT 20';
  return (db.prepare(query).all(...params) as { vendor: string }[]).map(r => r.vendor);
}
