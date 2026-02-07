import api from './client';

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
  category_name: string;
  category_bucket: string;
  purchase_method_name: string;
  purchase_method_type: string;
  special_budget_name: string | null;
}

export interface PaginatedExpenses {
  data: Expense[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ExpenseFilters {
  month?: string;
  category_id?: number;
  purchase_method_id?: number;
  special_budget_id?: number;
  vendor?: string;
  page?: number;
  limit?: number;
}

export interface CreateExpenseInput {
  date: string;
  vendor: string;
  amount_cents: number;
  category_id: number;
  purchase_method_id: number;
  special_budget_id?: number | null;
  note?: string | null;
}

export const expensesApi = {
  getAll: (filters: ExpenseFilters = {}) => api.get<PaginatedExpenses>('/expenses', { params: filters }).then((r) => r.data),
  getById: (id: number) => api.get<Expense>(`/expenses/${id}`).then((r) => r.data),
  getVendors: (search?: string) => api.get<string[]>('/expenses/vendors', { params: { search } }).then((r) => r.data),
  create: (data: CreateExpenseInput) => api.post<Expense>('/expenses', data).then((r) => r.data),
  update: (id: number, data: Partial<CreateExpenseInput>) => api.put<Expense>(`/expenses/${id}`, data).then((r) => r.data),
  delete: (id: number) => api.delete(`/expenses/${id}`),
};
