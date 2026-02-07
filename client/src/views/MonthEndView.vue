<template>
  <div>
    <div class="d-flex align-center mb-4">
      <h2 class="text-h5 mr-4">Month-End Surplus</h2>
      <MonthPicker v-model="currentMonth" />
    </div>

    <v-alert v-if="surplus?.monthStatus === 'closed'" type="success" class="mb-4">
      This month has been closed.
    </v-alert>

    <v-alert v-if="!surplus" type="info" class="mb-4">
      No income set for this month. <router-link to="/income">Set your income</router-link> first.
    </v-alert>

    <template v-if="surplus">
      <!-- Surplus Overview -->
      <v-row class="mb-4">
        <v-col v-for="bucket in bucketList" :key="bucket.key" cols="12" md="4">
          <v-card>
            <v-card-title class="d-flex align-center">
              <v-icon :color="bucket.color" class="mr-2">{{ bucket.icon }}</v-icon>
              {{ bucket.label }}
            </v-card-title>
            <v-card-text>
              <div class="d-flex justify-space-between">
                <span>Budget:</span>
                <span>{{ formatCents(surplus.budget[bucket.key as keyof typeof surplus.budget] as number) }}</span>
              </div>
              <div class="d-flex justify-space-between">
                <span>Spent:</span>
                <span>{{ formatCents(surplus.spent[bucket.key] || 0) }}</span>
              </div>
              <v-divider class="my-1" />
              <div class="d-flex justify-space-between font-weight-bold">
                <span>Surplus:</span>
                <span :class="(surplus.surplus[bucket.key] || 0) >= 0 ? 'text-success' : 'text-error'">
                  {{ formatCents(surplus.surplus[bucket.key] || 0) }}
                </span>
              </div>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>

      <!-- Total Surplus -->
      <v-card class="mb-4">
        <v-card-text class="d-flex align-center justify-space-between">
          <div>
            <div class="text-h6">Total Surplus: {{ formatCents(surplus.totalSurplus) }}</div>
            <div class="text-caption">
              Allocated: {{ formatCents(surplus.allocatedTotal) }} |
              Remaining: {{ formatCents(surplus.remainingSurplus) }}
            </div>
          </div>
          <div v-if="surplus.monthStatus !== 'closed'">
            <v-btn color="success" class="mr-2" @click="closeMonthDialog = true"
              :disabled="surplus.remainingSurplus > 0">
              Close Month
            </v-btn>
          </div>
        </v-card-text>
      </v-card>

      <!-- Allocation Form -->
      <v-card v-if="surplus.monthStatus !== 'closed' && surplus.totalSurplus > 0" class="mb-4">
        <v-card-title>Allocate Surplus</v-card-title>
        <v-card-text>
          <div v-for="(alloc, idx) in allocationForm" :key="idx" class="d-flex align-center ga-2 mb-2">
            <v-select
              v-model="alloc.bucket"
              :items="bucketList.map(b => ({ title: b.label, value: b.key }))"
              label="From Bucket"
              density="compact"
              style="max-width: 200px"
            />
            <CurrencyField v-model="alloc.amount_cents" label="Amount" />
            <v-select
              v-model="alloc.target_type"
              :items="[{ title: 'General Savings', value: 'savings' }, { title: 'Special Budget', value: 'special_budget' }]"
              label="Target"
              density="compact"
              style="max-width: 200px"
            />
            <v-select
              v-if="alloc.target_type === 'special_budget'"
              v-model="alloc.target_special_budget_id"
              :items="specialBudgetItems"
              label="Budget"
              density="compact"
              style="max-width: 200px"
            />
            <v-btn icon="mdi-delete" variant="text" size="small" @click="allocationForm.splice(idx, 1)" />
          </div>
          <v-btn variant="outlined" size="small" prepend-icon="mdi-plus" @click="addAllocation" class="mt-2">
            Add Allocation
          </v-btn>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="primary" @click="submitAllocations" :loading="allocating">
            Submit Allocations
          </v-btn>
        </v-card-actions>
      </v-card>

      <!-- Existing Allocations -->
      <v-card v-if="surplus.existingAllocations?.length">
        <v-card-title>Previous Allocations</v-card-title>
        <v-table density="compact">
          <thead>
            <tr>
              <th>Bucket</th>
              <th>Target</th>
              <th class="text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="a in surplus.existingAllocations" :key="a.id">
              <td>{{ a.bucket }}</td>
              <td>{{ a.target_type === 'special_budget' ? 'Special Budget' : 'Savings' }}</td>
              <td class="text-right">{{ formatCents(a.amount_cents) }}</td>
            </tr>
          </tbody>
        </v-table>
      </v-card>
    </template>

    <!-- Close Month Confirm -->
    <v-dialog v-model="closeMonthDialog" max-width="400">
      <v-card>
        <v-card-title>Close Month</v-card-title>
        <v-card-text>
          Are you sure you want to close {{ formatMonthLabel(currentMonth) }}?
          This marks the month as finalized.
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="closeMonthDialog = false">Cancel</v-btn>
          <v-btn color="success" @click="handleCloseMonth">Close Month</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import MonthPicker from '../components/MonthPicker.vue';
import CurrencyField from '../components/CurrencyField.vue';
import { monthsApi, type SurplusData, type AllocationInput } from '../api/months';
import { specialBudgetsApi, type SpecialBudget } from '../api/specialBudgets';
import { useMonth } from '../composables/useMonth';
import { useCurrency } from '../composables/useCurrency';
import { useSnackbar } from '../composables/useSnackbar';

const { currentMonth, formatMonth: formatMonthLabel } = useMonth();
const { formatCents } = useCurrency();
const { showSnackbar } = useSnackbar();

const surplus = ref<SurplusData | null>(null);
const specialBudgets = ref<SpecialBudget[]>([]);
const closeMonthDialog = ref(false);
const allocating = ref(false);

const bucketList = [
  { key: 'needs', label: 'Needs', color: 'needs', icon: 'mdi-home' },
  { key: 'wants', label: 'Wants', color: 'wants', icon: 'mdi-heart' },
  { key: 'savings', label: 'Savings', color: 'savings', icon: 'mdi-piggy-bank' },
];

const specialBudgetItems = computed(() =>
  specialBudgets.value.filter((b) => !b.is_closed).map((b) => ({ title: b.name, value: b.id }))
);

const allocationForm = ref<(AllocationInput & { target_special_budget_id?: number | null })[]>([]);

function addAllocation() {
  allocationForm.value.push({
    bucket: 'needs',
    amount_cents: 0,
    target_type: 'savings',
    target_special_budget_id: null,
  });
}

async function fetchSurplus() {
  try {
    surplus.value = await monthsApi.getSurplus(currentMonth.value);
  } catch {
    surplus.value = null;
  }
}

async function submitAllocations() {
  const valid = allocationForm.value.filter((a) => a.amount_cents > 0);
  if (!valid.length) return;
  allocating.value = true;
  try {
    await monthsApi.allocateSurplus({ month: currentMonth.value, allocations: valid });
    showSnackbar('Surplus allocated');
    allocationForm.value = [];
    await fetchSurplus();
  } catch (err: any) {
    showSnackbar(err.response?.data?.error || 'Allocation failed', 'error');
  } finally {
    allocating.value = false;
  }
}

async function handleCloseMonth() {
  try {
    await monthsApi.closeMonth(currentMonth.value);
    showSnackbar('Month closed');
    closeMonthDialog.value = false;
    await fetchSurplus();
  } catch (err: any) {
    showSnackbar(err.response?.data?.error || 'Error closing month', 'error');
  }
}

watch(currentMonth, fetchSurplus);
onMounted(async () => {
  await Promise.all([
    fetchSurplus(),
    specialBudgetsApi.getAll().then((b) => (specialBudgets.value = b)),
  ]);
});
</script>
