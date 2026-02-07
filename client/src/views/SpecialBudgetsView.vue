<template>
  <div>
    <div class="d-flex align-center mb-4">
      <h2 class="text-h5">Special Budgets</h2>
      <v-spacer />
      <v-switch v-model="showClosed" label="Show closed" density="compact" hide-details class="mr-4" />
      <v-btn color="primary" prepend-icon="mdi-plus" @click="openForm()">New Budget</v-btn>
    </div>

    <v-row>
      <v-col v-for="budget in budgets" :key="budget.id" cols="12" sm="6" md="4">
        <v-card :to="`/special-budgets/${budget.id}`" :class="{ 'opacity-60': budget.is_closed }">
          <v-card-title class="d-flex align-center">
            <v-icon class="mr-2" :color="budget.is_closed ? 'grey' : 'surplus'">
              {{ budget.is_ongoing ? 'mdi-infinity' : 'mdi-flag-checkered' }}
            </v-icon>
            {{ budget.name }}
            <v-spacer />
            <v-chip v-if="budget.is_closed" size="x-small" color="grey">Closed</v-chip>
            <v-chip v-else-if="budget.is_ongoing" size="x-small" color="info">Ongoing</v-chip>
          </v-card-title>
          <v-card-text>
            <div v-if="budget.description" class="text-caption mb-2">{{ budget.description }}</div>
            <div class="d-flex justify-space-between mb-1">
              <span>Balance: {{ formatCents(budget.balance) }}</span>
              <span v-if="budget.goal_cents">Goal: {{ formatCents(budget.goal_cents) }}</span>
            </div>
            <v-progress-linear
              v-if="budget.goal_cents"
              :model-value="(budget.total_contributions / budget.goal_cents) * 100"
              :color="budget.is_closed ? 'grey' : 'surplus'"
              height="6"
              rounded
            />
            <div class="d-flex justify-space-between text-caption mt-2">
              <span>Contributed: {{ formatCents(budget.total_contributions) }}</span>
              <span>Spent: {{ formatCents(budget.total_spent) }}</span>
            </div>
          </v-card-text>
          <v-card-actions>
            <v-btn variant="text" size="small" @click.prevent.stop="openForm(budget)">Edit</v-btn>
            <v-spacer />
            <v-btn
              v-if="!budget.is_closed"
              variant="text"
              size="small"
              color="warning"
              @click.prevent.stop="handleClose(budget)"
            >Close</v-btn>
            <v-btn
              variant="text"
              size="small"
              color="error"
              @click.prevent.stop="handleDelete(budget)"
            >Delete</v-btn>
          </v-card-actions>
        </v-card>
      </v-col>
      <v-col v-if="!budgets.length" cols="12">
        <v-card>
          <v-card-text class="text-center text-grey pa-8">
            No special budgets yet. Create one to start saving for specific goals.
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Form Dialog -->
    <v-dialog v-model="formDialog" max-width="450" persistent>
      <v-card>
        <v-card-title>{{ editing ? 'Edit' : 'Create' }} Special Budget</v-card-title>
        <v-card-text>
          <v-text-field v-model="form.name" label="Name" :rules="[v => !!v || 'Required']" />
          <v-textarea v-model="form.description" label="Description" rows="2" />
          <CurrencyField v-model="form.goal_cents" label="Goal Amount (optional, 0 = no goal)" />
          <v-switch v-model="form.is_ongoing" label="Ongoing (no end goal)" color="primary" />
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
import { ref, watch, onMounted } from 'vue';
import CurrencyField from '../components/CurrencyField.vue';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import { specialBudgetsApi, type SpecialBudget } from '../api/specialBudgets';
import { useCurrency } from '../composables/useCurrency';
import { useSnackbar } from '../composables/useSnackbar';

const { formatCents } = useCurrency();
const { showSnackbar } = useSnackbar();
const confirmDialog = ref<InstanceType<typeof ConfirmDialog>>();

const budgets = ref<SpecialBudget[]>([]);
const showClosed = ref(false);
const loading = ref(false);

const formDialog = ref(false);
const editing = ref<SpecialBudget | null>(null);
const saving = ref(false);
const form = ref({
  name: '',
  description: '',
  goal_cents: 0,
  is_ongoing: false,
});

async function fetchBudgets() {
  loading.value = true;
  try {
    budgets.value = await specialBudgetsApi.getAll(showClosed.value);
  } finally {
    loading.value = false;
  }
}

function openForm(budget?: SpecialBudget) {
  if (budget) {
    editing.value = budget;
    form.value = {
      name: budget.name,
      description: budget.description || '',
      goal_cents: budget.goal_cents || 0,
      is_ongoing: !!budget.is_ongoing,
    };
  } else {
    editing.value = null;
    form.value = { name: '', description: '', goal_cents: 0, is_ongoing: false };
  }
  formDialog.value = true;
}

async function save() {
  if (!form.value.name.trim()) return;
  saving.value = true;
  try {
    const data = {
      name: form.value.name,
      description: form.value.description || null,
      goal_cents: form.value.goal_cents > 0 ? form.value.goal_cents : null,
      is_ongoing: form.value.is_ongoing,
    };
    if (editing.value) {
      await specialBudgetsApi.update(editing.value.id, data as any);
      showSnackbar('Budget updated');
    } else {
      await specialBudgetsApi.create(data as any);
      showSnackbar('Budget created');
    }
    formDialog.value = false;
    await fetchBudgets();
  } catch (err: any) {
    showSnackbar(err.response?.data?.error || 'Error saving', 'error');
  } finally {
    saving.value = false;
  }
}

async function handleClose(budget: SpecialBudget) {
  const confirmed = await confirmDialog.value?.open({
    title: 'Close Budget',
    message: `Close "${budget.name}"? Remaining balance: ${formatCents(budget.balance)}`,
    confirmText: 'Close',
    confirmColor: 'warning',
  });
  if (!confirmed) return;
  try {
    await specialBudgetsApi.close(budget.id);
    showSnackbar('Budget closed');
    await fetchBudgets();
  } catch (err: any) {
    showSnackbar(err.response?.data?.error || 'Error closing', 'error');
  }
}

async function handleDelete(budget: SpecialBudget) {
  const confirmed = await confirmDialog.value?.open({
    title: 'Delete Budget',
    message: `Delete "${budget.name}"? This cannot be undone.`,
    confirmText: 'Delete',
    confirmColor: 'error',
  });
  if (!confirmed) return;
  try {
    await specialBudgetsApi.delete(budget.id);
    showSnackbar('Budget deleted');
    await fetchBudgets();
  } catch (err: any) {
    showSnackbar(err.response?.data?.error || 'Error deleting', 'error');
  }
}

watch(showClosed, fetchBudgets);
onMounted(fetchBudgets);
</script>
