<template>
  <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-sm font-bold text-gray-800 dark:text-white uppercase tracking-wider">Sync Status</h3>
      <div :class="statusClass">
        <span class="h-1.5 w-1.5 rounded-full" :class="dotClass"></span>
        {{ statusText }}
      </div>
    </div>
    
    <div class="space-y-4">
      <div class="flex items-center gap-3">
        <div class="p-2 bg-blue-50 dark:bg-blue-500/10 rounded-lg">
          <svg class="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 24 24"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-7 5.5l-4.5 4.5 1.5 1.5 3-3V16h2v-4.5l3 3 1.5-1.5L12 8.5z"/></svg>
        </div>
        <div>
          <p class="text-xs font-bold text-gray-800 dark:text-white">Google Calendar</p>
          <p class="text-[10px] text-gray-500">Auto-sync bookings</p>
        </div>
      </div>
      
      <div class="pt-2 border-t border-gray-100 dark:border-gray-800">
        <div class="flex justify-between items-center text-[10px]">
          <span class="text-gray-500">Last heartbeat</span>
          <span class="text-gray-700 dark:text-gray-400 font-medium">{{ lastSync }}</span>
        </div>
      </div>
      
      <button v-if="statusText !== 'Connected'" class="w-full py-2 bg-brand-500 text-white text-xs rounded-lg hover:bg-brand-600 transition-colors">
        Connect Calendar
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import api from '../../api';

const syncStatus = ref({ status: 'loading', last_sync: null });

const fetchStatus = async () => {
  try {
    const { data } = await api.get('/api/analytics/sync-status');
    syncStatus.value = data.google_calendar;
  } catch (err) {
    syncStatus.value = { status: 'error' };
  }
};

const statusText = computed(() => {
  if (syncStatus.value.status === 'connected') return 'Connected';
  if (syncStatus.value.status === 'setup_required') return 'Setup Required';
  if (syncStatus.value.status === 'loading') return 'Syncing...';
  return 'Disconnected';
});

const statusClass = computed(() => {
  const base = 'flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase';
  if (syncStatus.value.status === 'connected') return `${base} bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-500`;
  return `${base} bg-warning-50 text-warning-700 dark:bg-warning-500/10 dark:text-warning-500`;
});

const dotClass = computed(() => {
  if (syncStatus.value.status === 'connected') return 'bg-success-600';
  return 'bg-warning-600';
});

const lastSync = computed(() => {
  if (!syncStatus.value.last_sync) return 'Never';
  return new Date(syncStatus.value.last_sync).toLocaleTimeString();
});

onMounted(fetchStatus);
</script>
