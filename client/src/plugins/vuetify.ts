import 'vuetify/styles';
import '@mdi/font/css/materialdesignicons.css';
import { createVuetify } from 'vuetify';
import * as components from 'vuetify/components';
import * as directives from 'vuetify/directives';

export default createVuetify({
  components,
  directives,
  theme: {
    defaultTheme: localStorage.getItem('theme') || 'light',
    themes: {
      light: {
        colors: {
          primary: '#1565C0',
          secondary: '#42A5F5',
          needs: '#EF5350',
          wants: '#FFA726',
          savings: '#66BB6A',
          surplus: '#AB47BC',
          background: '#F5F5F5',
        },
      },
      dark: {
        colors: {
          primary: '#42A5F5',
          secondary: '#1565C0',
          needs: '#EF5350',
          wants: '#FFA726',
          savings: '#66BB6A',
          surplus: '#AB47BC',
        },
      },
    },
  },
  defaults: {
    VCard: { elevation: 2 },
    VBtn: { variant: 'elevated' },
  },
});
