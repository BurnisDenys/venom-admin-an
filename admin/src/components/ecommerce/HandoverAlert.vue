<template>
  <div v-if="urgentLeads.length > 0" class="mb-6 p-4 bg-error-50 border border-error-200 rounded-2xl dark:bg-error-500/10 dark:border-error-500/20">
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-3">
        <span class="flex h-3 w-3 rounded-full bg-error-600 animate-ping"></span>
        <h4 class="text-error-800 dark:text-error-400 font-bold text-sm">
          {{ t('alerts.human_intervention', { count: urgentLeads.length }) }}
        </h4>
      </div>
      <button @click="showModal = true" class="text-xs font-bold text-error-700 underline dark:text-error-400">
        {{ t('alerts.review_now', 'Review Now') }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { crmApi } from '../../api';

const { t } = useI18n();

const urgentLeads = ref([]);
const showModal = ref(false);

const checkLeads = async () => {
  try {
    const { data } = await crmApi.getLeads();
    urgentLeads.value = data.filter(l => l.needs_human);
  } catch (error) {
    console.error('Handover check failed:', error);
  }
};

onMounted(() => {
  checkLeads();
  setInterval(checkLeads, 10000); // Check every 10s
});
</script>
