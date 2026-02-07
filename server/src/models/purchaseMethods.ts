import db from '../db/connection';
import { CreatePurchaseMethodInput, UpdatePurchaseMethodInput } from '../validators/purchaseMethods';

export interface PurchaseMethod {
  id: number;
  user_id: number;
  name: string;
  type: 'credit_card' | 'checking' | 'cash' | 'other';
  is_active: number;
  created_at: string;
}

export function findAll(userId: number): PurchaseMethod[] {
  return db.prepare(
    'SELECT * FROM purchase_methods WHERE user_id = ? ORDER BY type, name'
  ).all(userId) as PurchaseMethod[];
}

export function findById(userId: number, id: number): PurchaseMethod | undefined {
  return db.prepare(
    'SELECT * FROM purchase_methods WHERE id = ? AND user_id = ?'
  ).get(id, userId) as PurchaseMethod | undefined;
}

export function create(userId: number, input: CreatePurchaseMethodInput): PurchaseMethod {
  const result = db.prepare(
    'INSERT INTO purchase_methods (user_id, name, type) VALUES (?, ?, ?)'
  ).run(userId, input.name, input.type);
  return findById(userId, result.lastInsertRowid as number)!;
}

export function update(userId: number, id: number, input: UpdatePurchaseMethodInput): PurchaseMethod | undefined {
  const existing = findById(userId, id);
  if (!existing) return undefined;

  const name = input.name ?? existing.name;
  const type = input.type ?? existing.type;
  const isActive = input.is_active !== undefined
    ? (typeof input.is_active === 'boolean' ? (input.is_active ? 1 : 0) : input.is_active)
    : existing.is_active;

  db.prepare(
    'UPDATE purchase_methods SET name = ?, type = ?, is_active = ? WHERE id = ? AND user_id = ?'
  ).run(name, type, isActive, id, userId);
  return findById(userId, id);
}

export function hasExpenses(id: number): boolean {
  const result = db.prepare(
    'SELECT COUNT(*) as count FROM expenses WHERE purchase_method_id = ?'
  ).get(id) as { count: number };
  return result.count > 0;
}

export function remove(userId: number, id: number): boolean {
  const result = db.prepare(
    'DELETE FROM purchase_methods WHERE id = ? AND user_id = ?'
  ).run(id, userId);
  return result.changes > 0;
}

export function getSummary(userId: number, month?: string) {
  let query = `
    SELECT pm.id, pm.name, pm.type,
      COALESCE(SUM(e.amount_cents), 0) as total_cents,
      COUNT(e.id) as transaction_count
    FROM purchase_methods pm
    LEFT JOIN expenses e ON e.purchase_method_id = pm.id AND e.user_id = pm.user_id
  `;
  const params: any[] = [userId];

  if (month) {
    query += ` AND substr(e.date, 1, 7) = ?`;
    params.push(month);
  }

  query += ` WHERE pm.user_id = ? GROUP BY pm.id ORDER BY total_cents DESC`;
  params.push(userId);

  // Fix: user_id param needs to be at the right position
  if (month) {
    return db.prepare(`
      SELECT pm.id, pm.name, pm.type,
        COALESCE(SUM(e.amount_cents), 0) as total_cents,
        COUNT(e.id) as transaction_count
      FROM purchase_methods pm
      LEFT JOIN expenses e ON e.purchase_method_id = pm.id AND e.user_id = pm.user_id
        AND substr(e.date, 1, 7) = ?
      WHERE pm.user_id = ?
      GROUP BY pm.id ORDER BY total_cents DESC
    `).all(month, userId);
  }

  return db.prepare(`
    SELECT pm.id, pm.name, pm.type,
      COALESCE(SUM(e.amount_cents), 0) as total_cents,
      COUNT(e.id) as transaction_count
    FROM purchase_methods pm
    LEFT JOIN expenses e ON e.purchase_method_id = pm.id AND e.user_id = pm.user_id
    WHERE pm.user_id = ?
    GROUP BY pm.id ORDER BY total_cents DESC
  `).all(userId);
}

export function getMonthlyBreakdown(userId: number, methodId: number) {
  return db.prepare(`
    SELECT substr(e.date, 1, 7) as month,
      SUM(e.amount_cents) as total_cents,
      COUNT(e.id) as transaction_count
    FROM expenses e
    WHERE e.user_id = ? AND e.purchase_method_id = ?
    GROUP BY substr(e.date, 1, 7)
    ORDER BY month DESC
    LIMIT 12
  `).all(userId, methodId);
}
