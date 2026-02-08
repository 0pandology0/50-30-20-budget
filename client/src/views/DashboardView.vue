<template>
  <div>
    <div class="d-flex align-center mb-4">
      <h2 class="text-h5 mr-4">Dashboard</h2>
      <MonthPicker v-model="currentMonth" />
    </div>

    <v-alert v-if="!data?.income" type="info" class="mb-4">
      No income set for {{ formatMonth(currentMonth) }}.
      <router-link to="/income">Set your income</router-link> to see your budget breakdown.
    </v-alert>

    <template v-if="data?.income">
      <!-- Bucket Summary Cards -->
      <v-row class="mb-4">
        <v-col v-for="bucket in buckets" :key="bucket.key" cols="12" md="4">
          <v-card>
            <v-card-title class="d-flex align-center">
              <v-icon :color="bucket.color" class="mr-2">{{ bucket.icon }}</v-icon>
              {{ bucket.label }}
              <v-spacer />
              <v-chip size="small" :color="bucket.color">
                {{ data.income.percentages[bucket.key as keyof typeof data.income.percentages] }}%
              </v-chip>
            </v-card-title>
            <v-card-text>
              <div class="d-flex justify-space-between mb-1">
                <span>{{ formatCents(data.spending.byBucket[bucket.key] || 0) }} spent</span>
                <span>of {{ formatCents(data.income[bucket.key as keyof typeof data.income] as number) }}</span>
              </div>
              <v-progress-linear
                :model-value="bucketProgress(bucket.key)"
                :color="bucketProgressColor(bucket.key)"
                height="8"
                rounded
              />
              <div class="text-caption mt-1">
                {{ formatCents(bucketRemaining(bucket.key)) }} remaining
              </div>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>

      <!-- Monthly Burn-Up -->
      <v-card class="mb-4">
        <v-card-title class="d-flex align-center">
          <v-icon class="mr-2">mdi-chart-line</v-icon>
          Monthly Burn-Up
        </v-card-title>
        <v-card-text>
          <Line v-if="burnUpData" :data="burnUpData" :options="burnUpOptions" />
          <div v-else class="text-center text-grey pa-4">No expenses this month</div>
          <div class="d-flex ga-2 mt-3">
            <v-chip
              v-for="bucket in buckets"
              :key="'pace-' + bucket.key"
              size="small"
              :color="paceStatus(bucket.key).color"
              variant="tonal"
              :prepend-icon="paceStatus(bucket.key).icon"
            >
              {{ bucket.label }}: {{ paceStatus(bucket.key).label }}
            </v-chip>
          </div>
        </v-card-text>
      </v-card>

      <!-- Charts -->
      <v-row class="mb-4">
        <v-col cols="12" md="5">
          <v-card>
            <v-card-title>Spending by Bucket</v-card-title>
            <v-card-text>
              <Doughnut v-if="donutData" :data="donutData" :options="donutOptions" />
            </v-card-text>
          </v-card>
        </v-col>
        <v-col cols="12" md="7">
          <v-card>
            <v-card-title>Spending by Category</v-card-title>
            <v-card-text>
              <Bar v-if="categoryBarData" :data="categoryBarData" :options="barOptions" />
              <div v-else class="text-center text-grey pa-4">No expenses this month</div>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>

      <v-row class="mb-4">
        <v-col cols="12" md="7">
          <v-card>
            <v-card-title>Daily Spending Timeline</v-card-title>
            <v-card-text>
              <Line v-if="timelineData" :data="timelineData" :options="lineOptions" />
              <div v-else class="text-center text-grey pa-4">No expenses this month</div>
            </v-card-text>
          </v-card>
        </v-col>
        <v-col cols="12" md="5">
          <v-card>
            <v-card-title>Purchase Methods</v-card-title>
            <v-card-text>
              <v-list density="compact">
                <v-list-item v-for="pm in data.spending.byPurchaseMethod" :key="pm.id">
                  <template #prepend>
                    <v-icon size="small" class="mr-2">
                      {{ pm.type === 'credit_card' ? 'mdi-credit-card' : pm.type === 'cash' ? 'mdi-cash' : 'mdi-bank' }}
                    </v-icon>
                  </template>
                  <v-list-item-title>{{ pm.name }}</v-list-item-title>
                  <template #append>
                    <span class="font-weight-bold">{{ formatCents(pm.spent_cents) }}</span>
                  </template>
                </v-list-item>
              </v-list>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>

      <!-- Recent Expenses -->
      <v-card>
        <v-card-title class="d-flex align-center">
          Recent Expenses
          <v-spacer />
          <v-btn variant="text" to="/expenses" size="small">View All</v-btn>
        </v-card-title>
        <v-table density="compact">
          <thead>
            <tr>
              <th>Date</th>
              <th>Vendor</th>
              <th>Category</th>
              <th>Method</th>
              <th class="text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="exp in data.recentExpenses" :key="exp.id">
              <td>{{ exp.date }}</td>
              <td>{{ exp.vendor }}</td>
              <td>
                <v-chip size="x-small" :color="bucketColor(exp.category_bucket)">
                  {{ exp.category_name }}
                </v-chip>
              </td>
              <td>{{ exp.purchase_method_name }}</td>
              <td class="text-right">{{ formatCents(exp.amount_cents) }}</td>
            </tr>
          </tbody>
        </v-table>
      </v-card>
    </template>

    <v-overlay v-model="loading" contained class="align-center justify-center">
      <v-progress-circular indeterminate size="64" />
    </v-overlay>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { Doughnut, Bar, Line } from 'vue-chartjs';
import {
  Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale,
  LinearScale, BarElement, PointElement, LineElement, Filler,
} from 'chart.js';
import MonthPicker from '../components/MonthPicker.vue';
import { dashboardApi, type DashboardData } from '../api/dashboard';
import { useMonth } from '../composables/useMonth';
import { useCurrency } from '../composables/useCurrency';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, PointElement, LineElement, Filler);

const { currentMonth, formatMonth } = useMonth();
const { formatCents } = useCurrency();

const data = ref<DashboardData | null>(null);
const loading = ref(false);

const buckets = [
  { key: 'needs', label: 'Needs', color: 'needs', icon: 'mdi-home' },
  { key: 'wants', label: 'Wants', color: 'wants', icon: 'mdi-heart' },
  { key: 'savings', label: 'Savings', color: 'savings', icon: 'mdi-piggy-bank' },
];

const bucketColor = (bucket: string) => {
  const map: Record<string, string> = { needs: 'needs', wants: 'wants', savings: 'savings' };
  return map[bucket] || 'grey';
};

const bucketProgress = (key: string) => {
  if (!data.value?.income) return 0;
  const budget = data.value.income[key as keyof typeof data.value.income] as number;
  const spent = data.value.spending.byBucket[key] || 0;
  return budget > 0 ? Math.min(100, (spent / budget) * 100) : 0;
};

const bucketProgressColor = (key: string) => {
  const pct = bucketProgress(key);
  if (pct > 100) return 'error';
  if (pct > 85) return 'warning';
  return bucketColor(key);
};

const daysInMonth = computed(() => {
  const [y, m] = currentMonth.value.split('-').map(Number);
  return new Date(y, m, 0).getDate();
});

const daysElapsed = computed(() => {
  const now = new Date();
  const [y, m] = currentMonth.value.split('-').map(Number);
  const monthStart = new Date(y, m - 1, 1);
  const monthEnd = new Date(y, m, 0);
  if (now < monthStart) return 0;
  if (now > monthEnd) return daysInMonth.value;
  return now.getDate();
});

const timeProgressPct = computed(() =>
  daysInMonth.value > 0 ? Math.round((daysElapsed.value / daysInMonth.value) * 100) : 0
);

const spendProgressPct = (key: string) => {
  if (!data.value?.income) return 0;
  const budget = data.value.income[key as keyof typeof data.value.income] as number;
  const spent = data.value.spending.byBucket[key] || 0;
  return budget > 0 ? Math.round((spent / budget) * 100) : 0;
};

const projectedTotal = (key: string) => {
  if (!data.value?.income || daysElapsed.value === 0) return 0;
  const spent = data.value.spending.byBucket[key] || 0;
  return Math.round((spent / daysElapsed.value) * daysInMonth.value);
};

const paceStatus = (key: string) => {
  const timePct = timeProgressPct.value;
  const spendPct = spendProgressPct(key);
  const diff = spendPct - timePct;
  if (diff <= 0) return { label: 'On track', color: 'success', icon: 'mdi-check-circle' };
  if (diff <= 15) return { label: 'Watch', color: 'warning', icon: 'mdi-alert' };
  return { label: 'Over-pacing', color: 'error', icon: 'mdi-alert-circle' };
};

const bucketRemaining = (key: string) => {
  if (!data.value?.income) return 0;
  const budget = data.value.income[key as keyof typeof data.value.income] as number;
  const spent = data.value.spending.byBucket[key] || 0;
  return budget - spent;
};

const donutData = computed(() => {
  if (!data.value?.spending) return null;
  const s = data.value.spending.byBucket;
  return {
    labels: ['Needs', 'Wants', 'Savings'],
    datasets: [{
      data: [s.needs || 0, s.wants || 0, s.savings || 0],
      backgroundColor: ['#EF5350', '#FFA726', '#66BB6A'],
    }],
  };
});

const donutOptions = { responsive: true, plugins: { legend: { position: 'bottom' as const } } };

const categoryBarData = computed(() => {
  if (!data.value?.spending?.byCategory?.length) return null;
  const cats = data.value.spending.byCategory;
  const colorMap: Record<string, string> = { needs: '#EF5350', wants: '#FFA726', savings: '#66BB6A' };
  return {
    labels: cats.map((c) => c.name),
    datasets: [{
      label: 'Spent',
      data: cats.map((c) => c.spent_cents / 100),
      backgroundColor: cats.map((c) => colorMap[c.bucket] || '#90A4AE'),
    }],
  };
});

const barOptions = {
  responsive: true,
  plugins: { legend: { display: false } },
  scales: { y: { beginAtZero: true, ticks: { callback: (v: any) => '$' + v } } },
};

const timelineData = computed(() => {
  if (!data.value?.spending?.timeline?.length) return null;
  const t = data.value.spending.timeline;
  let cumulative = 0;
  const cumValues = t.map((d) => { cumulative += d.spent_cents / 100; return cumulative; });
  return {
    labels: t.map((d) => d.date.substring(5)),
    datasets: [
      {
        label: 'Daily',
        data: t.map((d) => d.spent_cents / 100),
        borderColor: '#42A5F5',
        backgroundColor: 'rgba(66,165,245,0.1)',
        fill: true,
      },
      {
        label: 'Cumulative',
        data: cumValues,
        borderColor: '#AB47BC',
        borderDash: [5, 5],
        fill: false,
      },
    ],
  };
});

const lineOptions = {
  responsive: true,
  scales: { y: { beginAtZero: true, ticks: { callback: (v: any) => '$' + v } } },
};

// --- Burn-Up Chart ---

const bucketColors: Record<string, string> = { needs: '#EF5350', wants: '#FFA726', savings: '#66BB6A' };

const burnUpData = computed(() => {
  if (!data.value?.spending?.bucketTimeline?.length || !data.value?.income) return null;

  const days = daysInMonth.value;
  const dayLabels = Array.from({ length: days }, (_, i) => String(i + 1).padStart(2, '0'));

  // Build cumulative actuals per bucket
  const cumulative: Record<string, number[]> = { needs: [], wants: [], savings: [] };
  for (const key of ['needs', 'wants', 'savings']) {
    const running = new Array(days).fill(0);
    for (const entry of data.value.spending.bucketTimeline) {
      if (entry.bucket !== key) continue;
      const dayNum = parseInt(entry.date.substring(8), 10);
      if (dayNum >= 1 && dayNum <= days) {
        running[dayNum - 1] += entry.spent_cents / 100;
      }
    }
    // Cumulative sum
    let sum = 0;
    for (let i = 0; i < days; i++) {
      sum += running[i];
      cumulative[key].push(sum);
    }
  }

  const datasets: any[] = [];
  for (const bucket of ['needs', 'wants', 'savings']) {
    const budget = data.value.income[bucket as keyof typeof data.value.income] as number;
    const budgetDollars = budget / 100;
    const color = bucketColors[bucket];
    const label = bucket.charAt(0).toUpperCase() + bucket.slice(1);

    // Actual cumulative - only up to daysElapsed
    datasets.push({
      label: `${label} Actual`,
      data: cumulative[bucket].slice(0, daysElapsed.value),
      borderColor: color,
      backgroundColor: 'transparent',
      pointRadius: 0,
      borderWidth: 2,
    });

    // Ideal pace line
    datasets.push({
      label: `${label} Pace`,
      data: dayLabels.map((_, i) => ((i + 1) / days) * budgetDollars),
      borderColor: color,
      backgroundColor: 'transparent',
      borderDash: [5, 5],
      pointRadius: 0,
      borderWidth: 1,
    });
  }

  return { labels: dayLabels, datasets };
});

const burnUpOptions = {
  responsive: true,
  plugins: {
    legend: { position: 'bottom' as const, labels: { usePointStyle: true } },
    tooltip: {
      callbacks: {
        label: (ctx: any) => `${ctx.dataset.label}: $${ctx.parsed.y.toFixed(2)}`,
      },
    },
  },
  scales: {
    x: { title: { display: true, text: 'Day of Month' } },
    y: { beginAtZero: true, ticks: { callback: (v: any) => '$' + v } },
  },
};

async function fetchData() {
  loading.value = true;
  try {
    data.value = await dashboardApi.getMonthly(currentMonth.value);
  } catch {
    data.value = null;
  } finally {
    loading.value = false;
  }
}

watch(currentMonth, fetchData);
onMounted(fetchData);
</script>
