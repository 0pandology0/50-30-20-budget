import api from './client';

export interface PurchaseMethod {
  id: number;
  user_id: number;
  name: string;
  type: 'credit_card' | 'checking' | 'cash' | 'other';
  is_active: number;
  created_at: string;
}

export interface PurchaseMethodSummary {
  id: number;
  name: string;
  type: string;
  total_cents: number;
  transaction_count: number;
}

export interface MonthlyBreakdown {
  month: string;
  total_cents: number;
  transaction_count: number;
}

export const purchaseMethodsApi = {
  getAll: () => api.get<PurchaseMethod[]>('/purchase-methods').then((r) => r.data),
  getById: (id: number) => api.get<PurchaseMethod>(`/purchase-methods/${id}`).then((r) => r.data),
  getSummary: (month?: string) => api.get<PurchaseMethodSummary[]>('/purchase-methods/summary', { params: { month } }).then((r) => r.data),
  getMonthly: (id: number) => api.get<{ method: PurchaseMethod; breakdown: MonthlyBreakdown[] }>(`/purchase-methods/${id}/monthly`).then((r) => r.data),
  create: (data: { name: string; type: string }) => api.post<PurchaseMethod>('/purchase-methods', data).then((r) => r.data),
  update: (id: number, data: Partial<PurchaseMethod>) => api.put<PurchaseMethod>(`/purchase-methods/${id}`, data).then((r) => r.data),
  delete: (id: number) => api.delete(`/purchase-methods/${id}`),
};
