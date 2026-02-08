import { createRouter, createWebHistory } from 'vue-router';

const routes = [
  {
    path: '/',
    name: 'dashboard',
    component: () => import('../views/DashboardView.vue'),
    meta: { title: 'Dashboard', icon: 'mdi-view-dashboard' },
  },
  {
    path: '/insights',
    name: 'insights',
    component: () => import('../views/InsightsView.vue'),
    meta: { title: 'Insights', icon: 'mdi-lightbulb-outline' },
  },
  {
    path: '/expenses',
    name: 'expenses',
    component: () => import('../views/ExpensesView.vue'),
    meta: { title: 'Expenses', icon: 'mdi-receipt-text' },
  },
  {
    path: '/import',
    name: 'import',
    component: () => import('../views/ImportView.vue'),
    meta: { title: 'Import', icon: 'mdi-file-upload' },
  },
  {
    path: '/categories',
    name: 'categories',
    component: () => import('../views/CategoriesView.vue'),
    meta: { title: 'Categories', icon: 'mdi-tag-multiple' },
  },
  {
    path: '/purchase-methods',
    name: 'purchase-methods',
    component: () => import('../views/PurchaseMethodsView.vue'),
    meta: { title: 'Purchase Methods', icon: 'mdi-credit-card-outline' },
  },
  {
    path: '/purchase-methods/:id',
    name: 'purchase-method-detail',
    component: () => import('../views/PurchaseMethodDetailView.vue'),
    meta: { title: 'Purchase Method Detail', icon: 'mdi-credit-card-outline' },
  },
  {
    path: '/income',
    name: 'income',
    component: () => import('../views/IncomeView.vue'),
    meta: { title: 'Income', icon: 'mdi-cash' },
  },
  {
    path: '/special-budgets',
    name: 'special-budgets',
    component: () => import('../views/SpecialBudgetsView.vue'),
    meta: { title: 'Special Budgets', icon: 'mdi-piggy-bank' },
  },
  {
    path: '/special-budgets/:id',
    name: 'special-budget-detail',
    component: () => import('../views/SpecialBudgetDetailView.vue'),
    meta: { title: 'Special Budget Detail', icon: 'mdi-piggy-bank' },
  },
  {
    path: '/month-end',
    name: 'month-end',
    component: () => import('../views/MonthEndView.vue'),
    meta: { title: 'Month-End Surplus', icon: 'mdi-calendar-check' },
  },
  {
    path: '/settings',
    name: 'settings',
    component: () => import('../views/SettingsView.vue'),
    meta: { title: 'Settings', icon: 'mdi-cog' },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;

export const navItems = routes
  .filter((r) => !r.path.includes(':'))
  .map((r) => ({
    title: r.meta?.title as string,
    icon: r.meta?.icon as string,
    to: r.path,
  }));
