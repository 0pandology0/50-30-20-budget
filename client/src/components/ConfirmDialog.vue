<template>
  <v-dialog v-model="dialog" max-width="400" persistent>
    <v-card>
      <v-card-title>{{ title }}</v-card-title>
      <v-card-text>{{ message }}</v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="cancel">Cancel</v-btn>
        <v-btn :color="confirmColor" variant="elevated" @click="confirm">
          {{ confirmText }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { ref } from 'vue';

const dialog = ref(false);
const title = ref('Confirm');
const message = ref('');
const confirmText = ref('Confirm');
const confirmColor = ref('primary');

let resolvePromise: ((value: boolean) => void) | null = null;

const open = (opts: {
  title?: string;
  message: string;
  confirmText?: string;
  confirmColor?: string;
}): Promise<boolean> => {
  title.value = opts.title ?? 'Confirm';
  message.value = opts.message;
  confirmText.value = opts.confirmText ?? 'Confirm';
  confirmColor.value = opts.confirmColor ?? 'primary';
  dialog.value = true;
  return new Promise((resolve) => {
    resolvePromise = resolve;
  });
};

const confirm = () => {
  dialog.value = false;
  resolvePromise?.(true);
};

const cancel = () => {
  dialog.value = false;
  resolvePromise?.(false);
};

defineExpose({ open });
</script>
