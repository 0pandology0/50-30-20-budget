<template>
  <div>
    <div class="d-flex align-center mb-4">
      <h2 class="text-h5">Import Transactions</h2>
    </div>

    <!-- Upload State -->
    <v-card v-if="!transactions.length" class="pa-6">
      <v-card-text class="text-center">
        <v-icon size="64" color="grey-lighten-1" class="mb-4">mdi-file-upload-outline</v-icon>
        <h3 class="text-h6 mb-2">Upload OFX/QFX File</h3>
        <p class="text-body-2 text-grey mb-4">
          Import transactions from your bank or credit card statement.
        </p>
        <v-file-input
          v-model="selectedFile"
          accept=".ofx,.qfx"
          label="Select .ofx or .qfx file"
          prepend-icon="mdi-file-document-outline"
          variant="outlined"
          class="mx-auto"
          style="max-width: 400px"
          :error-messages="fileError"
        />
        <v-row dense class="mx-auto mb-4" style="max-width: 500px">
          <v-col cols="12" sm="6">
            <v-select
              v-model="defaultMethodId"
              :items="methodItems"
              label="Purchase Method"
              density="compact"
              clearable
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="6">
            <v-select
              v-model="defaultCategoryId"
              :items="categoryItems"
              label="Category"
              density="compact"
              clearable
              hide-details
            />
          </v-col>
        </v-row>
        <v-btn
          color="primary"
          :loading="uploading"
          :disabled="!selectedFile"
          @click="uploadFile"
          prepend-icon="mdi-upload"
        >
          Upload & Preview
        </v-btn>
      </v-card-text>
    </v-card>

    <!-- Preview State -->
    <template v-if="transactions.length">
      <!-- Summary Banner -->
      <v-alert type="info" variant="tonal" class="mb-4">
        {{ transactions.length }} transactions found
        <template v-if="duplicateCount > 0">
          &mdash; {{ duplicateCount }} possible duplicate{{ duplicateCount !== 1 ? 's' : '' }}
        </template>
      </v-alert>

      <!-- Defaults -->
      <v-card class="mb-4">
        <v-card-text>
          <v-row dense align="center">
            <v-col cols="12" sm="4">
              <v-select
                v-model="defaultCategoryId"
                :items="categoryItems"
                label="Default Category"
                density="compact"
                clearable
              />
            </v-col>
            <v-col cols="12" sm="4">
              <v-select
                v-model="defaultMethodId"
                :items="methodItems"
                label="Default Purchase Method"
                density="compact"
                clearable
              />
            </v-col>
            <v-col cols="12" sm="4">
              <v-btn
                variant="outlined"
                @click="applyDefaults"
                :disabled="!defaultCategoryId && !defaultMethodId"
                prepend-icon="mdi-check-all"
              >
                Apply to All
              </v-btn>
            </v-col>
          </v-row>
        </v-card-text>
      </v-card>

      <!-- Transaction Table -->
      <v-card>
        <v-table density="compact">
          <thead>
            <tr>
              <th style="width: 40px">
                <v-checkbox-btn
                  :model-value="allSelected"
                  :indeterminate="someSelected && !allSelected"
                  @update:model-value="toggleAll"
                  density="compact"
                />
              </th>
              <th>Date</th>
              <th>Vendor</th>
              <th class="text-right">Amount</th>
              <th style="min-width: 200px">Category</th>
              <th style="min-width: 200px">Purchase Method</th>
              <th>Note</th>
              <th style="width: 40px"></th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(txn, i) in transactions"
              :key="i"
              :class="{ 'bg-warning-subtle': txn.is_likely_duplicate }"
            >
              <td>
                <v-checkbox-btn
                  v-model="txn.selected"
                  density="compact"
                />
              </td>
              <td class="text-no-wrap">{{ txn.date }}</td>
              <td>
                <v-text-field
                  v-model="txn.vendor"
                  variant="plain"
                  density="compact"
                  hide-details
                  single-line
                />
              </td>
              <td class="text-right text-no-wrap font-weight-bold">
                {{ formatCents(txn.amount_cents) }}
              </td>
              <td>
                <v-select
                  v-model="txn.category_id"
                  :items="categoryItems"
                  density="compact"
                  hide-details
                  variant="plain"
                  placeholder="Select..."
                />
              </td>
              <td>
                <v-select
                  v-model="txn.purchase_method_id"
                  :items="methodItems"
                  density="compact"
                  hide-details
                  variant="plain"
                  placeholder="Select..."
                />
              </td>
              <td>
                <v-text-field
                  v-model="txn.note"
                  variant="plain"
                  density="compact"
                  hide-details
                  single-line
                  placeholder="—"
                />
              </td>
              <td>
                <v-tooltip v-if="txn.is_likely_duplicate" text="Possible duplicate">
                  <template #activator="{ props }">
                    <v-icon v-bind="props" color="warning" size="small">mdi-alert-circle</v-icon>
                  </template>
                </v-tooltip>
              </td>
            </tr>
          </tbody>
        </v-table>

        <v-card-actions class="pa-4">
          <v-btn variant="text" @click="reset">Cancel</v-btn>
          <v-spacer />
          <span v-if="selectedCount > 0 && !canImport" class="text-caption text-error mr-2">
            All selected rows need a category and purchase method
          </span>
          <v-btn
            color="primary"
            :loading="importing"
            :disabled="selectedCount === 0 || !canImport"
            @click="commitImport"
            prepend-icon="mdi-check"
          >
            Import {{ selectedCount }} selected
          </v-btn>
        </v-card-actions>
      </v-card>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { importApi, type ParsedTransaction } from '../api/import';
import { useCategoryStore } from '../stores/categories';
import { usePurchaseMethodStore } from '../stores/purchaseMethods';
import { useCurrency } from '../composables/useCurrency';
import { useSnackbar } from '../composables/useSnackbar';

interface TransactionRow extends ParsedTransaction {
  selected: boolean;
  category_id: number | null;
  purchase_method_id: number | null;
}

const router = useRouter();
const { formatCents } = useCurrency();
const { showSnackbar } = useSnackbar();
const categoryStore = useCategoryStore();
const methodStore = usePurchaseMethodStore();

const selectedFile = ref<File | null>(null);
const fileError = ref('');
const uploading = ref(false);
const importing = ref(false);
const transactions = ref<TransactionRow[]>([]);

const defaultCategoryId = ref<number | null>(null);
const defaultMethodId = ref<number | null>(null);

const categoryItems = computed(() =>
  categoryStore.active.map(c => ({ title: `${c.name} (${c.bucket})`, value: c.id }))
);

const methodItems = computed(() =>
  methodStore.active.map(m => ({ title: m.name, value: m.id }))
);

const selectedCount = computed(() => transactions.value.filter(t => t.selected).length);
const duplicateCount = computed(() => transactions.value.filter(t => t.is_likely_duplicate).length);

const allSelected = computed(() =>
  transactions.value.length > 0 && transactions.value.every(t => t.selected)
);
const someSelected = computed(() => transactions.value.some(t => t.selected));

const canImport = computed(() =>
  transactions.value
    .filter(t => t.selected)
    .every(t => t.category_id && t.purchase_method_id)
);

function toggleAll(value: boolean) {
  transactions.value.forEach(t => (t.selected = value));
}

function applyDefaults() {
  transactions.value.forEach(txn => {
    if (defaultCategoryId.value) txn.category_id = defaultCategoryId.value;
    if (defaultMethodId.value) txn.purchase_method_id = defaultMethodId.value;
  });
}

async function uploadFile() {
  if (!selectedFile.value) return;
  fileError.value = '';
  uploading.value = true;
  try {
    const result = await importApi.parse(selectedFile.value);
    transactions.value = result.transactions.map(txn => ({
      ...txn,
      selected: !txn.is_likely_duplicate,
      category_id: defaultCategoryId.value,
      purchase_method_id: defaultMethodId.value,
    }));
  } catch (err: any) {
    const message = err.response?.data?.error || 'Failed to parse file';
    fileError.value = message;
    showSnackbar(message, 'error');
  } finally {
    uploading.value = false;
  }
}

async function commitImport() {
  const selected = transactions.value.filter(t => t.selected);
  if (!selected.length) return;

  importing.value = true;
  try {
    const expenses = selected.map(t => ({
      date: t.date,
      vendor: t.vendor,
      amount_cents: t.amount_cents,
      category_id: t.category_id!,
      purchase_method_id: t.purchase_method_id!,
      note: t.note,
    }));
    const result = await importApi.commit(expenses);
    showSnackbar(`Successfully imported ${result.imported} transaction${result.imported !== 1 ? 's' : ''}`);
    router.push('/expenses');
  } catch (err: any) {
    showSnackbar(err.response?.data?.error || 'Import failed', 'error');
  } finally {
    importing.value = false;
  }
}

function reset() {
  transactions.value = [];
  selectedFile.value = null;
  fileError.value = '';
}

onMounted(async () => {
  await Promise.all([categoryStore.fetch(), methodStore.fetch()]);
});
</script>

<style scoped>
.bg-warning-subtle {
  background-color: rgba(var(--v-theme-warning), 0.08);
}
</style>
