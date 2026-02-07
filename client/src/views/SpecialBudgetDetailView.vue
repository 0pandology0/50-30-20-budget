<template>
  <div>
    <v-btn variant="text" prepend-icon="mdi-arrow-left" to="/special-budgets" class="mb-2">
      Back to Special Budgets
    </v-btn>

    <v-skeleton-loader v-if="loading" type="card, card" />

    <template v-if="budget">
      <v-card class="mb-4">
        <v-card-title class="d-flex align-center">
          <v-icon color="surplus" class="mr-2">mdi-piggy-bank</v-icon>
          {{ budget.name }}
          <v-chip v-if="budget.is_closed" size="small" color="grey" class="ml-2">Closed</v-chip>
          <v-chip v-else-if="budget.is_ongoing" size="small" color="info" class="ml-2">Ongoing</v-chip>
        </v-card-title>
        <v-card-text>
          <div v-if="budget.description" class="mb-3">{{ budget.description }}</div>
          <v-row>
            <v-col cols="4" class="text-center">
              <div class="text-h6 text-success">{{ formatCents(budget.total_contributions) }}</div>
              <div class="text-caption">Contributed</div>
            </v-col>
            <v-col cols="4" class="text-center">
              <div class="text-h6 text-error">{{ formatCents(budget.total_spent) }}</div>
              <div class="text-caption">Spent</div>
            </v-col>
            <v-col cols="4" class="text-center">
              <div class="text-h6" :class="budget.balance >= 0 ? 'text-primary' : 'text-error'">
                {{ formatCents(budget.balance) }}
              </div>
              <div class="text-caption">Balance</div>
            </v-col>
          </v-row>
          <v-progress-linear
            v-if="budget.goal_cents"
            :model-value="(budget.total_contributions / budget.goal_cents) * 100"
            color="surplus"
            height="8"
            rounded
            class="mt-3"
          />
          <div v-if="budget.goal_cents" class="text-caption text-center mt-1">
            {{ formatCents(budget.total_contributions) }} of {{ formatCents(budget.goal_cents) }} goal
          </div>
        </v-card-text>
      </v-card>

      <!-- Add Contribution -->
      <v-card v-if="!budget.is_closed" class="mb-4">
        <v-card-title>Add Contribution</v-card-title>
        <v-card-text>
          <v-row dense>
            <v-col cols="12" sm="4">
              <CurrencyField v-model="contribForm.amount_cents" label="Amount" />
            </v-col>
            <v-col cols="12" sm="4">
              <v-select v-model="contribForm.source" :items="['manual', 'surplus']" label="Source" />
            </v-col>
            <v-col cols="12" sm="4">
              <v-text-field v-model="contribForm.month" label="Month" type="month" />
            </v-col>
          </v-row>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="primary" @click="addContribution" :loading="saving">Add Contribution</v-btn>
        </v-card-actions>
      </v-card>

      <!-- Tabs -->
      <v-card>
        <v-tabs v-model="tab">
          <v-tab value="contributions">Contributions</v-tab>
          <v-tab value="expenses">Expenses</v-tab>
        </v-tabs>
        <v-tabs-window v-model="tab">
          <v-tabs-window-item value="contributions">
            <v-table density="compact">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Source</th>
                  <th>Month</th>
                  <th>Note</th>
                  <th class="text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="c in contributions" :key="c.id">
                  <td>{{ c.created_at?.split('T')[0] || c.created_at }}</td>
                  <td><v-chip size="x-small">{{ c.source }}</v-chip></td>
                  <td>{{ c.month }}</td>
                  <td>{{ c.note }}</td>
                  <td class="text-right font-weight-bold text-success">+{{ formatCents(c.amount_cents) }}</td>
                </tr>
                <tr v-if="!contributions.length">
                  <td colspan="5" class="text-center text-grey pa-4">No contributions yet</td>
                </tr>
              </tbody>
            </v-table>
          </v-tabs-window-item>
          <v-tabs-window-item value="expenses">
            <v-table density="compact">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Vendor</th>
                  <th>Category</th>
                  <th class="text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="e in budgetExpenses" :key="e.id">
                  <td>{{ e.date }}</td>
                  <td>{{ e.vendor }}</td>
                  <td>{{ e.category_name }}</td>
                  <td class="text-right font-weight-bold text-error">-{{ formatCents(e.amount_cents) }}</td>
                </tr>
                <tr v-if="!budgetExpenses.length">
                  <td colspan="4" class="text-center text-grey pa-4">No expenses yet</td>
                </tr>
              </tbody>
            </v-table>
          </v-tabs-window-item>
        </v-tabs-window>
      </v-card>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import CurrencyField from '../components/CurrencyField.vue';
import { specialBudgetsApi, type SpecialBudget, type Contribution } from '../api/specialBudgets';
import { expensesApi, type Expense } from '../api/expenses';
import { useCurrency } from '../composables/useCurrency';
import { useMonth } from '../composables/useMonth';
import { useSnackbar } from '../composables/useSnackbar';

const route = useRoute();
const { formatCents } = useCurrency();
const { currentMonth } = useMonth();
const { showSnackbar } = useSnackbar();

const budget = ref<SpecialBudget | null>(null);
const contributions = ref<Contribution[]>([]);
const budgetExpenses = ref<Expense[]>([]);
const loading = ref(false);
const saving = ref(false);
const tab = ref('contributions');
const contribForm = ref({
  amount_cents: 0,
  source: 'manual' as string,
  month: currentMonth.value,
});

const budgetId = Number(route.params.id);

async function fetchData() {
  loading.value = true;
  try {
    const [b, c, e] = await Promise.all([
      specialBudgetsApi.getById(budgetId),
      specialBudgetsApi.getContributions(budgetId),
      expensesApi.getAll({ special_budget_id: budgetId, limit: 100 }),
    ]);
    budget.value = b;
    contributions.value = c;
    budgetExpenses.value = e.data;
  } finally {
    loading.value = false;
  }
}

async function addContribution() {
  if (contribForm.value.amount_cents <= 0) return;
  saving.value = true;
  try {
    await specialBudgetsApi.addContribution(budgetId, contribForm.value);
    showSnackbar('Contribution added');
    contribForm.value.amount_cents = 0;
    await fetchData();
  } catch (err: any) {
    showSnackbar(err.response?.data?.error || 'Error', 'error');
  } finally {
    saving.value = false;
  }
}

onMounted(fetchData);
</script>
