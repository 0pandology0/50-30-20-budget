import api from './client';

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

export const specialBudgetsApi = {
  getAll: (includeClosed = false) =>
    api.get<SpecialBudget[]>('/special-budgets', { params: { include_closed: includeClosed } }).then((r) => r.data),
  getById: (id: number) => api.get<SpecialBudget>(`/special-budgets/${id}`).then((r) => r.data),
  create: (data: { name: string; description?: string; goal_cents?: number; is_ongoing?: boolean }) =>
    api.post<SpecialBudget>('/special-budgets', data).then((r) => r.data),
  update: (id: number, data: Partial<{ name: string; description: string; goal_cents: number; is_ongoing: boolean }>) =>
    api.put<SpecialBudget>(`/special-budgets/${id}`, data).then((r) => r.data),
  close: (id: number) => api.post<SpecialBudget>(`/special-budgets/${id}/close`).then((r) => r.data),
  delete: (id: number) => api.delete(`/special-budgets/${id}`),
  getContributions: (id: number) =>
    api.get<Contribution[]>(`/special-budgets/${id}/contributions`).then((r) => r.data),
  addContribution: (id: number, data: { amount_cents: number; source: string; month: string; note?: string }) =>
    api.post<Contribution>(`/special-budgets/${id}/contributions`, data).then((r) => r.data),
};
