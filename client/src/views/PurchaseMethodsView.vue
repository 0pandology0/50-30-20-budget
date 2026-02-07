<template>
  <div>
    <div class="d-flex align-center mb-4">
      <h2 class="text-h5">Purchase Methods</h2>
      <v-spacer />
      <v-btn color="primary" prepend-icon="mdi-plus" @click="openForm()">Add Method</v-btn>
    </div>

    <v-row>
      <v-col v-for="type in typeList" :key="type.key" cols="12" md="6">
        <v-card>
          <v-card-title>
            <v-icon :color="type.color" class="mr-2">{{ type.icon }}</v-icon>
            {{ type.label }}
          </v-card-title>
          <v-list density="compact">
            <v-list-item
              v-for="pm in store.grouped[type.key]"
              :key="pm.id"
              :to="`/purchase-methods/${pm.id}`"
            >
              <v-list-item-title :class="{ 'text-grey': !pm.is_active }">
                {{ pm.name }}
                <v-chip v-if="!pm.is_active" size="x-small" class="ml-1">inactive</v-chip>
              </v-list-item-title>
              <template #append>
                <v-btn icon="mdi-pencil" variant="text" size="small" @click.prevent.stop="openForm(pm)" />
                <v-btn icon="mdi-delete" variant="text" size="small" color="error" @click.prevent.stop="handleDelete(pm)" />
              </template>
            </v-list-item>
            <v-list-item v-if="!store.grouped[type.key]?.length">
              <v-list-item-title class="text-grey text-center">None</v-list-item-title>
            </v-list-item>
          </v-list>
        </v-card>
      </v-col>
    </v-row>

    <v-dialog v-model="formDialog" max-width="400" persistent>
      <v-card>
        <v-card-title>{{ editing ? 'Edit' : 'Add' }} Purchase Method</v-card-title>
        <v-card-text>
          <v-text-field v-model="form.name" label="Name" :rules="[v => !!v || 'Required']" />
          <v-select
            v-model="form.type"
            :items="typeList.map(t => ({ title: t.label, value: t.key }))"
            label="Type"
          />
          <v-switch v-if="editing" v-model="form.is_active" label="Active" color="primary" />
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
import { ref, onMounted } from 'vue';
import { usePurchaseMethodStore } from '../stores/purchaseMethods';
import { useSnackbar } from '../composables/useSnackbar';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import type { PurchaseMethod } from '../api/purchaseMethods';

const store = usePurchaseMethodStore();
const { showSnackbar } = useSnackbar();
const confirmDialog = ref<InstanceType<typeof ConfirmDialog>>();

const typeList = [
  { key: 'credit_card', label: 'Credit Cards', color: 'primary', icon: 'mdi-credit-card' },
  { key: 'checking', label: 'Checking', color: 'blue', icon: 'mdi-bank' },
  { key: 'cash', label: 'Cash', color: 'green', icon: 'mdi-cash' },
  { key: 'other', label: 'Other', color: 'grey', icon: 'mdi-dots-horizontal' },
];

const formDialog = ref(false);
const editing = ref<PurchaseMethod | null>(null);
const saving = ref(false);
const form = ref({ name: '', type: 'credit_card', is_active: true });

function openForm(pm?: PurchaseMethod) {
  if (pm) {
    editing.value = pm;
    form.value = { name: pm.name, type: pm.type, is_active: !!pm.is_active };
  } else {
    editing.value = null;
    form.value = { name: '', type: 'credit_card', is_active: true };
  }
  formDialog.value = true;
}

async function save() {
  if (!form.value.name.trim()) return;
  saving.value = true;
  try {
    if (editing.value) {
      await store.update(editing.value.id, {
        name: form.value.name,
        type: form.value.type as any,
        is_active: form.value.is_active ? 1 : 0,
      });
      showSnackbar('Purchase method updated');
    } else {
      await store.create({ name: form.value.name, type: form.value.type });
      showSnackbar('Purchase method created');
    }
    formDialog.value = false;
  } catch (err: any) {
    showSnackbar(err.response?.data?.error || 'Error saving', 'error');
  } finally {
    saving.value = false;
  }
}

async function handleDelete(pm: PurchaseMethod) {
  const confirmed = await confirmDialog.value?.open({
    title: 'Delete Purchase Method',
    message: `Delete "${pm.name}"?`,
    confirmText: 'Delete',
    confirmColor: 'error',
  });
  if (!confirmed) return;
  try {
    await store.remove(pm.id);
    showSnackbar('Deleted');
  } catch (err: any) {
    showSnackbar(err.response?.data?.error || 'Cannot delete', 'error');
  }
}

onMounted(() => store.fetch());
</script>
