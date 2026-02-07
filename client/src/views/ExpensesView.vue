<template>
  <div>
    <div class="d-flex align-center mb-4">
      <h2 class="text-h5 mr-4">Expenses</h2>
      <MonthPicker v-model="filters.month" />
      <v-spacer />
      <v-btn variant="outlined" prepend-icon="mdi-file-upload" class="mr-2" to="/import">Import</v-btn>
      <v-btn color="primary" prepend-icon="mdi-plus" @click="openForm()">Add Expense</v-btn>
    </div>

    <!-- Filters -->
    <v-card class="mb-4">
      <v-card-text>
        <v-row dense>
          <v-col cols="12" sm="4">
            <v-select
              v-model="filters.category_id"
              :items="categoryItems"
              label="Category"
              clearable
              density="compact"
            />
          </v-col>
          <v-col cols="12" sm="4">
            <v-select
              v-model="filters.purchase_method_id"
              :items="methodItems"
              label="Purchase Method"
              clearable
              density="compact"
            />
          </v-col>
          <v-col cols="12" sm="4">
            <v-text-field
              v-model="filters.vendor"
              label="Search vendor..."
              clearable
              density="compact"
              prepend-inner-icon="mdi-magnify"
            />
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>

    <!-- Expense Table -->
    <v-card>
      <v-table density="compact">
        <thead>
          <tr>
            <th>Date</th>
            <th>Vendor</th>
            <th>Category</th>
            <th>Method</th>
            <th>Special Budget</th>
            <th class="text-right">Amount</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="exp in expenses" :key="exp.id">
            <td>{{ exp.date }}</td>
            <td>{{ exp.vendor }}</td>
            <td>
              <v-chip size="x-small" :color="bucketColor(exp.category_bucket)">
                {{ exp.category_name }}
              </v-chip>
            </td>
            <td>{{ exp.purchase_method_name }}</td>
            <td>
              <v-chip v-if="exp.special_budget_name" size="x-small" color="surplus">
                {{ exp.special_budget_name }}
              </v-chip>
            </td>
            <td class="text-right font-weight-bold">{{ formatCents(exp.amount_cents) }}</td>
            <td>
              <v-btn icon="mdi-pencil" variant="text" size="small" @click="openForm(exp)" />
              <v-btn icon="mdi-delete" variant="text" size="small" color="error" @click="handleDelete(exp)" />
            </td>
          </tr>
          <tr v-if="!expenses.length">
            <td colspan="7" class="text-center text-grey pa-4">No expenses found</td>
          </tr>
        </tbody>
      </v-table>

      <div v-if="totalPages > 1" class="d-flex justify-center pa-4">
        <v-pagination v-model="filters.page" :length="totalPages" :total-visible="5" />
      </div>
    </v-card>

    <!-- Expense Form Dialog -->
    <v-dialog v-model="formDialog" max-width="500" persistent>
      <v-card>
        <v-card-title>{{ editing ? 'Edit' : 'Add' }} Expense</v-card-title>
        <v-card-text>
          <v-text-field v-model="form.date" label="Date" type="date" />
          <v-combobox
            v-model="form.vendor"
            :items="vendorSuggestions"
            label="Vendor"
            :rules="[v => !!v || 'Required']"
            @update:search="searchVendors"
            no-filter
          />
          <CurrencyField v-model="form.amount_cents" label="Amount" />
          <v-select
            v-model="form.category_id"
            :items="categoryItems"
            label="Category"
            :rules="[v => !!v || 'Required']"
          />
          <v-select
            v-model="form.purchase_method_id"
            :items="methodItems"
            label="Purchase Method"
            :rules="[v => !!v || 'Required']"
          />
          <v-select
            v-model="form.special_budget_id"
            :items="specialBudgetItems"
            label="Special Budget (optional)"
            clearable
            hint="If set, this expense draws from the special budget instead of 50/30/20"
            persistent-hint
          />
          <v-text-field v-model="form.note" label="Note (optional)" />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="formDialog = false">Cancel</v-btn>
          <v-btn color="primary" @click="save" :loading="saving">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <ConfirmDialog ref="confirmDialog" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue';
import MonthPicker from '../components/MonthPicker.vue';
import CurrencyField from '../components/CurrencyField.vue';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import { expensesApi, type Expense, type ExpenseFilters } from '../api/expenses';
import { useCategoryStore } from '../stores/categories';
import { usePurchaseMethodStore } from '../stores/purchaseMethods';
import { specialBudgetsApi, type SpecialBudget } from '../api/specialBudgets';
import { useMonth } from '../composables/useMonth';
import { useCurrency } from '../composables/useCurrency';
import { useSnackbar } from '../composables/useSnackbar';

const { currentMonth } = useMonth();
const { formatCents } = useCurrency();
const { showSnackbar } = useSnackbar();
const categoryStore = useCategoryStore();
const methodStore = usePurchaseMethodStore();
const confirmDialog = ref<InstanceType<typeof ConfirmDialog>>();

const expenses = ref<Expense[]>([]);
const totalPages = ref(1);
const loading = ref(false);
const specialBudgets = ref<SpecialBudget[]>([]);
const vendorSuggestions = ref<string[]>([]);

const filters = reactive<ExpenseFilters & { page: number }>({
  month: currentMonth.value,
  page: 1,
  limit: 20,
});

const categoryItems = computed(() =>
  categoryStore.active.map((c) => ({ title: `${c.name} (${c.bucket})`, value: c.id }))
);

const methodItems = computed(() =>
  methodStore.active.map((m) => ({ title: m.name, value: m.id }))
);

const specialBudgetItems = computed(() =>
  specialBudgets.value.filter((b) => !b.is_closed).map((b) => ({ title: b.name, value: b.id }))
);

const bucketColor = (bucket: string) => {
  const map: Record<string, string> = { needs: 'needs', wants: 'wants', savings: 'savings' };
  return map[bucket] || 'grey';
};

const formDialog = ref(false);
const editing = ref<Expense | null>(null);
const saving = ref(false);
const form = ref({
  date: new Date().toISOString().slice(0, 10),
  vendor: '',
  amount_cents: 0,
  category_id: null as number | null,
  purchase_method_id: null as number | null,
  special_budget_id: null as number | null,
  note: '',
});

function openForm(exp?: Expense) {
  if (exp) {
    editing.value = exp;
    form.value = {
      date: exp.date,
      vendor: exp.vendor,
      amount_cents: exp.amount_cents,
      category_id: exp.category_id,
      purchase_method_id: exp.purchase_method_id,
      special_budget_id: exp.special_budget_id,
      note: exp.note || '',
    };
  } else {
    editing.value = null;
    form.value = {
      date: new Date().toISOString().slice(0, 10),
      vendor: '',
      amount_cents: 0,
      category_id: null,
      purchase_method_id: null,
      special_budget_id: null,
      note: '',
    };
  }
  formDialog.value = true;
}

async function save() {
  if (!form.value.vendor || !form.value.category_id || !form.value.purchase_method_id) return;
  saving.value = true;
  try {
    const data = {
      ...form.value,
      category_id: form.value.category_id!,
      purchase_method_id: form.value.purchase_method_id!,
      note: form.value.note || null,
    };
    if (editing.value) {
      await expensesApi.update(editing.value.id, data);
      showSnackbar('Expense updated');
    } else {
      await expensesApi.create(data);
      showSnackbar('Expense added');
    }
    formDialog.value = false;
    await fetchExpenses();
  } catch (err: any) {
    showSnackbar(err.response?.data?.error || 'Error saving expense', 'error');
  } finally {
    saving.value = false;
  }
}

async function handleDelete(exp: Expense) {
  const confirmed = await confirmDialog.value?.open({
    title: 'Delete Expense',
    message: `Delete ${exp.vendor} — ${formatCents(exp.amount_cents)}?`,
    confirmText: 'Delete',
    confirmColor: 'error',
  });
  if (!confirmed) return;
  try {
    await expensesApi.delete(exp.id);
    showSnackbar('Expense deleted');
    await fetchExpenses();
  } catch (err: any) {
    showSnackbar(err.response?.data?.error || 'Error deleting', 'error');
  }
}

let vendorTimer: ReturnType<typeof setTimeout>;
async function searchVendors(search: string) {
  clearTimeout(vendorTimer);
  vendorTimer = setTimeout(async () => {
    if (search && search.length >= 2) {
      vendorSuggestions.value = await expensesApi.getVendors(search);
    }
  }, 300);
}

async function fetchExpenses() {
  loading.value = true;
  try {
    const result = await expensesApi.getAll(filters);
    expenses.value = result.data;
    totalPages.value = result.totalPages;
  } finally {
    loading.value = false;
  }
}

watch([() => filters.month, () => filters.category_id, () => filters.purchase_method_id, () => filters.vendor, () => filters.page], () => {
  fetchExpenses();
});

onMounted(async () => {
  await Promise.all([
    categoryStore.fetch(),
    methodStore.fetch(),
    specialBudgetsApi.getAll().then((b) => (specialBudgets.value = b)),
    fetchExpenses(),
  ]);
});
</script>
