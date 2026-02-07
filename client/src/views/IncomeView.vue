<template>
  <div>
    <div class="d-flex align-center mb-4">
      <h2 class="text-h5 mr-4">Monthly Income</h2>
      <MonthPicker v-model="currentMonth" />
    </div>

    <v-row>
      <v-col cols="12" md="6">
        <v-card>
          <v-card-title>Set After-Tax Income</v-card-title>
          <v-card-text>
            <CurrencyField v-model="amountCents" label="Monthly After-Tax Income" />
          </v-card-text>
          <v-card-actions>
            <v-spacer />
            <v-btn color="primary" @click="saveIncome" :loading="saving">Save</v-btn>
          </v-card-actions>
        </v-card>
      </v-col>

      <v-col cols="12" md="6">
        <v-card>
          <v-card-title>50/30/20 Breakdown</v-card-title>
          <v-card-text v-if="amountCents > 0">
            <v-list density="compact">
              <v-list-item>
                <template #prepend>
                  <v-icon color="needs" class="mr-2">mdi-home</v-icon>
                </template>
                <v-list-item-title>Needs ({{ percentages.needs }}%)</v-list-item-title>
                <template #append>
                  <span class="font-weight-bold">{{ formatCents(Math.round(amountCents * percentages.needs / 100)) }}</span>
                </template>
              </v-list-item>
              <v-list-item>
                <template #prepend>
                  <v-icon color="wants" class="mr-2">mdi-heart</v-icon>
                </template>
                <v-list-item-title>Wants ({{ percentages.wants }}%)</v-list-item-title>
                <template #append>
                  <span class="font-weight-bold">{{ formatCents(Math.round(amountCents * percentages.wants / 100)) }}</span>
                </template>
              </v-list-item>
              <v-list-item>
                <template #prepend>
                  <v-icon color="savings" class="mr-2">mdi-piggy-bank</v-icon>
                </template>
                <v-list-item-title>Savings ({{ percentages.savings }}%)</v-list-item-title>
                <template #append>
                  <span class="font-weight-bold">{{ formatCents(Math.round(amountCents * percentages.savings / 100)) }}</span>
                </template>
              </v-list-item>
            </v-list>
            <v-divider class="my-2" />
            <div class="d-flex justify-space-between px-4">
              <span class="font-weight-bold">Total</span>
              <span class="font-weight-bold">{{ formatCents(amountCents) }}</span>
            </div>
          </v-card-text>
          <v-card-text v-else>
            <div class="text-center text-grey">Enter your income to see the breakdown</div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Income History -->
    <v-card class="mt-4">
      <v-card-title>Income History</v-card-title>
      <v-table density="compact">
        <thead>
          <tr>
            <th>Month</th>
            <th class="text-right">Amount</th>
            <th class="text-right">Needs (50%)</th>
            <th class="text-right">Wants (30%)</th>
            <th class="text-right">Savings (20%)</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="inc in incomes" :key="inc.month">
            <td>{{ formatMonthLabel(inc.month) }}</td>
            <td class="text-right">{{ formatCents(inc.amount_cents) }}</td>
            <td class="text-right">{{ formatCents(Math.round(inc.amount_cents * 0.5)) }}</td>
            <td class="text-right">{{ formatCents(Math.round(inc.amount_cents * 0.3)) }}</td>
            <td class="text-right">{{ formatCents(Math.round(inc.amount_cents * 0.2)) }}</td>
          </tr>
        </tbody>
      </v-table>
    </v-card>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import MonthPicker from '../components/MonthPicker.vue';
import CurrencyField from '../components/CurrencyField.vue';
import { incomeApi, type MonthlyIncome } from '../api/income';
import { monthsApi } from '../api/months';
import { useMonth } from '../composables/useMonth';
import { useCurrency } from '../composables/useCurrency';
import { useSnackbar } from '../composables/useSnackbar';

const { currentMonth, formatMonth: formatMonthLabel } = useMonth();
const { formatCents } = useCurrency();
const { showSnackbar } = useSnackbar();

const amountCents = ref(0);
const saving = ref(false);
const incomes = ref<MonthlyIncome[]>([]);
const percentages = ref({ needs: 50, wants: 30, savings: 20 });

async function loadMonth() {
  try {
    const income = await incomeApi.getByMonth(currentMonth.value);
    amountCents.value = income.amount_cents;
  } catch {
    amountCents.value = 0;
  }
  try {
    const overrides = await monthsApi.getOverrides(currentMonth.value);
    percentages.value = {
      needs: overrides.needs_pct,
      wants: overrides.wants_pct,
      savings: overrides.savings_pct,
    };
  } catch {
    percentages.value = { needs: 50, wants: 30, savings: 20 };
  }
}

async function loadHistory() {
  incomes.value = await incomeApi.getAll();
}

async function saveIncome() {
  saving.value = true;
  try {
    await incomeApi.upsert({ month: currentMonth.value, amount_cents: amountCents.value });
    showSnackbar('Income saved');
    await loadHistory();
  } catch (err: any) {
    showSnackbar(err.response?.data?.error || 'Error saving income', 'error');
  } finally {
    saving.value = false;
  }
}

watch(currentMonth, loadMonth);
onMounted(() => {
  loadMonth();
  loadHistory();
});
</script>
