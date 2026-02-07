import { ref, computed } from 'vue';

export function useMonth() {
  const now = new Date();
  const currentMonth = ref(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  );

  const formatMonth = (month: string): string => {
    const [year, m] = month.split('-');
    const date = new Date(parseInt(year), parseInt(m) - 1);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
  };

  const previousMonth = computed(() => {
    const [year, m] = currentMonth.value.split('-').map(Number);
    const date = new Date(year, m - 2);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  });

  const nextMonth = computed(() => {
    const [year, m] = currentMonth.value.split('-').map(Number);
    const date = new Date(year, m);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  });

  return { currentMonth, formatMonth, previousMonth, nextMonth };
}
