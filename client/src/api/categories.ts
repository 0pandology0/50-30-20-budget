import api from './client';

export interface Category {
  id: number;
  user_id: number;
  name: string;
  bucket: 'needs' | 'wants' | 'savings';
  is_active: number;
  created_at: string;
}

export const categoriesApi = {
  getAll: () => api.get<Category[]>('/categories').then((r) => r.data),
  getById: (id: number) => api.get<Category>(`/categories/${id}`).then((r) => r.data),
  create: (data: { name: string; bucket: string }) => api.post<Category>('/categories', data).then((r) => r.data),
  update: (id: number, data: Partial<Category>) => api.put<Category>(`/categories/${id}`, data).then((r) => r.data),
  delete: (id: number) => api.delete(`/categories/${id}`),
};
