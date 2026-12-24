<template>
  <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-sm font-bold text-gray-800 dark:text-white uppercase tracking-wider italic">Email Outreach</h3>
      <button @click="triggerFollowups" class="p-1 px-2 bg-brand-500/10 text-brand-500 text-[10px] rounded hover:bg-brand-500/20 transition-colors font-bold">
        SEND NOW
      </button>
    </div>

    <div class="space-y-3 max-h-[300px] overflow-y-auto custom-scrollbar pr-1">
      <div v-for="(f, i) in followups" :key="i" class="p-3 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-100 dark:border-gray-800 relative overflow-hidden">
        <div class="flex justify-between items-start mb-1">
          <p class="text-xs font-bold text-gray-800 dark:text-white">{{ f.customer_name }}</p>
          <span class="text-[9px] text-gray-400">{{ formatTime(f.time) }}</span>
        </div>
        <p class="text-[10px] text-gray-600 dark:text-gray-400 line-clamp-2 italic">"{{ f.message }}"</p>
        <div class="absolute right-0 bottom-0 px-1 bg-brand-500 text-[8px] text-white font-bold rounded-tl-md">EMAIL</div>
      </div>

      <div v-if="followups.length === 0" class="py-10 text-center">
         <p class="text-[10px] text-gray-400">No recent email follow-ups triggered.</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import api from '../../api';

const followups = ref([]);
let socket = null;

const formatTime = (isoStr) => {
  if (!isoStr) return '';
  return new Date(isoStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const triggerFollowups = async () => {
  try {
    await api.post('/api/analytics/trigger-followups');
  } catch (err) {
    console.error('Followup trigger failed:', err);
  }
};

const connectWS = () => {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const apiHost = import.meta.env.VITE_API_URL || 'http://localhost:8000';
  const wsUrl = `${protocol}//${apiHost.split('//')[1]}/ws/admin`;

  socket = new WebSocket(wsUrl);
  socket.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.type === 'followup_event') {
      followups.value.unshift(msg.data);
      if (followups.value.length > 5) followups.value.pop();
    }
  };
  socket.onclose = () => setTimeout(connectWS, 3000);
};

onMounted(connectWS);
onUnmounted(() => socket?.close());
</script>
