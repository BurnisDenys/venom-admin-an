<template>
  <div class="fixed bottom-6 right-6 z-[9999] flex flex-col gap-3">
    <TransitionGroup name="toast">
      <div v-for="toast in toasts" :key="toast.id" 
        class="min-w-[300px] max-w-[400px] p-4 rounded-2xl shadow-2xl border flex flex-col gap-1 transition-all overflow-hidden"
        :class="getStyles(toast.type)"
      >
        <div class="flex justify-between items-start gap-3">
          <div class="font-bold text-sm tracking-tight">{{ toast.title }}</div>
          <button @click="remove(toast.id)" class="text-xs opacity-50 hover:opacity-100">✕</button>
        </div>
        <p class="text-xs opacity-80">{{ toast.message }}</p>
        <div class="absolute bottom-0 left-0 h-1 bg-white/20 animate-progress" :style="{ animationDuration: '5s' }"></div>
      </div>
    </TransitionGroup>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';

const toasts = ref([]);

const add = (title, message, type = 'info') => {
  const id = Date.now();
  toasts.value.push({ id, title, message, type });
  setTimeout(() => remove(id), 5000);
}

const remove = (id) => {
  toasts.value = toasts.value.filter(t => t.id !== id);
}

const getStyles = (type) => {
  switch (type) {
    case 'NEW_BOOKING': return 'bg-brand-950 text-white border-brand-800 shadow-[0_10px_30px_-5px_rgba(34,197,94,0.3)]';
    case 'NEW_MESSAGE': return 'bg-white dark:bg-slate-900 text-slate-800 dark:text-white border-purple-500/30 dark:border-purple-500/50 shadow-[0_20px_50px_-10px_rgba(168,85,247,0.4)]';
    case 'FOLLOWUP': return 'bg-amber-100 text-amber-900 border-amber-200 shadow-[0_20px_50px_-10px_rgba(245,158,11,0.35)]';
    case 'ESCALATION': return 'bg-red-100 text-red-900 border-red-200 shadow-[0_20px_50px_-10px_rgba(239,68,68,0.35)]';
    default: return 'bg-gray-800 text-white border-gray-700';
  }
}

const handleSalesActivity = (event) => {
  const detail = event.detail || {}
  const title = detail.title || 'Sales update';
  const message = detail.message || 'A new CRM action was recorded.'
  const type = detail.type || 'info';
  add(title, message, type)
}

// WebSocket Setup
const connectWS = () => {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const url = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';
  const wsUrl = url.replace('http', 'ws') + '/ws/admin';

  const ws = new WebSocket(wsUrl);

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      add(data.title, data.message, data.type);

      const audio = new Audio('/sounds/notification.mp3');
      audio.play().catch(() => {});
    } catch (e) {
      console.error('WS error', e);
    }
  };

  ws.onclose = () => {
    setTimeout(connectWS, 3000);
  };
}

onMounted(() => {
  connectWS();
  window.addEventListener('sales:activity', handleSalesActivity)
});

function beforeUnmount() {
  window.removeEventListener('sales:activity', handleSalesActivity)
}

defineExpose({ add });
</script>

<style scoped>
.toast-enter-active, .toast-leave-active {
  transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
.toast-enter-from {
  transform: translateX(100%) scale(0.9);
  opacity: 0;
}
.toast-leave-to {
  transform: scale(0.9);
  opacity: 0;
}

@keyframes progress {
  from { width: 100%; }
  to { width: 0%; }
}
.animate-progress {
  animation-name: progress;
  animation-timing-function: linear;
  animation-fill-mode: forwards;
}
</style>
