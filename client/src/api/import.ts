import api from './client';

export interface ParsedTransaction {
  date: string;
  vendor: string;
  amount_cents: number;
  note: string | null;
  fitid: string;
  is_likely_duplicate: boolean;
}

export interface ParseResult {
  transactions: ParsedTransaction[];
  total: number;
  duplicates: number;
}

export interface CommitExpense {
  date: string;
  vendor: string;
  amount_cents: number;
  category_id: number;
  purchase_method_id: number;
  special_budget_id?: number | null;
  note?: string | null;
}

export const importApi = {
  parse: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post<ParseResult>('/import/parse', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then(r => r.data);
  },
  commit: (expenses: CommitExpense[]) =>
    api.post<{ imported: number }>('/import/commit', { expenses }).then(r => r.data),
};
