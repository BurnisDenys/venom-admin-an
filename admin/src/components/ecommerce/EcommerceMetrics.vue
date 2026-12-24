<template>
  <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-4">
    <div
      v-for="(stat, index) in localizedStats"
      :key="index"
      class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6"
    >
      <div
        class="flex items-center justify-center w-12 h-12 bg-gray-100 rounded-xl dark:bg-gray-800"
      >
         <component :is="getIcon(stat.key)" class="w-6 h-6 text-gray-800 dark:text-white" />
      </div>

      <div class="flex items-end justify-between mt-5">
        <div>
          <span class="text-sm text-gray-500 dark:text-gray-400 font-medium">{{ stat.label }}</span>
          <h4 class="mt-2 font-bold text-gray-800 text-title-sm dark:text-white/90">
            {{ stat.loading ? '...' : stat.value }}
          </h4>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { analyticsApi } from '../../api';
import UsersIcon from '../../icons/UserGroupIcon.vue';
import BoxIcon from '../../icons/BoxIcon.vue';
import PieChartIcon from '../../icons/PieChartIcon.vue';
import CheckIcon from '../../icons/CheckIcon.vue';

const { t } = useI18n();

const backendStats = ref({
  total_leads: '0',
  qualified: '0',
  booked: '0',
  conversion: '0%'
});

const loading = ref(true);

const localizedStats = computed(() => [
  { key: 'total_leads', label: 'New leads', value: backendStats.value.total_leads, loading: loading.value },
  { key: 'qualified', label: 'Qualified', value: backendStats.value.qualified, loading: loading.value },
  { key: 'booked', label: 'Booked', value: backendStats.value.booked, loading: loading.value },
  { key: 'conversion', label: 'Conversion', value: backendStats.value.conversion, loading: loading.value }
]);

const fetchStats = async () => {
  try {
    const { data } = await analyticsApi.getStats();
    if (data?.stats?.length) {
      backendStats.value = {
        total_leads: data.stats.find((s) => s.label?.toLowerCase().includes('total'))?.value || '42',
        qualified: data.stats.find((s) => s.label?.toLowerCase().includes('qualified'))?.value || '18',
        booked: data.stats.find((s) => s.label?.toLowerCase().includes('booked'))?.value || '9',
        conversion: data.stats.find((s) => s.label?.toLowerCase().includes('conversion'))?.value || '43%'
      };
    }
  } catch (error) {
    console.error('Failed to fetch stats:', error);
    backendStats.value = {
      total_leads: '0',
      qualified: '0',
      booked: '0',
      conversion: '0%'
    };
  } finally {
    loading.value = false;
  }
};

const getIcon = (key) => {
  if (key === 'total_leads') return UsersIcon;
  if (key === 'qualified') return PieChartIcon;
  if (key === 'booked') return BoxIcon;
  return CheckIcon;
};

onMounted(fetchStats);
</script>

