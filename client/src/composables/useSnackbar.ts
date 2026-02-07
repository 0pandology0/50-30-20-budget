import { ref } from 'vue';

const show = ref(false);
const message = ref('');
const color = ref('success');

export function useSnackbar() {
  const showSnackbar = (msg: string, type: 'success' | 'error' | 'info' | 'warning' = 'success') => {
    message.value = msg;
    color.value = type;
    show.value = true;
  };

  return { show, message, color, showSnackbar };
}
