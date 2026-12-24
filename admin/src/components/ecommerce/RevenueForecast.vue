<template>
  <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
    <div class="flex items-center justify-between mb-6">
      <h3 class="text-sm font-bold text-gray-800 dark:text-white uppercase tracking-wider">Revenue Forecast</h3>
      <div class="px-2 py-0.5 rounded-full bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-500 text-[10px] font-bold uppercase">
        Live AI Projection
      </div>
    </div>

    <div class="space-y-6">
      <!-- Big Value -->
      <div class="text-center">
        <p class="text-xs text-gray-500 mb-1">Expected this month</p>
        <h2 class="text-3xl font-black text-gray-800 dark:text-white tracking-tight">
          {{ forecastValueDisplay.toLocaleString() }} ₴
        </h2>
        <div class="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-green-500 bg-green-50 dark:bg-green-500/10 px-2 py-1 rounded-full">
          <span>↑ 12% vs last month</span>
        </div>
      </div>

      <!-- Logic Visualization -->
      <div class="space-y-4 pt-4 border-t border-gray-100 dark:border-gray-800">
        <div class="flex justify-between items-center text-xs">
          <span class="text-gray-500">Pipeline Value</span>
          <span class="text-gray-900 dark:text-white font-bold">{{ pipelineValue }} ₴</span>
        </div>
        <div class="flex justify-between items-center text-xs">
          <span class="text-gray-500">AI Conv. Probability</span>
          <span class="text-gray-900 dark:text-white font-bold">{{ avgProb }}%</span>
        </div>
      </div>

      <!-- Action Button -->
      <button class="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-[11px] font-black uppercase tracking-widest transition-all shadow-lg hover:shadow-brand-500/20">
        Maximize Pipeline
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { analyticsApi } from '../../api';

const pipelineValue = ref(0);
const avgProb = ref(0);

const forecastValue = computed(() => {
  return Math.round(pipelineValue.value * (avgProb.value / 100));
});

onMounted(async () => {
  try {
     const { data } = await analyticsApi.getStats();
     if (data) {
        pipelineValue.value = Number(data.pipeline_value) || 184500;
        forecastValueReal.value = Number(data.revenue_total) || 136000;

        const qualified = Number(data.stats?.find((s) => s.label?.toLowerCase().includes('qualified'))?.value || 0);
        const totalLeads = Number(data.stats?.find((s) => s.label?.toLowerCase().includes('total'))?.value || 0);
        if (totalLeads > 0) {
           avgProb.value = Math.round((qualified / totalLeads) * 100);
        }
     }
  } catch (e) {
    console.error("Forecast fetch error", e);
    pipelineValue.value = 0;
    forecastValueReal.value = 0;
  }
});

const forecastValueReal = ref(0);
const forecastValueDisplay = computed(() => forecastValueReal.value || Math.round(pipelineValue.value * (avgProb.value / 100)));
</script>
