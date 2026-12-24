<template>
  <div class="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
    <div class="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-700">
      <h3 class="text-lg font-bold text-gray-800 dark:text-white">{{ t('crm.title', 'Active Sales Pipeline') }}</h3>
      <button @click="fetchLeads" class="flex items-center gap-1 text-xs text-brand-500 hover:underline">
        <span :class="{ 'animate-spin': loading }">🔄</span>
        {{ t('common.refresh', 'Refresh') }}
      </button>
    </div>

    <div class="grid gap-6 xl:grid-cols-[1.7fr_0.9fr]">
      <div class="max-w-full overflow-x-auto custom-scrollbar">
        <table class="min-w-full">
          <thead>
            <tr class="border-b border-gray-200 dark:border-gray-700">
              <th class="px-5 py-3 text-left">
                <p class="font-medium text-gray-500 text-theme-xs dark:text-gray-400 uppercase tracking-wider">{{ t('crm.table.lead', 'Lead') }}</p>
              </th>
              <th class="px-5 py-3 text-left">
                <p class="font-medium text-gray-500 text-theme-xs dark:text-gray-400 uppercase tracking-wider">{{ t('crm.table.stage', 'Pipeline Stage') }}</p>
              </th>
              <th class="px-5 py-3 text-left">
                <p class="font-medium text-gray-500 text-theme-xs dark:text-gray-400 uppercase tracking-wider">{{ t('crm.table.intent', 'Intent / Need') }}</p>
              </th>
              <th class="px-5 py-3 text-left">
                <p class="font-medium text-gray-500 text-theme-xs dark:text-gray-400 uppercase tracking-wider">{{ t('crm.table.budget', 'Budget') }}</p>
              </th>
              <th class="px-5 py-3 text-left">
                <p class="font-medium text-gray-500 text-theme-xs dark:text-gray-400 uppercase tracking-wider">{{ t('crm.table.handover', 'Handover') }}</p>
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200 dark:divide-gray-700">
            <tr
              v-for="(lead, index) in leads"
              :key="index"
              @click="selectLead(lead)"
              :class="[
                selectedLead && selectedLead.full_name === lead.full_name
                  ? 'bg-brand-50 dark:bg-brand-500/10'
                  : 'hover:bg-gray-50 dark:hover:bg-white/[0.02]',
                'cursor-pointer transition-colors'
              ]"
            >
              <td class="px-5 py-4 sm:px-6">
                <div>
                  <span class="block font-bold text-gray-800 text-theme-sm dark:text-white/90">
                    {{ lead.full_name }}
                  </span>
                  <span class="block text-gray-500 text-[10px] dark:text-gray-400">
                    {{ lead.phone }}
                  </span>
                </div>
              </td>
              <td class="px-5 py-4">
                <div class="flex items-center gap-2">
                  <div class="w-full max-w-[80px] rounded-full bg-gray-200 h-1.5 dark:bg-gray-700">
                    <div class="h-1.5 rounded-full bg-brand-500" :style="{ width: getStageProgress(lead.stage) + '%' }"></div>
                  </div>
                  <span class="text-xs font-medium text-gray-700 dark:text-gray-300 capitalize">{{ lead.stage }}</span>
                </div>
              </td>
              <td class="px-5 py-4">
                <span class="text-xs text-gray-600 dark:text-gray-400 italic block">{{ lead.intent }}</span>
                <span class="text-xs text-gray-800 dark:text-white/70 block max-w-[150px] truncate">{{ lead.details?.need }}</span>
              </td>
              <td class="px-5 py-4">
                <span class="rounded bg-gray-100 px-2 py-1 text-[10px] text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                  {{ lead.details?.budget || 'Undefined' }}
                </span>
              </td>
              <td class="px-5 py-4">
                <span v-if="lead.needs_human" class="inline-flex items-center gap-1 text-[10px] font-bold text-error-600 uppercase">
                  <span class="h-1.5 w-1.5 rounded-full bg-error-600 animate-pulse"></span>
                  {{ t('crm.handover_required', 'Required') }}
                </span>
                <span v-else class="text-[10px] text-gray-400 font-medium uppercase">{{ t('crm.ai_managed', 'AI Managed') }}</span>
              </td>
            </tr>
            <tr v-if="leads.length === 0 && !loading">
              <td colspan="5" class="py-12 text-center">
                <div class="flex flex-col items-center gap-2">
                  <span class="text-4xl opacity-20">📂</span>
                  <p class="text-sm font-medium text-gray-500 dark:text-gray-400">
                    {{ t('crm.no_leads', 'No active leads in the pipeline yet.') }}
                  </p>
                  <p class="text-[10px] text-gray-400">
                    {{ t('crm.no_leads_desc', 'Your AI agent is ready to capture new opportunities.') }}
                  </p>
                </div>
              </td>
            </tr>
            <tr v-if="loading">
              <td colspan="5" class="py-12 text-center text-xs text-gray-400">
                {{ t('common.loading', 'Synchronizing CRM data...') }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <aside v-if="selectedLead" class="border-t border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-white/[0.02] xl:border-l xl:border-t-0">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-500">Lead detail</p>
            <h4 class="mt-1 text-xl font-black text-gray-900 dark:text-white">{{ selectedLead.full_name }}</h4>
          </div>
          <span class="rounded-full border border-brand-200 bg-brand-50 px-2 py-1 text-[10px] font-bold uppercase text-brand-600 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300">
            {{ selectedLead.stage }}
          </span>
        </div>

        <div class="mt-5 space-y-4">
          <div class="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900/40">
            <div class="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
              <span>Lead score</span>
              <span class="font-bold text-gray-800 dark:text-white">{{ getLeadScore(selectedLead) }}/100</span>
            </div>
            <div class="mt-2 h-2.5 rounded-full bg-gray-200 dark:bg-gray-700">
              <div class="h-2.5 rounded-full bg-green-500" :style="{ width: getLeadScore(selectedLead) + '%' }"></div>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3 text-[11px] text-gray-600 dark:text-gray-300">
            <div class="rounded-xl bg-white p-3 dark:bg-gray-900/40">
              <p class="font-bold uppercase tracking-[0.12em] text-gray-400">Phone</p>
              <p class="mt-2 font-medium text-gray-700 dark:text-white">{{ selectedLead.phone }}</p>
            </div>
            <div class="rounded-xl bg-white p-3 dark:bg-gray-900/40">
              <p class="font-bold uppercase tracking-[0.12em] text-gray-400">Budget</p>
              <p class="mt-2 font-medium text-gray-700 dark:text-white">{{ selectedLead.details?.budget || 'N/A' }}</p>
            </div>
          </div>

          <div class="rounded-xl bg-white p-3 dark:bg-gray-900/40">
            <p class="text-[10px] font-bold uppercase tracking-[0.12em] text-gray-400">Intent</p>
            <p class="mt-2 text-sm font-semibold text-gray-800 dark:text-white">{{ selectedLead.intent }}</p>
            <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">{{ selectedLead.details?.need }}</p>
          </div>

          <div class="rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-500/30 dark:bg-amber-500/10">
            <p class="text-[10px] font-bold uppercase tracking-[0.12em] text-amber-700 dark:text-amber-300">AI recommendation</p>
            <p class="mt-2 text-sm font-medium text-amber-900 dark:text-amber-100">{{ getAiRecommendation(selectedLead) }}</p>
          </div>

          <div class="flex flex-wrap gap-2">
            <button @click="runLeadAction('book')" class="rounded-xl bg-brand-600 px-3 py-2 text-[10px] font-black uppercase tracking-[0.12em] text-white shadow-lg shadow-brand-500/20 transition hover:bg-brand-700">Book now</button>
            <button @click="runLeadAction('followup')" class="rounded-xl border border-gray-200 bg-white px-3 py-2 text-[10px] font-black uppercase tracking-[0.12em] text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200">Follow-up</button>
            <button @click="runLeadAction('escalate')" class="rounded-xl border border-error-200 bg-error-50 px-3 py-2 text-[10px] font-black uppercase tracking-[0.12em] text-error-600 transition hover:bg-error-100 dark:border-error-500/30 dark:bg-error-500/10 dark:text-error-300">Escalate</button>
          </div>

          <div class="mt-4 rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900/40">
            <div class="mb-2 flex items-center justify-between">
              <p class="text-[10px] font-bold uppercase tracking-[0.12em] text-gray-400">Automation queue</p>
              <span class="rounded-full bg-green-50 px-1.5 py-0.5 text-[9px] font-bold uppercase text-green-700 dark:bg-green-500/10 dark:text-green-300">Live</span>
            </div>
            <ul class="space-y-2">
              <li v-for="item in workflowLog" :key="item.id" class="flex items-start gap-2 rounded-lg bg-gray-50 p-2 dark:bg-white/[0.02]">
                <span :class="item.dot" class="mt-1 h-2 w-2 rounded-full"></span>
                <div>
                  <p class="text-[11px] font-semibold text-gray-800 dark:text-white">{{ item.title }}</p>
                  <p class="text-[10px] text-gray-500 dark:text-gray-400">{{ item.detail }}</p>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { crmApi } from '../../../api';

const { t } = useI18n();
const leads = ref([]);
const loading = ref(true);
const selectedLead = ref(null);
const workflowLog = ref([]);

const persistLocalEvent = (type, payload) => {
  if (typeof window === 'undefined') return;

  const key = type === 'booking' ? 'ai_sales_bookings' : type === 'followup' ? 'ai_sales_followups' : 'ai_sales_escalations';
  const existing = JSON.parse(localStorage.getItem(key) || '[]');
  existing.unshift({
    id: Date.now(),
    ...payload,
    created_at: new Date().toISOString(),
  });
  localStorage.setItem(key, JSON.stringify(existing.slice(0, 25)));
};

const runLeadAction = (action) => {
  if (!selectedLead.value) return;

  const actionMap = {
    book: {
      title: 'Booking confirmed',
      detail: `${selectedLead.value.full_name} · appointment slot proposed`,
      dot: 'bg-green-500',
      payload: {
        id: `booking-${Date.now()}`,
        name: selectedLead.value.full_name,
        service: selectedLead.value.intent || 'Inspection',
        status: 'confirmed',
        start_time: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
        end_time: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
      },
      toast: { type: 'NEW_BOOKING', title: 'New booking created', message: `${selectedLead.value.full_name} was scheduled for a sales inspection.` },
    },
    followup: {
      title: 'Follow-up scheduled',
      detail: `${selectedLead.value.full_name} · CRM email reminder queued`,
      dot: 'bg-brand-500',
      payload: {
        lead: selectedLead.value.full_name,
        subject: 'Follow-up after inspection inquiry',
        channel: 'email',
      },
      toast: { type: 'FOLLOWUP', title: 'Follow-up queued', message: `An email reminder was queued for ${selectedLead.value.full_name}.` },
    },
    escalate: {
      title: 'Human escalation raised',
      detail: `${selectedLead.value.full_name} · sales team notified`,
      dot: 'bg-amber-500',
      payload: {
        lead: selectedLead.value.full_name,
        reason: 'Requires human approval',
        channel: 'sales-team',
      },
      toast: { type: 'ESCALATION', title: 'Escalation raised', message: `${selectedLead.value.full_name} requires sales review.` },
    },
  };

  const payload = actionMap[action];
  if (!payload) return;

  if (action === 'book') {
    persistLocalEvent('booking', payload.payload);
  }

  if (action === 'followup') {
    persistLocalEvent('followup', payload.payload);
  }

  if (action === 'escalate') {
    persistLocalEvent('escalate', payload.payload);
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('sales:activity', { detail: payload.toast }));
  }

  workflowLog.value.unshift({
    id: Date.now(),
    title: payload.title,
    detail: payload.detail,
    dot: payload.dot,
  });

  workflowLog.value = workflowLog.value.slice(0, 4);
};

const fetchLeads = async () => {
  loading.value = true;
  try {
    const { data } = await crmApi.getLeads();
    if (Array.isArray(data) && data.length > 0) {
      leads.value = data;
      selectedLead.value = selectedLead.value ?? data[0];
      return;
    }
  } catch (error) {
    console.error('CRM Fetch failed:', error);
  } finally {
    loading.value = false;
  }

  if (!selectedLead.value && leads.value.length) {
    selectedLead.value = leads.value[0];
  }
};

const selectLead = (lead) => {
  selectedLead.value = lead;
};

const getStageProgress = (stage) => {
  const stages = {
    'capture': 20,
    'qualification': 40,
    'nurture': 60,
    'pitch': 80,
    'booking': 100
  };
  return stages[stage] || 0;
};

const getLeadScore = (lead) => {
  const scoreMap = {
    capture: 28,
    qualification: 61,
    nurture: 72,
    pitch: 84,
    booking: 92
  };
  return scoreMap[lead?.stage] || 55;
};

const getAiRecommendation = (lead) => {
  if (!lead) return 'No lead selected';
  if (lead.stage === 'booking') return 'Offer a same-week slot and confirm with a reminder SMS + email.';
  if (lead.stage === 'qualification') return 'Ask for preferred date and vehicle details; this lead is likely to convert.';
  if (lead.stage === 'nurture') return 'Send a follow-up with a short offer and availability check within 24 hours.';
  return 'Capture more intent fields and re-engage with a tailored pricing suggestion.';
};

onMounted(() => {
  fetchLeads();
});
</script>
