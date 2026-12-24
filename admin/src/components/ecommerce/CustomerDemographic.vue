<template>
  <div
    class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] sm:p-6"
  >
    <div class="flex justify-between">
      <div>
        <h3 class="text-lg font-semibold text-gray-800 dark:text-white/90">
          Customers Demographic
        </h3>
        <p class="mt-1 text-gray-500 text-theme-sm dark:text-gray-400">
          Number of customer based on country
        </p>
      </div>
    </div>
    <div
      class="px-4 py-6 my-6 overflow-hidden border border-gary-200 rounded-2xl bg-gray-50 dark:border-gray-800 dark:bg-gray-900 sm:px-6"
    >
      <div
        ref="mapOneRef"
        id="mapOne"
        class="mapOne map-btn -mx-4 -my-6 h-[212px] w-[252px] 2xsm:w-[307px] xsm:w-[358px] sm:-mx-6 md:w-[668px] lg:w-[634px] xl:w-[393px] 2xl:w-[554px]"
      ></div>
    </div>
    <div class="space-y-5">
      <div v-for="(count, country) in demographics" :key="country" class="flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="items-center w-full rounded-full max-w-8">
            <img :src="getFlag(country)" :alt="country" @error="handleFlagError" />
          </div>
          <div>
            <p class="font-semibold text-gray-800 text-theme-sm dark:text-white/90">{{ country }}</p>
            <span class="block text-gray-500 text-theme-xs dark:text-gray-400">
              {{ count }} Customers
            </span>
          </div>
        </div>

        <div class="flex w-full max-w-[140px] items-center gap-3">
          <div class="relative block h-2 w-full max-w-[100px] rounded-sm bg-gray-200 dark:bg-gray-800">
            <div
              class="absolute left-0 top-0 flex h-full items-center justify-center rounded-sm bg-brand-500 text-xs font-medium text-white"
              :style="{ width: getPercentage(count) + '%' }"
            ></div>
          </div>
          <p class="font-medium text-gray-800 text-theme-sm dark:text-white/90">{{ getPercentage(count) }}%</p>
        </div>
      </div>
      <div v-if="Object.keys(demographics).length === 0" class="text-center py-4 text-gray-400 text-xs">
        No demographic data available yet.
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, computed } from 'vue'
import jsVectorMap from 'jsvectormap'
import 'jsvectormap/dist/maps/world'
import { analyticsApi } from '../../api'

const mapOneRef = ref<HTMLElement | null>(null)
const mapInstance = ref<any>(null)
const demographics = ref<Record<string, number>>({})

const totalCustomers = computed(() => {
  return Object.values(demographics.value).reduce((a, b) => a + b, 0)
})

const getPercentage = (count: number) => {
  if (totalCustomers.value === 0) return 0
  return Math.round((count / totalCustomers.value) * 100)
}

const getFlag = (country: string) => {
  const code = country.toLowerCase() === 'usa' ? 'us' : (country.toLowerCase() === 'ukraine' ? 'ua' : country.toLowerCase().slice(0, 2))
  return `https://flagcdn.com/w40/${code}.png`
}

const handleFlagError = (e: any) => {
  e.target.src = '/images/country/country-01.svg' // Fallback
}

const fetchDemographics = async () => {
    try {
        const { data } = await analyticsApi.getStats();
        if (data.demographics) {
            demographics.value = data.demographics;
        }
    } catch (err) {
        console.error("Demographic fetch failed:", err);
    }
}

const initMap = () => {
  if (mapOneRef.value) {
    mapInstance.value = new jsVectorMap({
      selector: mapOneRef.value,
      map: 'world',
      zoomButtons: false,
      regionStyle: {
        initial: {
          fontFamily: 'Outfit',
          fill: '#D9D9D9',
        },
        hover: {
          fillOpacity: 1,
          fill: '#465fff',
        },
      }
    })
  }
}

onMounted(() => {
  initMap()
  fetchDemographics()
})
</script>
