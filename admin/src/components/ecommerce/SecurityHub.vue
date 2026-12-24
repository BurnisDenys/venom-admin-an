<template>
  <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-sm font-bold text-gray-800 dark:text-white uppercase tracking-wider">Security Hub</h3>
      <div class="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-brand-500/10 text-brand-500 border border-brand-500/20">
         Active Protection
      </div>
    </div>
    
    <div class="space-y-4">
       <!-- Threats blocked -->
       <div class="p-3 bg-error-50 dark:bg-error-500/10 rounded-xl border border-error-100 dark:border-error-500/20">
          <div class="flex justify-between items-center">
             <span class="text-[10px] font-bold text-error-700 dark:text-error-400 uppercase">Threats Blocked</span>
             <span class="text-xl font-black text-error-700 dark:text-error-400">{{ alerts.length }}</span>
          </div>
       </div>

       <!-- Security Log -->
       <div class="space-y-2 max-h-[200px] overflow-y-auto custom-scrollbar">
          <div v-for="(alert, i) in alerts.slice(0, 5)" :key="i" class="p-2 border-b border-gray-100 dark:border-gray-800 last:border-0">
             <div class="flex justify-between items-start">
                <span class="text-[10px] font-bold text-gray-800 dark:text-white">{{ alert.type }}</span>
                <span class="text-[8px] text-gray-400">{{ alert.time || 'now' }}</span>
             </div>
             <p class="text-[9px] text-gray-500 truncate mt-1">Found: {{ alert.details }}</p>
          </div>
          
          <div v-if="alerts.length === 0" class="py-4 text-center">
             <p class="text-[9px] text-gray-400">System secure. No threats detected.</p>
          </div>
       </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';

const alerts = ref([]);
let socket = null;

const connectWS = () => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const apiHost = import.meta.env.VITE_API_URL || 'http://localhost:8000';
    const wsUrl = `${protocol}//${apiHost.split('//')[1]}/ws/admin`;

    socket = new WebSocket(wsUrl);
    socket.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.type === 'security_alert') {
            alerts.value.unshift(msg.data);
        }
    };
    socket.onclose = () => setTimeout(connectWS, 3000);
}

const fetchInitialStats = async () => {
    try {
        const { analyticsApi } = await import('../../api');
        const { data } = await analyticsApi.getStats();
        if (data.security_threats > 0 && alerts.value.length === 0) {
            alerts.value = Array(data.security_threats).fill({ type: 'Legacy Threat', details: 'System scan result', time: 'past' });
        }
    } catch (e) {}
};

onMounted(() => {
    fetchInitialStats();
    connectWS();
});
onUnmounted(() => socket?.close());
</script>
