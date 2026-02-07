<template>
  <v-text-field
    v-model="displayValue"
    :label="label"
    :rules="rules"
    prefix="$"
    type="number"
    step="0.01"
    min="0"
    @update:model-value="onInput"
  />
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';

const props = defineProps<{
  modelValue: number; // cents
  label?: string;
  rules?: ((v: string) => true | string)[];
}>();

const emit = defineEmits<{
  'update:modelValue': [value: number];
}>();

const displayValue = ref((props.modelValue / 100).toFixed(2));

watch(
  () => props.modelValue,
  (newVal) => {
    displayValue.value = (newVal / 100).toFixed(2);
  }
);

const onInput = (val: string | null) => {
  const num = parseFloat(val || '0');
  if (!isNaN(num)) {
    emit('update:modelValue', Math.round(num * 100));
  }
};
</script>
