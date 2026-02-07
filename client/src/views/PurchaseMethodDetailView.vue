<template>
  <div>
    <v-btn variant="text" prepend-icon="mdi-arrow-left" to="/purchase-methods" class="mb-2">
      Back to Purchase Methods
    </v-btn>

    <v-skeleton-loader v-if="loading" type="card, card" />

    <template v-if="detail">
      <v-card class="mb-4">
        <v-card-title>
          <v-icon class="mr-2">
            {{ detail.method.type === 'credit_card' ? 'mdi-credit-card' : detail.method.type === 'cash' ? 'mdi-cash' : 'mdi-bank' }}
          </v-icon>
          {{ detail.method.name }}
          <v-chip size="small" class="ml-2">{{ detail.method.type.replace('_', ' ') }}</v-chip>
        </v-card-title>
      </v-card>

      <v-card>
        <v-card-title>Monthly Spending</v-card-title>
        <v-card-text>
          <Bar v-if="chartData" :data="chartData" :options="chartOptions" />
          <div v-else class="text-center text-grey pa-4">No spending data</div>
        </v-card-text>
        <v-table v-if="detail.breakdown.length" density="compact">
          <thead>
            <tr>
              <th>Month</th>
              <th class="text-right">Total</th>
              <th class="text-right">Transactions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in detail.breakdown" :key="row.month">
              <td>{{ row.month }}</td>
              <td class="text-right">{{ formatCents(row.total_cents) }}</td>
              <td class="text-right">{{ row.transaction_count }}</td>
            </tr>
          </tbody>
        </v-table>
      </v-card>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { Bar } from 'vue-chartjs';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip } from 'chart.js';
import { purchaseMethodsApi } from '../api/purchaseMethods';
import { useCurrency } from '../composables/useCurrency';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

const route = useRoute();
const { formatCents } = useCurrency();
const loading = ref(false);
const detail = ref<any>(null);

const chartData = computed(() => {
  if (!detail.value?.breakdown?.length) return null;
  const sorted = [...detail.value.breakdown].reverse();
  return {
    labels: sorted.map((r: any) => r.month),
    datasets: [{
      label: 'Spending',
      data: sorted.map((r: any) => r.total_cents / 100),
      backgroundColor: '#42A5F5',
    }],
  };
});

const chartOptions = {
  responsive: true,
  plugins: { legend: { display: false } },
  scales: { y: { beginAtZero: true, ticks: { callback: (v: any) => '$' + v } } },
};

onMounted(async () => {
  loading.value = true;
  try {
    detail.value = await purchaseMethodsApi.getMonthly(Number(route.params.id));
  } finally {
    loading.value = false;
  }
});
</script>
