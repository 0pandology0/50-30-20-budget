import api from './client';
import type { BucketBreakdown } from './income';

export interface DashboardData {
  month: string;
  income: BucketBreakdown | null;
  spending: {
    byBucket: Record<string, number>;
    byCategory: { id: number; name: string; bucket: string; spent_cents: number; count: number }[];
    byPurchaseMethod: { id: number; name: string; type: string; spent_cents: number; count: number }[];
    timeline: { date: string; spent_cents: number; count: number }[];
  };
  recentExpenses: any[];
}

export interface TrendData {
  month: string;
  bucket: string;
  spent_cents: number;
}

export const dashboardApi = {
  getMonthly: (month: string) => api.get<DashboardData>(`/dashboard/monthly/${month}`).then((r) => r.data),
  getTrends: (months?: number) => api.get<TrendData[]>('/dashboard/trends', { params: { months } }).then((r) => r.data),
};
