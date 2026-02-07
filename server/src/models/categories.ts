import db from '../db/connection';
import { CreateCategoryInput, UpdateCategoryInput } from '../validators/categories';

export interface Category {
  id: number;
  user_id: number;
  name: string;
  bucket: 'needs' | 'wants' | 'savings';
  is_active: number;
  created_at: string;
}

export function findAll(userId: number): Category[] {
  return db.prepare(
    'SELECT * FROM categories WHERE user_id = ? ORDER BY bucket, name'
  ).all(userId) as Category[];
}

export function findById(userId: number, id: number): Category | undefined {
  return db.prepare(
    'SELECT * FROM categories WHERE id = ? AND user_id = ?'
  ).get(id, userId) as Category | undefined;
}

export function create(userId: number, input: CreateCategoryInput): Category {
  const result = db.prepare(
    'INSERT INTO categories (user_id, name, bucket) VALUES (?, ?, ?)'
  ).run(userId, input.name, input.bucket);
  return findById(userId, result.lastInsertRowid as number)!;
}

export function update(userId: number, id: number, input: UpdateCategoryInput): Category | undefined {
  const existing = findById(userId, id);
  if (!existing) return undefined;

  const name = input.name ?? existing.name;
  const bucket = input.bucket ?? existing.bucket;
  const isActive = input.is_active !== undefined
    ? (typeof input.is_active === 'boolean' ? (input.is_active ? 1 : 0) : input.is_active)
    : existing.is_active;

  db.prepare(
    'UPDATE categories SET name = ?, bucket = ?, is_active = ? WHERE id = ? AND user_id = ?'
  ).run(name, bucket, isActive, id, userId);
  return findById(userId, id);
}

export function hasExpenses(id: number): boolean {
  const result = db.prepare(
    'SELECT COUNT(*) as count FROM expenses WHERE category_id = ?'
  ).get(id) as { count: number };
  return result.count > 0;
}

export function remove(userId: number, id: number): boolean {
  const result = db.prepare(
    'DELETE FROM categories WHERE id = ? AND user_id = ?'
  ).run(id, userId);
  return result.changes > 0;
}
