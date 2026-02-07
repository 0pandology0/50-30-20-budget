<template>
  <div class="d-flex align-center ga-2">
    <v-btn icon="mdi-chevron-left" variant="text" size="small" @click="prev" />
    <v-btn variant="tonal" min-width="180" @click="showMenu = !showMenu">
      {{ formatMonth(modelValue) }}
    </v-btn>
    <v-btn icon="mdi-chevron-right" variant="text" size="small" @click="next" />
    <v-menu v-model="showMenu" :close-on-content-click="false" location="bottom">
      <template #activator="{ props: menuProps }">
        <span v-bind="menuProps" />
      </template>
      <v-card min-width="200">
        <v-card-text>
          <v-text-field
            :model-value="modelValue"
            label="Month (YYYY-MM)"
            type="month"
            @update:model-value="onDirect"
          />
        </v-card-text>
      </v-card>
    </v-menu>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useMonth } from '../composables/useMonth';

const props = defineProps<{ modelValue: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();

const { formatMonth } = useMonth();
const showMenu = ref(false);

const prev = () => {
  const [year, m] = props.modelValue.split('-').map(Number);
  const date = new Date(year, m - 2);
  emit('update:modelValue', `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`);
};

const next = () => {
  const [year, m] = props.modelValue.split('-').map(Number);
  const date = new Date(year, m);
  emit('update:modelValue', `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`);
};

const onDirect = (val: string | null) => {
  if (val && /^\d{4}-(0[1-9]|1[0-2])$/.test(val)) {
    emit('update:modelValue', val);
    showMenu.value = false;
  }
};
</script>
