import api from './client';

export interface MonthlyIncome {
  id: number;
  user_id: number;
  month: string;
  amount_cents: number;
  created_at: string;
  updated_at: string;
}

export interface BucketBreakdown {
  income: number;
  needs: number;
  wants: number;
  savings: number;
  percentages: { needs: number; wants: number; savings: number };
}

export const incomeApi = {
  getAll: () => api.get<MonthlyIncome[]>('/income').then((r) => r.data),
  getByMonth: (month: string) => api.get<MonthlyIncome>(`/income/${month}`).then((r) => r.data),
  getBreakdown: (month: string) => api.get<BucketBreakdown>(`/income/${month}/breakdown`).then((r) => r.data),
  upsert: (data: { month: string; amount_cents: number }) => api.post<MonthlyIncome>('/income', data).then((r) => r.data),
};
