import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { purchaseMethodsApi, type PurchaseMethod } from '../api/purchaseMethods';

export const usePurchaseMethodStore = defineStore('purchaseMethods', () => {
  const methods = ref<PurchaseMethod[]>([]);
  const loading = ref(false);

  const active = computed(() => methods.value.filter((m) => m.is_active));

  const grouped = computed(() => {
    const groups: Record<string, PurchaseMethod[]> = {
      credit_card: [], checking: [], cash: [], other: [],
    };
    for (const m of methods.value) {
      groups[m.type]?.push(m);
    }
    return groups;
  });

  const typeLabels: Record<string, string> = {
    credit_card: 'Credit Cards',
    checking: 'Checking Accounts',
    cash: 'Cash',
    other: 'Other',
  };

  async function fetch() {
    loading.value = true;
    try {
      methods.value = await purchaseMethodsApi.getAll();
    } finally {
      loading.value = false;
    }
  }

  async function create(data: { name: string; type: string }) {
    const method = await purchaseMethodsApi.create(data);
    methods.value.push(method);
    return method;
  }

  async function update(id: number, data: Partial<PurchaseMethod>) {
    const method = await purchaseMethodsApi.update(id, data);
    const idx = methods.value.findIndex((m) => m.id === id);
    if (idx >= 0) methods.value[idx] = method;
    return method;
  }

  async function remove(id: number) {
    await purchaseMethodsApi.delete(id);
    methods.value = methods.value.filter((m) => m.id !== id);
  }

  return { methods, loading, active, grouped, typeLabels, fetch, create, update, remove };
});
