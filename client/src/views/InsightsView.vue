<template>
  <div>
    <div class="d-flex align-center mb-4">
      <h2 class="text-h5 mr-4">Insights</h2>
      <v-btn-toggle v-model="selectedMonths" mandatory density="compact" color="primary">
        <v-btn :value="3">3 mo</v-btn>
        <v-btn :value="6">6 mo</v-btn>
        <v-btn :value="12">12 mo</v-btn>
      </v-btn-toggle>
    </div>

    <!-- Spending by Card Over Time -->
    <v-card class="mb-4">
      <v-card-title>Spending by Card Over Time</v-card-title>
      <v-card-text>
        <Bar v-if="stackedBarData" :data="stackedBarData" :options="stackedBarOptions" />
        <div v-else-if="!loading" class="text-center text-grey pa-4">No data for this period</div>
      </v-card-text>
    </v-card>

    <!-- Purchase Method x Bucket Heatmap -->
    <v-card class="mb-4">
      <v-card-title>Purchase Method &times; Bucket</v-card-title>
      <v-card-text>
        <v-table v-if="heatmapRows.length" density="compact">
          <thead>
            <tr>
              <th>Purchase Method</th>
              <th class="text-center">Needs</th>
              <th class="text-center">Wants</th>
              <th class="text-center">Savings</th>
              <th class="text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in heatmapRows" :key="row.id">
              <td>{{ row.name }}</td>
              <td class="text-center" :style="cellStyle(row.needs, maxHeatmapValue, '#EF5350')">
                {{ formatCents(row.needs) }}
              </td>
              <td class="text-center" :style="cellStyle(row.wants, maxHeatmapValue, '#FFA726')">
                {{ formatCents(row.wants) }}
              </td>
              <td class="text-center" :style="cellStyle(row.savings, maxHeatmapValue, '#66BB6A')">
                {{ formatCents(row.savings) }}
              </td>
              <td class="text-right font-weight-bold">{{ formatCents(row.total) }}</td>
            </tr>
          </tbody>
        </v-table>
        <div v-else-if="!loading" class="text-center text-grey pa-4">No data for this period</div>
      </v-card-text>
    </v-card>

    <v-overlay v-model="loading" contained class="align-center justify-center">
      <v-progress-circular indeterminate size="64" />
    </v-overlay>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { Bar } from 'vue-chartjs';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Legend,
} from 'chart.js';
import { dashboardApi, type MethodTrendData, type MethodBucketData } from '../api/dashboard';
import { useCurrency } from '../composables/useCurrency';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const { formatCents } = useCurrency();

const selectedMonths = ref(6);
const loading = ref(false);
const trendData = ref<MethodTrendData[]>([]);
const bucketData = ref<MethodBucketData[]>([]);

// --- Stacked Bar Chart ---

const stackedBarData = computed(() => {
  if (!trendData.value.length) return null;

  const months = [...new Set(trendData.value.map(d => d.month))].sort();
  const methods = [...new Map(
    trendData.value.map(d => [d.purchase_method_id, d.purchase_method_name])
  ).entries()];

  const colors = ['#42A5F5', '#EF5350', '#FFA726', '#66BB6A', '#AB47BC', '#26A69A', '#EC407A', '#78909C'];

  const datasets = methods.map(([id, name], i) => ({
    label: name,
    data: months.map(m => {
      const match = trendData.value.find(d => d.month === m && d.purchase_method_id === id);
      return match ? match.spent_cents / 100 : 0;
    }),
    backgroundColor: colors[i % colors.length],
  }));

  return {
    labels: months.map(m => m.substring(2)), // "24-01" format
    datasets,
  };
});

const stackedBarOptions = {
  responsive: true,
  plugins: {
    legend: { position: 'bottom' as const },
    tooltip: {
      callbacks: {
        label: (ctx: any) => `${ctx.dataset.label}: $${ctx.parsed.y.toFixed(2)}`,
      },
    },
  },
  scales: {
    x: { stacked: true },
    y: {
      stacked: true,
      beginAtZero: true,
      ticks: { callback: (v: any) => '$' + v },
    },
  },
};

// --- Heatmap Table ---

interface HeatmapRow {
  id: number;
  name: string;
  needs: number;
  wants: number;
  savings: number;
  total: number;
}

const heatmapRows = computed<HeatmapRow[]>(() => {
  if (!bucketData.value.length) return [];

  const map = new Map<number, HeatmapRow>();
  for (const d of bucketData.value) {
    if (!map.has(d.purchase_method_id)) {
      map.set(d.purchase_method_id, {
        id: d.purchase_method_id,
        name: d.purchase_method_name,
        needs: 0,
        wants: 0,
        savings: 0,
        total: 0,
      });
    }
    const row = map.get(d.purchase_method_id)!;
    row[d.bucket as 'needs' | 'wants' | 'savings'] = d.spent_cents;
    row.total += d.spent_cents;
  }

  return [...map.values()].sort((a, b) => b.total - a.total);
});

const maxHeatmapValue = computed(() => {
  let max = 0;
  for (const row of heatmapRows.value) {
    max = Math.max(max, row.needs, row.wants, row.savings);
  }
  return max;
});

function cellStyle(value: number, max: number, color: string) {
  if (!value || !max) return {};
  const intensity = value / max;
  return { backgroundColor: `${color}${Math.round(intensity * 40 + 10).toString(16).padStart(2, '0')}` };
}

// --- Data Fetching ---

async function fetchData() {
  loading.value = true;
  try {
    const [trends, buckets] = await Promise.all([
      dashboardApi.getMethodTrends(selectedMonths.value),
      dashboardApi.getMethodBuckets(selectedMonths.value),
    ]);
    trendData.value = trends;
    bucketData.value = buckets;
  } finally {
    loading.value = false;
  }
}

watch(selectedMonths, fetchData);
onMounted(fetchData);
</script>
