<template>
  <div
    class="overflow-hidden rounded-2xl border border-gray-200 bg-white px-4 pb-3 pt-4 dark:border-gray-800 dark:bg-white/[0.03] sm:px-6"
  >
    <div class="flex flex-col gap-2 mb-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h3 class="text-lg font-semibold text-gray-800 dark:text-white/90">{{ t('dashboard.live_activity') }}</h3>
        <p class="text-sm text-gray-500">{{ t('dashboard.activity_desc', 'Real-time interaction feed') }}</p>
      </div>
      <div class="flex items-center gap-2">
         <span class="flex h-2 w-2 rounded-full bg-success-500 animate-pulse"></span>
         <span class="text-xs font-medium text-gray-500">{{ t('dashboard.live', 'Live') }}</span>
      </div>
    </div>

    <div class="max-w-full overflow-x-auto custom-scrollbar">
      <table class="min-w-full">
        <thead>
          <tr class="border-t border-gray-100 dark:border-gray-800">
            <th class="py-3 text-left tx-theme-xs font-medium text-gray-500 dark:text-gray-400">{{ t('dashboard.table.time', 'Time') }}</th>
            <th class="py-3 text-left tx-theme-xs font-medium text-gray-500 dark:text-gray-400">{{ t('dashboard.table.message', 'User Message') }}</th>
            <th class="py-3 text-left tx-theme-xs font-medium text-gray-500 dark:text-gray-400">{{ t('dashboard.table.intent', 'Intent') }}</th>
            <th class="py-3 text-left tx-theme-xs font-medium text-gray-500 dark:text-gray-400">{{ t('dashboard.table.session', 'Session') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(act, index) in activity"
            :key="index"
            class="border-t border-gray-100 dark:border-gray-800"
          >
            <td class="py-3 whitespace-nowrap text-theme-xs text-gray-500 dark:text-gray-400">
              {{ formatTime(act.time) }}
            </td>
            <td class="py-3">
              <p class="text-theme-sm font-medium text-gray-800 dark:text-white/90 truncate max-w-[300px]">
                {{ act.message }}
              </p>
            </td>
            <td class="py-3 whitespace-nowrap">
              <span :class="getIntentClass(act.intent)">
                {{ act.intent }}
              </span>
            </td>
            <td class="py-3 whitespace-nowrap text-theme-xs text-gray-500">
              #{{ act.session_id.slice(-6) }}
            </td>
          </tr>
          <tr v-if="activity.length === 0">
             <td colspan="4" class="py-10 text-center text-gray-400">{{ t('dashboard.no_activity', 'No recent activity detected') }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { analyticsApi } from '../../api';

const { t } = useI18n();

const activity = ref([
  { time: new Date().toISOString(), message: 'Hi, ich brauche eine Inspektion für BMW 320d.', intent: 'booking', session_id: 'sess_1042' },
  { time: new Date(Date.now() - 120000).toISOString(), message: 'Kann ich einen Termin am Donnerstag um 14:30 bekommen?', intent: 'price', session_id: 'sess_1037' },
  { time: new Date(Date.now() - 300000).toISOString(), message: 'Wir brauchen eine Fahrzeugaufbereitung für Audi A6.', intent: 'service', session_id: 'sess_1029' },
  { time: new Date(Date.now() - 480000).toISOString(), message: 'Haben Sie noch freie Slots am Wochenende?', intent: 'booking', session_id: 'sess_1018' },
]);
let socket = null;

const fetchActivity = async () => {
  try {
    const { data } = await analyticsApi.getStats();
    if (data?.recent_activity?.length) {
      activity.value = data.recent_activity;
    }
  } catch (error) {
    console.error('Failed to fetch activity:', error);
  }
};

const connectWebSocket = () => {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const apiHost = import.meta.env.VITE_API_URL || 'http://localhost:8000';
  const wsUrl = `${protocol}//${apiHost.split('//')[1]}/ws/admin`;

  socket = new WebSocket(wsUrl);

  socket.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.type === 'new_activity' || msg.type === 'NEW_MESSAGE') {
      const data = msg.data || msg;
      activity.value.unshift({
        time: data.time || new Date().toISOString(),
        message: data.text || data.message,
        intent: data.intent || 'chat',
        session_id: data.session_id || 'unknown'
      });
      if (activity.value.length > 10) activity.value.pop();
    }
  };

  socket.onclose = () => {
    setTimeout(connectWebSocket, 3000); // Reconnect
  };
};

onMounted(() => {
  fetchActivity();
  connectWebSocket();
});

onUnmounted(() => {
  if (socket) socket.close();
});

const formatTime = (isoStr) => {
  const date = new Date(isoStr);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const getIntentClass = (intent) => {
  const base = 'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider';
  if (intent === 'booking' || intent === 'book') return `${base} bg-success-50 text-success-600 dark:bg-success-500/15 dark:text-success-500`;
  if (intent === 'price') return `${base} bg-warning-50 text-warning-600 dark:bg-warning-500/15 dark:text-orange-400`;
  if (intent === 'complaint') return `${base} bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500`;
  return `${base} bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400`;
};
</script>

