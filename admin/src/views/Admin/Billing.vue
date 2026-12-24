<template>
  <admin-layout>
    <page-breadcrumb page-title="Billing & plan" />

    <div class="mx-auto max-w-7xl space-y-6">
      <section class="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03] md:p-8">
        <div class="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <p class="text-xs font-bold uppercase tracking-[0.18em] text-brand-500">Account</p>
            <h1 class="mt-2 text-3xl font-black text-gray-900 dark:text-white">Plans & billing</h1>
            <p class="mt-2 max-w-2xl text-sm leading-6 text-gray-500 dark:text-gray-400">Compare the plans currently shown on the website and see what will be included in subscription management.</p>
          </div>
          <div class="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200 md:max-w-sm">
            <span class="text-lg">ⓘ</span><p class="text-xs leading-5">Online checkout is not connected yet. This page will not charge or change a subscription.</p>
          </div>
        </div>
      </section>

      <section class="grid gap-4 sm:grid-cols-3">
        <article v-for="item in accountItems" :key="item.title" class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
          <p class="text-xs font-semibold text-gray-500 dark:text-gray-400">{{ item.title }}</p>
          <p class="mt-3 text-xl font-bold text-gray-900 dark:text-white">{{ item.value }}</p>
          <p class="mt-1 text-xs text-gray-400">{{ item.note }}</p>
        </article>
      </section>

      <section>
        <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div><h2 class="text-xl font-bold text-gray-900 dark:text-white">Choose a plan</h2><p class="mt-1 text-sm text-gray-500">Published prices, billed monthly in USD.</p></div>
          <span class="rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-500 dark:bg-white/10 dark:text-gray-300">For comparison</span>
        </div>
        <div class="grid gap-5 lg:grid-cols-3">
          <article v-for="plan in plans" :key="plan.name" class="relative flex flex-col rounded-2xl border bg-white p-6 dark:bg-gray-900" :class="plan.featured ? 'border-brand-500 shadow-lg shadow-brand-500/10' : 'border-gray-200 dark:border-gray-800'">
            <span v-if="plan.featured" class="absolute -top-3 left-5 rounded-full bg-brand-600 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-white">Most popular</span>
            <div class="flex items-center justify-between"><h3 class="text-lg font-bold text-gray-900 dark:text-white">{{ plan.name }}</h3><span class="rounded-full bg-gray-100 px-2.5 py-1 text-[10px] font-bold uppercase text-gray-500 dark:bg-white/10 dark:text-gray-300">{{ plan.conversations }}</span></div>
            <div class="mt-5 flex items-end gap-1"><span class="text-4xl font-black text-gray-900 dark:text-white">${{ plan.price }}</span><span class="mb-1 text-sm text-gray-400">/ month</span></div>
            <ul class="mt-6 flex-1 space-y-3 border-t border-gray-100 pt-5 dark:border-gray-800"><li v-for="feature in plan.features" :key="feature" class="flex gap-2 text-sm text-gray-600 dark:text-gray-300"><span class="font-bold text-emerald-500">✓</span>{{ feature }}</li></ul>
            <button disabled class="mt-7 w-full cursor-not-allowed rounded-xl px-4 py-3 text-sm font-bold" :class="plan.featured ? 'bg-brand-600 text-white opacity-60' : 'border border-gray-200 text-gray-500 dark:border-gray-700'">Checkout coming soon</button>
          </article>
        </div>
      </section>

      <section class="grid gap-6 lg:grid-cols-2">
        <div class="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]"><h2 class="text-base font-bold text-gray-900 dark:text-white">Usage & invoices</h2><p class="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">Once billing is connected, this area will show conversation usage, the next renewal date, payment method, and downloadable invoices.</p><div class="mt-5 rounded-xl border border-dashed border-gray-200 p-4 text-sm text-gray-400 dark:border-gray-700">No billing data is connected to this workspace.</div></div>
        <div class="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]"><h2 class="text-base font-bold text-gray-900 dark:text-white">Payment setup</h2><p class="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">To enable plan changes and recurring payments, connect a payment provider and expose subscription status from the backend.</p><div class="mt-5 flex items-center gap-3 rounded-xl bg-gray-50 p-4 dark:bg-white/5"><span class="flex size-9 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">!</span><div><p class="text-sm font-semibold text-gray-800 dark:text-gray-200">Payment provider not connected</p><p class="mt-0.5 text-xs text-gray-500">Checkout and saved payment methods are unavailable.</p></div></div></div>
      </section>
    </div>
  </admin-layout>
</template>

<script setup>
import AdminLayout from '@/components/layout/AdminLayout.vue'
import PageBreadcrumb from '@/components/common/PageBreadcrumb.vue'

const accountItems = [
  { title: 'Current plan', value: 'Not connected', note: 'No subscription data received' },
  { title: 'Conversations this month', value: '—', note: 'Usage tracking is not connected' },
  { title: 'Next billing date', value: '—', note: 'No active billing cycle' },
]

// Keep these in sync with nextjs/data/pricingData.js until the plans API is available.
const plans = [
  { name: 'Starter', price: 49, conversations: '500 conversations/mo', features: ['Text & voice support', 'Basic booking flow', '2 languages', 'Email notifications'] },
  { name: 'Professional', price: 129, conversations: '2,500 conversations/mo', featured: true, features: ['Advanced sales logic', 'Calendar integration', '10 languages', 'Lead qualification reports', 'CRM integration'] },
  { name: 'Enterprise', price: 399, conversations: 'Unlimited conversations', features: ['Custom voice cloning', 'Global language support', 'Custom AI training', 'Dedicated success manager'] },
]
</script>
