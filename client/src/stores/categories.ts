import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { categoriesApi, type Category } from '../api/categories';

export const useCategoryStore = defineStore('categories', () => {
  const categories = ref<Category[]>([]);
  const loading = ref(false);

  const grouped = computed(() => {
    const groups: Record<string, Category[]> = { needs: [], wants: [], savings: [] };
    for (const cat of categories.value) {
      groups[cat.bucket]?.push(cat);
    }
    return groups;
  });

  const active = computed(() => categories.value.filter((c) => c.is_active));

  const activeGrouped = computed(() => {
    const groups: Record<string, Category[]> = { needs: [], wants: [], savings: [] };
    for (const cat of active.value) {
      groups[cat.bucket]?.push(cat);
    }
    return groups;
  });

  async function fetch() {
    loading.value = true;
    try {
      categories.value = await categoriesApi.getAll();
    } finally {
      loading.value = false;
    }
  }

  async function create(data: { name: string; bucket: string }) {
    const cat = await categoriesApi.create(data);
    categories.value.push(cat);
    return cat;
  }

  async function update(id: number, data: Partial<Category>) {
    const cat = await categoriesApi.update(id, data);
    const idx = categories.value.findIndex((c) => c.id === id);
    if (idx >= 0) categories.value[idx] = cat;
    return cat;
  }

  async function remove(id: number) {
    await categoriesApi.delete(id);
    categories.value = categories.value.filter((c) => c.id !== id);
  }

  return { categories, loading, grouped, active, activeGrouped, fetch, create, update, remove };
});
