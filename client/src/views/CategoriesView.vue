<template>
  <div>
    <div class="d-flex align-center mb-4">
      <h2 class="text-h5">Categories</h2>
      <v-spacer />
      <v-btn color="primary" prepend-icon="mdi-plus" @click="openForm()">Add Category</v-btn>
    </div>

    <v-row>
      <v-col v-for="bucket in bucketList" :key="bucket.key" cols="12" md="4">
        <v-card>
          <v-card-title>
            <v-icon :color="bucket.color" class="mr-2">{{ bucket.icon }}</v-icon>
            {{ bucket.label }}
            <v-chip size="x-small" class="ml-2">{{ store.grouped[bucket.key]?.length || 0 }}</v-chip>
          </v-card-title>
          <v-list density="compact">
            <v-list-item v-for="cat in store.grouped[bucket.key]" :key="cat.id">
              <template #prepend>
                <v-icon :color="cat.is_active ? bucket.color : 'grey'" size="small">mdi-tag</v-icon>
              </template>
              <v-list-item-title :class="{ 'text-grey': !cat.is_active }">
                {{ cat.name }}
                <v-chip v-if="!cat.is_active" size="x-small" class="ml-1">inactive</v-chip>
              </v-list-item-title>
              <template #append>
                <v-btn icon="mdi-pencil" variant="text" size="small" @click="openForm(cat)" />
                <v-btn icon="mdi-delete" variant="text" size="small" color="error" @click="handleDelete(cat)" />
              </template>
            </v-list-item>
            <v-list-item v-if="!store.grouped[bucket.key]?.length">
              <v-list-item-title class="text-grey text-center">No categories</v-list-item-title>
            </v-list-item>
          </v-list>
        </v-card>
      </v-col>
    </v-row>

    <!-- Form Dialog -->
    <v-dialog v-model="formDialog" max-width="400" persistent>
      <v-card>
        <v-card-title>{{ editing ? 'Edit' : 'Add' }} Category</v-card-title>
        <v-card-text>
          <v-text-field v-model="form.name" label="Name" :rules="[v => !!v || 'Required']" />
          <v-select
            v-model="form.bucket"
            :items="bucketList.map(b => ({ title: b.label, value: b.key }))"
            label="Bucket"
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
import { useCategoryStore } from '../stores/categories';
import { useSnackbar } from '../composables/useSnackbar';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import type { Category } from '../api/categories';

const store = useCategoryStore();
const { showSnackbar } = useSnackbar();
const confirmDialog = ref<InstanceType<typeof ConfirmDialog>>();

const bucketList = [
  { key: 'needs', label: 'Needs (50%)', color: 'needs', icon: 'mdi-home' },
  { key: 'wants', label: 'Wants (30%)', color: 'wants', icon: 'mdi-heart' },
  { key: 'savings', label: 'Savings (20%)', color: 'savings', icon: 'mdi-piggy-bank' },
];

const formDialog = ref(false);
const editing = ref<Category | null>(null);
const saving = ref(false);
const form = ref({ name: '', bucket: 'needs', is_active: true });

function openForm(cat?: Category) {
  if (cat) {
    editing.value = cat;
    form.value = { name: cat.name, bucket: cat.bucket, is_active: !!cat.is_active };
  } else {
    editing.value = null;
    form.value = { name: '', bucket: 'needs', is_active: true };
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
        bucket: form.value.bucket as any,
        is_active: form.value.is_active ? 1 : 0,
      });
      showSnackbar('Category updated');
    } else {
      await store.create({ name: form.value.name, bucket: form.value.bucket });
      showSnackbar('Category created');
    }
    formDialog.value = false;
  } catch (err: any) {
    showSnackbar(err.response?.data?.error || 'Error saving category', 'error');
  } finally {
    saving.value = false;
  }
}

async function handleDelete(cat: Category) {
  const confirmed = await confirmDialog.value?.open({
    title: 'Delete Category',
    message: `Delete "${cat.name}"? If it has expenses, it will fail — deactivate it instead.`,
    confirmText: 'Delete',
    confirmColor: 'error',
  });
  if (!confirmed) return;
  try {
    await store.remove(cat.id);
    showSnackbar('Category deleted');
  } catch (err: any) {
    showSnackbar(err.response?.data?.error || 'Cannot delete category', 'error');
  }
}

onMounted(() => store.fetch());
</script>
