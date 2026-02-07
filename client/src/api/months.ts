import api from './client';

export interface SurplusData {
  month: string;
  budget: {
    income: number;
    needs: number;
    wants: number;
    savings: number;
    percentages: { needs: number; wants: number; savings: number };
  };
  spent: Record<string, number>;
  surplus: Record<string, number>;
  totalSurplus: number;
  allocatedTotal: number;
  remainingSurplus: number;
  existingAllocations: any[];
  monthStatus: string;
}

export interface AllocationInput {
  bucket: string;
  amount_cents: number;
  target_type: 'savings' | 'special_budget';
  target_special_budget_id?: number | null;
}

export interface BucketOverride {
  needs_pct: number;
  wants_pct: number;
  savings_pct: number;
}

export const monthsApi = {
  getSurplus: (month: string) => api.get<SurplusData>(`/months/${month}/surplus`).then((r) => r.data),
  allocateSurplus: (data: { month: string; allocations: AllocationInput[] }) =>
    api.post('/months/surplus/allocate', data).then((r) => r.data),
  closeMonth: (month: string) => api.post(`/months/${month}/close`).then((r) => r.data),
  getStatus: (month: string) => api.get(`/months/${month}/status`).then((r) => r.data),
  getOverrides: (month: string) => api.get<BucketOverride>(`/months/${month}/overrides`).then((r) => r.data),
  upsertOverrides: (data: { month: string; needs_pct: number; wants_pct: number; savings_pct: number }) =>
    api.post('/months/overrides', data).then((r) => r.data),
  deleteOverrides: (month: string) => api.delete(`/months/${month}/overrides`).then((r) => r.data),
};
