<template>
  <div>
    <h2 class="text-h5 mb-4">Settings</h2>

    <!-- Bucket Overrides -->
    <v-card class="mb-4">
      <v-card-title>Bucket Percentages Override</v-card-title>
      <v-card-subtitle>
        Set custom percentages when needs exceed 50%. Must sum to 100%.
      </v-card-subtitle>
      <v-card-text>
        <div class="d-flex align-center ga-2 mb-2">
          <v-text-field v-model="overrideMonth" label="Month" type="month" density="compact" style="max-width: 200px" />
          <v-btn variant="outlined" size="small" @click="loadOverrides">Load</v-btn>
        </div>
        <v-row dense>
          <v-col cols="4">
            <v-text-field v-model.number="overrides.needs_pct" label="Needs %" type="number" min="0" max="100" />
          </v-col>
          <v-col cols="4">
            <v-text-field v-model.number="overrides.wants_pct" label="Wants %" type="number" min="0" max="100" />
          </v-col>
          <v-col cols="4">
            <v-text-field v-model.number="overrides.savings_pct" label="Savings %" type="number" min="0" max="100" />
          </v-col>
        </v-row>
        <v-alert v-if="overrideSum !== 100" type="error" density="compact" class="mb-2">
          Percentages sum to {{ overrideSum }}%, must be 100%
        </v-alert>
      </v-card-text>
      <v-card-actions>
        <v-btn variant="text" color="error" @click="resetOverrides">Reset to Default</v-btn>
        <v-spacer />
        <v-btn color="primary" :disabled="overrideSum !== 100" @click="saveOverrides" :loading="savingOverrides">
          Save Override
        </v-btn>
      </v-card-actions>
    </v-card>

    <!-- Theme -->
    <v-card>
      <v-card-title>Appearance</v-card-title>
      <v-card-text>
        <v-switch
          :model-value="isDark"
          label="Dark Mode"
          @update:model-value="toggleTheme"
          color="primary"
        />
      </v-card-text>
    </v-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useTheme } from 'vuetify';
import { monthsApi } from '../api/months';
import { useMonth } from '../composables/useMonth';
import { useSnackbar } from '../composables/useSnackbar';

const theme = useTheme();
const { currentMonth } = useMonth();
const { showSnackbar } = useSnackbar();

const isDark = computed(() => theme.global.current.value.dark);
const toggleTheme = () => {
  const newTheme = isDark.value ? 'light' : 'dark';
  theme.global.name.value = newTheme;
  localStorage.setItem('theme', newTheme);
};

const overrideMonth = ref(currentMonth.value);
const overrides = ref({ needs_pct: 50, wants_pct: 30, savings_pct: 20 });
const savingOverrides = ref(false);

const overrideSum = computed(() =>
  (overrides.value.needs_pct || 0) + (overrides.value.wants_pct || 0) + (overrides.value.savings_pct || 0)
);

async function loadOverrides() {
  try {
    const data = await monthsApi.getOverrides(overrideMonth.value);
    overrides.value = data;
  } catch {
    overrides.value = { needs_pct: 50, wants_pct: 30, savings_pct: 20 };
  }
}

async function saveOverrides() {
  savingOverrides.value = true;
  try {
    await monthsApi.upsertOverrides({ month: overrideMonth.value, ...overrides.value });
    showSnackbar('Overrides saved');
  } catch (err: any) {
    showSnackbar(err.response?.data?.error || 'Error saving', 'error');
  } finally {
    savingOverrides.value = false;
  }
}

async function resetOverrides() {
  try {
    await monthsApi.deleteOverrides(overrideMonth.value);
    overrides.value = { needs_pct: 50, wants_pct: 30, savings_pct: 20 };
    showSnackbar('Reset to defaults');
  } catch (err: any) {
    showSnackbar(err.response?.data?.error || 'Error resetting', 'error');
  }
}
</script>
