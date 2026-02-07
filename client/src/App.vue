<template>
  <v-app>
    <v-navigation-drawer v-model="drawer" app>
      <v-list-item
        prepend-icon="mdi-wallet"
        title="50/30/20 Budget"
        subtitle="Household Budget Manager"
      />
      <v-divider />
      <v-list nav density="compact">
        <v-list-item
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          :prepend-icon="item.icon"
          :title="item.title"
          exact
        />
      </v-list>
    </v-navigation-drawer>

    <v-app-bar app density="compact">
      <v-app-bar-nav-icon @click="drawer = !drawer" />
      <v-app-bar-title>{{ pageTitle }}</v-app-bar-title>
      <v-spacer />
      <v-btn icon @click="toggleTheme">
        <v-icon>{{ isDark ? 'mdi-weather-sunny' : 'mdi-weather-night' }}</v-icon>
      </v-btn>
    </v-app-bar>

    <v-main>
      <v-container fluid>
        <router-view />
      </v-container>
    </v-main>

    <v-snackbar v-model="snackbar.show.value" :color="snackbar.color.value" timeout="3000">
      {{ snackbar.message.value }}
      <template #actions>
        <v-btn variant="text" @click="snackbar.show.value = false">Close</v-btn>
      </template>
    </v-snackbar>
  </v-app>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute } from 'vue-router';
import { useTheme } from 'vuetify';
import { navItems } from './router';
import { useSnackbar } from './composables/useSnackbar';

const drawer = ref(true);
const route = useRoute();
const theme = useTheme();
const snackbar = useSnackbar();

const pageTitle = computed(() => (route.meta?.title as string) || '50/30/20 Budget');
const isDark = computed(() => theme.global.current.value.dark);

const toggleTheme = () => {
  const newTheme = isDark.value ? 'light' : 'dark';
  theme.global.name.value = newTheme;
  localStorage.setItem('theme', newTheme);
};
</script>
