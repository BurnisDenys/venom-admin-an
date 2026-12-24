<template>
  <admin-layout>
    <div class="space-y-6">
      <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-500">AI Sales Operations</p>
          <h1 class="mt-1 text-2xl font-black text-gray-900 dark:text-white">Business Performance Dashboard</h1>
        </div>
        <div class="inline-flex items-center gap-2 rounded-full border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700 dark:border-green-500/20 dark:bg-green-500/10 dark:text-green-400">
          <span class="h-2 w-2 rounded-full bg-green-500 animate-pulse"></span>
          Pipeline live • 24/7
        </div>
      </div>

      <handover-alert />

      <div class="grid grid-cols-12 gap-4 md:gap-6">
        <div class="col-span-12 space-y-6 xl:col-span-8">
          <ecommerce-metrics />
          <recent-orders />
        </div>

        <div class="col-span-12 xl:col-span-4 space-y-6">
          <lead-insights />
          <revenue-forecast />
          <sync-status />
        </div>

        <div class="col-span-12">
          <div class="mb-4 flex items-center justify-between">
            <h3 class="text-xl font-bold text-gray-800 dark:text-white">Qualified Lead Pipeline</h3>
            <span class="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-gray-500 dark:border-gray-700 dark:bg-white/[0.04] dark:text-gray-300">
              AI + CRM
            </span>
          </div>
          <basic-table-one />
        </div>

        <div class="col-span-12 xl:col-span-7">
          <statistics-chart />
        </div>

        <div class="col-span-12 xl:col-span-5 space-y-6">
          <followup-feed />
          <security-hub />
          <customer-demographic />
        </div>
      </div>
    </div>
  </admin-layout>
</template>

<script setup>
import AdminLayout from '../components/layout/AdminLayout.vue'
import EcommerceMetrics from '../components/ecommerce/EcommerceMetrics.vue'
import RevenueForecast from '../components/ecommerce/RevenueForecast.vue'
import LeadInsights from '../components/ecommerce/LeadInsights.vue'
import BasicTableOne from '../components/tables/basic-tables/BasicTableOne.vue'
import CustomerDemographic from '../components/ecommerce/CustomerDemographic.vue'
import StatisticsChart from '../components/ecommerce/StatisticsChart.vue'
import RecentOrders from '../components/ecommerce/RecentOrders.vue'
import HandoverAlert from '../components/ecommerce/HandoverAlert.vue'
import SyncStatus from '../components/ecommerce/SyncStatus.vue'
import FollowupFeed from '../components/ecommerce/FollowupFeed.vue'
import SecurityHub from '../components/ecommerce/SecurityHub.vue'



defineOptions({
  name: 'Ecommerce'
})
</script>


