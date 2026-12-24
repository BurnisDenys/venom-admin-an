<template>
  <admin-layout>
    <page-breadcrumb page-title="Навчання ШІ" />

    <div class="mx-auto max-w-7xl space-y-6">
      <section class="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03] md:p-8">
        <div class="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div class="max-w-2xl">
            <div class="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-brand-500"><span class="flex size-7 items-center justify-center rounded-lg bg-brand-50 dark:bg-brand-500/10">✦</span>Якість відповідей</div>
            <h1 class="mt-3 text-2xl font-black text-gray-900 dark:text-white md:text-3xl">Навчайте агента на реальних розмовах</h1>
            <p class="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">Переглядайте відповіді з низькою впевненістю, виправляйте неточності й зберігайте правильні формулювання для агента.</p>
          </div>
          <button @click="fetchData" :disabled="loading" class="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:border-brand-300 hover:text-brand-600 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200"><span :class="loading ? 'animate-spin' : ''">↻</span>Оновити чергу</button>
        </div>
      </section>

      <div class="grid gap-4 sm:grid-cols-3">
        <article v-for="stat in summary" :key="stat.label" class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
          <p class="text-xs font-medium text-gray-500 dark:text-gray-400">{{ stat.label }}</p>
          <div class="mt-3 flex items-end justify-between gap-3"><strong class="text-3xl font-black text-gray-900 dark:text-white">{{ stat.value }}</strong><span class="mb-1 rounded-full px-2.5 py-1 text-[10px] font-bold" :class="stat.badgeClass">{{ stat.detail }}</span></div>
        </article>
      </div>

      <section class="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
        <div class="flex flex-col gap-4 border-b border-gray-100 p-5 dark:border-gray-800 md:flex-row md:items-center md:justify-between md:px-6">
          <div><h2 class="text-lg font-bold text-gray-900 dark:text-white">Черга перевірки</h2><p class="mt-1 text-xs text-gray-500">{{ filteredItems.length }} {{ filteredItems.length === 1 ? 'розмова' : 'розмов' }} для перегляду</p></div>
          <div class="flex flex-col gap-2 sm:flex-row">
            <label class="relative"><span class="sr-only">Пошук у розмовах</span><input v-model="query" class="control pl-9 sm:w-64" placeholder="Пошук за запитанням…" /><span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">⌕</span></label>
            <select v-model="confidenceFilter" class="control sm:w-48" aria-label="Фільтр за впевненістю"><option value="all">Усі відповіді</option><option value="low">Низька впевненість</option><option value="medium">Потребують перевірки</option></select>
          </div>
        </div>

        <div v-if="error" class="m-5 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300 sm:flex-row sm:items-center sm:justify-between">
          <div><p class="font-semibold">Не вдалося завантажити чергу навчання</p><p class="mt-1 text-xs opacity-80">{{ error }}</p></div><button @click="fetchData" class="rounded-lg border border-current px-3 py-2 text-xs font-bold">Спробувати ще</button>
        </div>

        <div v-else-if="loading" class="flex min-h-64 flex-col items-center justify-center gap-3 text-sm text-gray-400"><span class="animate-spin text-2xl text-brand-500">◌</span>Завантажую розмови…</div>

        <div v-else-if="filteredItems.length === 0" class="flex min-h-72 flex-col items-center justify-center px-6 py-12 text-center">
          <div class="flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-2xl text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300">✓</div>
          <h3 class="mt-4 text-lg font-bold text-gray-900 dark:text-white">{{ items.length ? 'Нічого не знайдено' : 'Черга перевірки порожня' }}</h3>
          <p class="mt-2 max-w-md text-sm leading-6 text-gray-500 dark:text-gray-400">{{ items.length ? 'Змініть пошуковий запит або фільтр.' : 'Коли агент позначить відповідь як невпевнену, вона з’явиться тут. Перевірені відповіді не означають автоматично 100% точність.' }}</p>
          <button v-if="items.length" @click="query = ''; confidenceFilter = 'all'" class="mt-4 text-sm font-semibold text-brand-600 hover:underline">Скинути фільтри</button>
        </div>

        <div v-else class="divide-y divide-gray-100 dark:divide-gray-800">
          <article v-for="item in filteredItems" :key="item.id" class="p-5 md:p-6">
            <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-center gap-2"><span class="flex size-8 items-center justify-center rounded-full bg-gray-100 text-sm dark:bg-white/10">👤</span><span class="text-sm font-semibold text-gray-800 dark:text-gray-200">Розмова {{ item.shortId }}</span><span v-if="item.createdAt" class="text-xs text-gray-400">{{ formatDate(item.createdAt) }}</span></div>
              <div class="flex items-center gap-3"><span class="text-xs text-gray-500">Впевненість ШІ</span><div class="h-1.5 w-20 overflow-hidden rounded-full bg-gray-100 dark:bg-white/10"><div class="h-full rounded-full" :class="confidenceClass(item.confidence)" :style="{ width: `${Math.round(item.confidence * 100)}%` }"></div></div><span class="rounded-full px-2.5 py-1 text-[10px] font-bold" :class="confidenceBadgeClass(item.confidence)">{{ Math.round(item.confidence * 100) }}%</span></div>
            </div>

            <div class="grid gap-4 lg:grid-cols-2">
              <div class="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-900/50"><div class="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-gray-400">Запит клієнта</div><p class="whitespace-pre-wrap text-sm leading-6 text-gray-800 dark:text-gray-200">{{ item.user }}</p></div>
              <div class="rounded-xl border border-brand-100 bg-brand-50/50 p-4 dark:border-brand-500/20 dark:bg-brand-500/5"><div class="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-600 dark:text-brand-300">Відповідь агента</div><p class="whitespace-pre-wrap text-sm leading-6 text-gray-700 dark:text-gray-300">{{ item.ai || 'Відповідь не збережена' }}</p></div>
            </div>

            <div class="mt-4">
              <div class="mb-2 flex flex-wrap items-center justify-between gap-2"><label :for="`correction-${item.id}`" class="text-sm font-bold text-gray-800 dark:text-gray-200">Еталонна відповідь</label><button v-if="drafts[item.id] !== item.ai" @click="drafts[item.id] = item.ai" class="text-xs font-semibold text-gray-500 hover:text-brand-600">Повернути відповідь ШІ</button></div>
              <textarea :id="`correction-${item.id}`" v-model="drafts[item.id]" rows="3" class="control min-h-24 resize-y py-3" placeholder="Впишіть правильну відповідь для цього запитання…"></textarea>
              <div class="mt-3 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between"><p class="text-xs text-gray-400">Відповідь має бути точною, короткою та відповідати знанням вашої компанії.</p><div class="flex items-center gap-2"><button @click="skipItem(item.id)" class="rounded-xl px-3 py-2.5 text-xs font-semibold text-gray-500 transition hover:bg-gray-100 dark:hover:bg-white/5">Пізніше</button><button @click="saveCorrection(item)" :disabled="saving[item.id] || !drafts[item.id]?.trim() || !item.conversationId" class="rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50">{{ saving[item.id] ? 'Зберігаю…' : drafts[item.id] === item.ai ? 'Підтвердити відповідь' : 'Зберегти виправлення' }}</button></div></div>
            </div>
          </article>
        </div>
      </section>

      <div v-if="notice" class="fixed bottom-5 right-5 z-[100] max-w-sm rounded-xl border px-4 py-3 text-sm font-medium shadow-lg" :class="notice.type === 'success' ? 'border-emerald-200 bg-white text-emerald-700 dark:border-emerald-500/20 dark:bg-gray-900 dark:text-emerald-300' : 'border-red-200 bg-white text-red-700 dark:border-red-500/20 dark:bg-gray-900 dark:text-red-300'">{{ notice.text }}</div>
    </div>
  </admin-layout>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import AdminLayout from '@/components/layout/AdminLayout.vue'
import PageBreadcrumb from '@/components/common/PageBreadcrumb.vue'
import { analyticsApi } from '@/api'
import api from '@/api'

const loading = ref(false)
const error = ref('')
const items = ref([])
const drafts = ref({})
const saving = ref({})
const skippedIds = ref([])
const query = ref('')
const confidenceFilter = ref('all')
const notice = ref(null)
let noticeTimer

const activeItems = computed(() => items.value.filter((item) => !skippedIds.value.includes(item.id)))
const lowConfidenceCount = computed(() => activeItems.value.filter((item) => item.confidence < 0.5).length)
const needsReviewCount = computed(() => activeItems.value.filter((item) => item.confidence >= 0.5 && item.confidence < 0.8).length)
const summary = computed(() => [
  { label: 'Очікують перевірки', value: activeItems.value.length, detail: 'у черзі', badgeClass: 'bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-gray-300' },
  { label: 'Низька впевненість', value: lowConfidenceCount.value, detail: 'менше 50%', badgeClass: 'bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-300' },
  { label: 'Потребують уваги', value: needsReviewCount.value, detail: '50–79%', badgeClass: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' },
])
const filteredItems = computed(() => {
  const search = query.value.trim().toLowerCase()
  return activeItems.value.filter((item) => {
    const matchesQuery = !search || `${item.user} ${item.ai}`.toLowerCase().includes(search)
    const matchesConfidence = confidenceFilter.value === 'all' || (confidenceFilter.value === 'low' ? item.confidence < 0.5 : item.confidence < 0.8)
    return matchesQuery && matchesConfidence
  })
})

async function fetchData() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await analyticsApi.getStats()
    const source = Array.isArray(data?.retraining_list) ? data.retraining_list : []
    items.value = source.map((item, index) => {
      const conversationId = item.id ?? item.conversation_id ?? item.session_id ?? null
      const id = conversationId ?? `review-${index}`
      const confidence = Number(item.confidence)
      return {
        ...item,
        id,
        conversationId,
        shortId: String(id).slice(-6),
        user: item.user ?? item.question ?? item.user_message ?? 'Запитання відсутнє',
        ai: item.ai ?? item.response ?? item.ai_response ?? '',
        confidence: Number.isFinite(confidence) ? Math.max(0, Math.min(1, confidence)) : 0,
        createdAt: item.created_at ?? item.timestamp ?? null,
      }
    })
    drafts.value = Object.fromEntries(items.value.map((item) => [item.id, item.ai]))
    skippedIds.value = []
  } catch (err) {
    error.value = err?.response?.data?.message || err?.message || 'Перевірте з’єднання із сервером і повторіть спробу.'
    items.value = []
  } finally {
    loading.value = false
  }
}

async function saveCorrection(item) {
  const correction = drafts.value[item.id]?.trim()
  if (!correction || !item.conversationId) return
  saving.value[item.id] = true
  try {
    await api.post('/api/admin/train', { conversation_id: item.conversationId, correction })
    items.value = items.value.filter((candidate) => candidate.id !== item.id)
    showNotice('Відповідь збережено для навчання агента.', 'success')
  } catch (err) {
    showNotice(err?.response?.data?.message || 'Не вдалося зберегти відповідь. Спробуйте ще раз.', 'error')
  } finally {
    saving.value[item.id] = false
  }
}

function skipItem(id) {
  skippedIds.value = [...skippedIds.value, id]
}

function confidenceClass(value) {
  return value < 0.5 ? 'bg-red-500' : value < 0.8 ? 'bg-amber-500' : 'bg-emerald-500'
}

function confidenceBadgeClass(value) {
  return value < 0.5 ? 'bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-300' : value < 0.8 ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
}

function formatDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('uk-UA', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

function showNotice(text, type) {
  notice.value = { text, type }
  clearTimeout(noticeTimer)
  noticeTimer = window.setTimeout(() => { notice.value = null }, 3500)
}

onMounted(fetchData)
</script>

<style scoped>
.control { box-sizing: border-box; min-height: 2.75rem; width: 100%; border: 1px solid #e5e7eb; border-radius: .75rem; background-color: white; padding: .625rem .75rem; color: #1f2937; font-size: .875rem; outline: none; transition: border-color .15s, box-shadow .15s; }
.control::placeholder { color: #9ca3af; }
.control:focus { border-color: #8098f9; box-shadow: 0 0 0 4px rgb(70 95 255 / 10%); }
:global(.dark) .control { border-color: #374151; background-color: #111827; color: #f3f4f6; }
</style>
