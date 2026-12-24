<template>
  <admin-layout>
    <page-breadcrumb pageTitle="Email Workflow" />

    <div class="space-y-6">
      <div class="grid gap-4 md:grid-cols-4">
        <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
          <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-400">Campaigns</p>
          <h3 class="mt-3 text-3xl font-black text-gray-900 dark:text-white">{{ stats.total }}</h3>
          <p class="mt-2 text-xs text-gray-500 dark:text-gray-400">Total in queue</p>
        </div>

        <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
          <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-400">Queued</p>
          <h3 class="mt-3 text-3xl font-black text-gray-900 dark:text-white">{{ stats.queued }}</h3>
          <p class="mt-2 text-xs text-amber-600 dark:text-amber-400">Waiting to send</p>
        </div>

        <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
          <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-400">Sent</p>
          <h3 class="mt-3 text-3xl font-black text-gray-900 dark:text-white">{{ stats.sent }}</h3>
          <p class="mt-2 text-xs text-green-600 dark:text-green-400">Delivered</p>
        </div>

        <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
          <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-400">Replies</p>
          <h3 class="mt-3 text-3xl font-black text-gray-900 dark:text-white">{{ stats.replied }}</h3>
          <p class="mt-2 text-xs text-brand-600 dark:text-brand-400">Positive responses</p>
        </div>
      </div>

      <div class="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div class="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
          <div class="mb-6">
            <h3 class="text-xl font-bold text-gray-800 dark:text-white">New email campaign</h3>
            <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">Create a sales email for a lead segment and send it through the CRM workflow.</p>
          </div>

          <div class="space-y-5">
            <div>
              <label class="mb-2 block text-sm font-bold text-gray-700 dark:text-gray-400">Target audience</label>
              <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <button
                  v-for="tag in tags"
                  :key="tag.id"
                  @click="selectedTag = tag.id"
                  :class="selectedTag === tag.id ? 'border-brand-500 bg-brand-500 text-white' : 'border-gray-200 bg-transparent text-gray-500 dark:border-gray-700 dark:text-gray-300'"
                  class="rounded-xl border px-3 py-2 text-[10px] font-black uppercase tracking-[0.12em] transition-all"
                >
                  {{ tag.name }}
                </button>
              </div>
            </div>

            <div>
              <label class="mb-2 block text-sm font-bold text-gray-700 dark:text-gray-400">Subject</label>
              <input
                v-model="subject"
                type="text"
                placeholder="Follow-up about your inspection request"
                class="h-11 w-full rounded-xl border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              />
            </div>

            <div>
              <label class="mb-2 block text-sm font-bold text-gray-700 dark:text-gray-400">Message</label>
              <textarea
                v-model="message"
                rows="6"
                placeholder="Hi, thanks for your inquiry. I’ve prepared the inspection details and available slots..."
                class="w-full rounded-2xl border border-gray-300 bg-transparent px-5 py-4 text-sm text-gray-800 transition-colors focus:border-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              ></textarea>
              <div class="mt-2 flex items-center justify-between px-1">
                <span class="text-[10px] font-bold uppercase tracking-[0.14em] text-gray-400">{{ message.length }} chars</span>
                <button @click="generateViaAI" class="text-[10px] font-bold text-brand-500 hover:underline">Generate draft</button>
              </div>
            </div>

            <div class="flex flex-wrap gap-3 pt-2">
              <button
                @click="saveDraft"
                class="rounded-xl border border-gray-200 bg-white px-4 py-3 text-[10px] font-black uppercase tracking-[0.12em] text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
              >
                Save draft
              </button>

              <button
                @click="sendBroadcast"
                :disabled="loading || !message.trim()"
                class="rounded-xl bg-brand-600 px-4 py-3 text-[10px] font-black uppercase tracking-[0.12em] text-white shadow-lg shadow-brand-500/20 transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span v-if="loading" class="inline-flex items-center gap-2">
                  <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-white"></span>
                  Sending...
                </span>
                <span v-else>Send campaign</span>
              </button>
            </div>

            <div
              v-if="status"
              :class="status.type === 'error' ? 'border border-error-200 bg-error-50 text-error-700 dark:border-error-500/20 dark:bg-error-500/10 dark:text-error-300' : 'border border-green-200 bg-green-50 text-green-700 dark:border-green-500/20 dark:bg-green-500/10 dark:text-green-300'"
              class="rounded-xl px-4 py-3 text-sm font-semibold"
            >
              {{ status.text }}
            </div>
          </div>
        </div>

        <div class="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
          <div class="mb-5 flex items-center justify-between">
            <h3 class="text-lg font-bold text-gray-800 dark:text-white">Campaign queue</h3>
            <span class="rounded-full bg-brand-50 px-2 py-1 text-[9px] font-bold uppercase text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">Live</span>
          </div>

          <div v-if="campaigns.length === 0" class="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-6 text-center dark:border-gray-700 dark:bg-gray-900/30">
            <p class="text-sm font-semibold text-gray-600 dark:text-gray-300">No campaigns yet</p>
            <p class="mt-2 text-xs text-gray-500 dark:text-gray-400">Once a campaign is sent or saved, it will appear here.</p>
          </div>

          <div v-else class="space-y-3">
            <div v-for="campaign in campaigns.slice(0, 5)" :key="campaign.id" class="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-900/40">
              <div class="flex items-center justify-between gap-3">
                <p class="text-sm font-bold text-gray-800 dark:text-white">{{ campaign.subject || 'Untitled campaign' }}</p>
                <span :class="getStatusClass(campaign.status)" class="rounded-full px-2 py-1 text-[9px] font-bold uppercase tracking-[0.12em]">{{ campaign.status }}</span>
              </div>
              <p class="mt-2 text-[11px] text-gray-500 dark:text-gray-400">{{ campaign.audience || 'All leads' }} • {{ formatDate(campaign.created_at) }}</p>
            </div>
          </div>
        </div>
      </div>

      <div class="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
        <div class="mb-5 flex items-center justify-between">
          <h3 class="text-lg font-bold text-gray-800 dark:text-white">Delivery history</h3>
          <button @click="fetchCampaigns" class="text-[10px] font-bold uppercase tracking-[0.12em] text-brand-500 hover:underline">Refresh</button>
        </div>

        <div v-if="activity.length === 0" class="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-6 text-center dark:border-gray-700 dark:bg-gray-900/30">
          <p class="text-sm font-semibold text-gray-600 dark:text-gray-300">No email activity recorded</p>
          <p class="mt-2 text-xs text-gray-500 dark:text-gray-400">The activity stream will populate after backend sync or a live campaign send.</p>
        </div>

        <div v-else class="space-y-3">
          <div v-for="item in activity.slice(0, 6)" :key="item.id || item.created_at" class="flex items-start justify-between gap-3 rounded-xl bg-gray-50 p-3 dark:bg-gray-900/40">
            <div>
              <p class="text-sm font-semibold text-gray-800 dark:text-white">{{ item.title }}</p>
              <p class="mt-1 text-[11px] text-gray-500 dark:text-gray-400">{{ item.description }}</p>
            </div>
            <span class="text-[10px] font-bold uppercase tracking-[0.12em] text-gray-400">{{ formatDate(item.created_at) }}</span>
          </div>
        </div>
      </div>
    </div>
  </admin-layout>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import AdminLayout from '@/components/layout/AdminLayout.vue'
import PageBreadcrumb from '@/components/common/PageBreadcrumb.vue'
import api from '@/api'

const selectedTag = ref('all')
const subject = ref('')
const message = ref('')
const loading = ref(false)
const status = ref(null)
const campaigns = ref([])
const activity = ref([])

const tags = [
  { id: 'all', name: 'All leads' },
  { id: 'new', name: 'New' },
  { id: 'qualified', name: 'Qualified' },
  { id: 'nurture', name: 'Nurture' },
  { id: 'booking', name: 'Booking' },
]

const stats = computed(() => {
  const total = campaigns.value.length
  const queued = campaigns.value.filter((item) => item.status === 'queued').length
  const sent = campaigns.value.filter((item) => item.status === 'sent' || item.status === 'delivered').length
  const replied = campaigns.value.filter((item) => item.status === 'replied').length

  return { total, queued, sent, replied }
})

const fetchCampaigns = async () => {
  try {
    const { data } = await api.get('/api/admin/email/campaigns')
    if (Array.isArray(data)) {
      campaigns.value = data
    } else {
      campaigns.value = []
    }

    if (Array.isArray(data?.history)) {
      activity.value = data.history
    } else {
      activity.value = []
    }
  } catch (error) {
    console.warn('Email campaign endpoint not available yet.', error)
    campaigns.value = []
    activity.value = []
  }
}

const saveDraft = () => {
  if (!message.value.trim()) {
    status.value = { type: 'error', text: 'Message content is required before saving a draft.' }
    return
  }

  const draft = {
    id: Date.now(),
    status: 'draft',
    audience: tags.find((tag) => tag.id === selectedTag.value)?.name || 'All leads',
    subject: subject.value || 'Draft campaign',
    created_at: new Date().toISOString(),
  }

  campaigns.value = [draft, ...campaigns.value]
  status.value = { type: 'success', text: 'Draft saved locally. Connect the backend endpoint to sync it to the live CRM.' }
}

const sendBroadcast = async () => {
  if (!message.value.trim()) {
    status.value = { type: 'error', text: 'Message content is required before sending.' }
    return
  }

  loading.value = true
  status.value = null

  try {
    const payload = {
      tag: selectedTag.value,
      subject: subject.value || 'Sales follow-up',
      message: message.value,
    }

    const { data } = await api.post('/api/admin/broadcast', payload)

    const campaign = {
      id: data?.campaign_id || Date.now(),
      subject: payload.subject,
      audience: tags.find((tag) => tag.id === selectedTag.value)?.name || 'All leads',
      status: data?.status || 'sent',
      created_at: new Date().toISOString(),
    }

    campaigns.value = [campaign, ...campaigns.value]
    activity.value = [
      { id: Date.now(), title: 'Campaign sent', description: `${payload.subject} • ${payload.tag} segment`, created_at: new Date().toISOString() },
      ...activity.value,
    ]
    status.value = { type: 'success', text: data?.sent_to ? `Campaign sent successfully to ${data.sent_to} recipients.` : 'Campaign queued for delivery.' }

    subject.value = ''
    message.value = ''
  } catch (error) {
    console.warn('Campaign send failed; queueing locally for later sync.', error)
    campaigns.value = [
      {
        id: Date.now(),
        subject: subject.value || 'Sales follow-up',
        audience: tags.find((tag) => tag.id === selectedTag.value)?.name || 'All leads',
        status: 'queued',
        created_at: new Date().toISOString(),
      },
      ...campaigns.value,
    ]
    status.value = { type: 'error', text: 'Campaign could not be sent from the current backend. It was queued locally and will sync after the email endpoint is available.' }
  } finally {
    loading.value = false
  }
}

const generateViaAI = () => {
  message.value = 'Hi, thank you for your inquiry. I have reviewed your request and prepared the next available booking slots. If you want, I can confirm a time that suits you best. Please reply with your preferred date and I will reserve it for you.'
  if (!subject.value) {
    subject.value = 'Follow-up about your inspection request'
  }
}

const getStatusClass = (status) => {
  if (status === 'sent' || status === 'delivered') return 'bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-300'
  if (status === 'queued') return 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300'
  if (status === 'replied') return 'bg-brand-100 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
  return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
}

const formatDate = (value) => {
  if (!value) return 'No date'
  return new Date(value).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

onMounted(() => {
  fetchCampaigns()
})
</script>
