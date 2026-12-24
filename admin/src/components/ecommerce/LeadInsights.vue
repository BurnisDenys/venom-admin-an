<template>
  <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-sm font-bold text-gray-800 dark:text-white uppercase tracking-wider">AI Lead Insights</h3>
      <div class="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 dark:bg-purple-500/10 dark:text-purple-400 text-[10px] font-bold uppercase">
        Smart Score
      </div>
    </div>

    <div class="space-y-6">
      <!-- Score Progress Bars -->
      <div class="space-y-3">
        <div>
          <div class="flex justify-between text-[11px] mb-1">
            <span class="text-gray-500">MQL (High Score > 80)</span>
            <span class="text-gray-900 dark:text-white font-bold">{{ distribution.high }} leads</span>
          </div>
          <div class="w-full bg-gray-100 dark:bg-gray-800 h-1.5 rounded-full overflow-hidden">
            <div class="bg-green-500 h-full transition-all duration-1000" :style="{ width: getPercentage(distribution.high) + '%' }"></div>
          </div>
        </div>

        <div>
          <div class="flex justify-between text-[11px] mb-1">
            <span class="text-gray-500">Nurture (Mid Score 40-80)</span>
            <span class="text-gray-900 dark:text-white font-bold">{{ distribution.medium }} leads</span>
          </div>
          <div class="w-full bg-gray-100 dark:bg-gray-800 h-1.5 rounded-full overflow-hidden">
            <div class="bg-blue-500 h-full transition-all duration-1000" :style="{ width: getPercentage(distribution.medium) + '%' }"></div>
          </div>
        </div>

        <div>
          <div class="flex justify-between text-[11px] mb-1">
            <span class="text-gray-500">Cold (Low Score < 40)</span>
            <span class="text-gray-900 dark:text-white font-bold">{{ distribution.low }} leads</span>
          </div>
          <div class="w-full bg-gray-100 dark:bg-gray-800 h-1.5 rounded-full overflow-hidden">
            <div class="bg-gray-300 dark:bg-gray-700 h-full transition-all duration-1000" :style="{ width: getPercentage(distribution.low) + '%' }"></div>
          </div>
        </div>
      </div>

      <!-- Actionable Advice -->
      <div class="p-3 bg-purple-50/50 dark:bg-purple-900/10 rounded-xl border border-purple-100 dark:border-purple-900/30">
        <p class="text-[10px] text-purple-800 dark:text-purple-300 font-bold uppercase mb-1">AI Recommendation</p>
        <p class="text-xs text-gray-700 dark:text-gray-300">
          {{ advice }}
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { analyticsApi } from '../../api';

const distribution = ref({ low: 0, medium: 0, high: 0 });
const total = computed(() => distribution.value.low + distribution.value.medium + distribution.value.high);

const fetchInsights = async () => {
  try {
    const { data } = await analyticsApi.getStats();
    if (data?.score_distribution) {
      distribution.value = data.score_distribution;
    }
  } catch (error) {
    console.error('Failed to fetch lead insights:', error);
    distribution.value = { low: 0, medium: 0, high: 0 };
  }
};

const getPercentage = (value) => {
  if (total.value === 0) return 0;
  return (value / total.value) * 100;
};

const advice = computed(() => {
  if (distribution.value.high > 0 || distribution.value.medium > 0 || distribution.value.low > 0) {
    if (distribution.value.high > 2) return "You have several high-quality leads ready for booking. Trigger a sales follow-up email to convert them.";
    if (distribution.value.medium > 5) return "Many leads are in qualification stage. Send a tailored follow-up email with pricing and availability.";
    return "Leads are being captured, but the CRM has not yet produced enough conversion data to make a recommendation.";
  }

  return "No live lead-scoring data yet. Once the backend sync is active, this panel will show real conversion insights.";
});

onMounted(fetchInsights);
</script>
