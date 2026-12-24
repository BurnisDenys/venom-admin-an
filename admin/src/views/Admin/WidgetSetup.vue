<template>
  <admin-layout>
    <page-breadcrumb page-title="Website widget" />

    <div class="mx-auto max-w-7xl space-y-6">
      <section class="overflow-hidden rounded-2xl bg-gradient-to-br from-brand-600 via-brand-500 to-indigo-600 p-6 text-white shadow-lg shadow-brand-500/15 md:p-8">
        <div class="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
          <div class="max-w-2xl">
            <p class="text-xs font-bold uppercase tracking-[0.18em] text-white/70">Website setup</p>
            <h1 class="mt-3 text-3xl font-black">Your AI agent, on your website</h1>
            <p class="mt-3 text-sm leading-6 text-white/80">Customize the chat experience, add your domain, then install the snippet on your site.</p>
          </div>
          <div class="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-4">
            <span class="relative flex size-3"><span v-if="settings.enabled" class="absolute inline-flex size-full animate-ping rounded-full bg-emerald-300 opacity-70"></span><span class="relative inline-flex size-3 rounded-full" :class="settings.enabled ? 'bg-emerald-300' : 'bg-white/50'"></span></span>
            <div>
              <p class="text-sm font-bold">{{ settings.enabled ? 'Widget enabled' : 'Widget paused' }}</p>
              <p class="text-xs text-white/70">Preview and settings save in this browser</p>
            </div>
            <button class="ml-3 rounded-lg bg-white px-3 py-2 text-xs font-bold text-brand-700 transition hover:bg-white/90" @click="settings.enabled = !settings.enabled; saveSettings()">
              {{ settings.enabled ? 'Pause' : 'Enable' }}
            </button>
          </div>
        </div>
      </section>

      <div class="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <section class="min-w-0 space-y-6 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6">
          <div>
            <h2 class="text-lg font-bold text-gray-900 dark:text-white">Appearance & greeting</h2>
            <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">Set the first impression visitors see in the chat.</p>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <label class="block"><span class="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">Agent name</span><input v-model="settings.agentName" class="field" maxlength="40" placeholder="For example, Alex" /></label>
            <label class="block"><span class="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">Accent color</span><div class="flex h-11 items-center gap-3 rounded-xl border border-gray-200 px-3 dark:border-gray-700"><input v-model="settings.color" type="color" class="size-7 cursor-pointer rounded border-0 bg-transparent p-0" /><span class="font-mono text-sm text-gray-500">{{ settings.color }}</span></div></label>
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <label class="block"><span class="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">Chat header</span><input v-model="settings.headerTitle" class="field" maxlength="48" placeholder="Chat with us" /></label>
            <label class="block"><span class="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">Header subtitle</span><input v-model="settings.headerSubtitle" class="field" maxlength="60" placeholder="Typically replies instantly" /></label>
          </div>
          <label class="block"><span class="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">Welcome message</span><textarea v-model="settings.greeting" rows="3" maxlength="180" class="field resize-y" placeholder="Hi! How can I help you today?" /></label>
          <div class="grid gap-4 sm:grid-cols-2">
            <label class="block"><span class="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">Position</span><select v-model="settings.position" class="field"><option value="right">Bottom right</option><option value="left">Bottom left</option></select></label>
            <label class="block"><span class="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">Widget script URL</span><input v-model="settings.scriptUrl" class="field" type="url" placeholder="https://your-domain.com/widget.js" /></label>
          </div>

          <div class="space-y-4 border-t border-gray-100 pt-5 dark:border-gray-800">
            <div><h3 class="text-sm font-bold text-gray-900 dark:text-white">Visual style</h3><p class="mt-1 text-xs text-gray-500">Fine-tune colors, shape, language, and launcher.</p></div>
            <div class="grid gap-4 sm:grid-cols-2">
              <label class="block"><span class="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">Chat surface</span><div class="flex h-11 items-center gap-3 rounded-xl border border-gray-200 px-3 dark:border-gray-700"><input v-model="settings.surfaceColor" type="color" class="size-7 cursor-pointer rounded border-0 bg-transparent p-0" /><span class="font-mono text-sm text-gray-500">{{ settings.surfaceColor }}</span></div></label>
              <label class="block"><span class="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">Theme</span><select v-model="settings.theme" class="field"><option value="light">Light</option><option value="dark">Dark</option><option value="auto">Match visitor device</option></select></label>
              <label class="block"><span class="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">Interface language</span><select v-model="settings.language" class="field"><option value="auto">Match visitor language</option><option value="uk">Українська</option><option value="en">English</option><option value="pl">Polski</option><option value="de">Deutsch</option><option value="es">Español</option></select></label>
              <label class="block"><span class="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">Corner roundness <span class="font-normal text-gray-400">{{ settings.radius }} px</span></span><input v-model.number="settings.radius" type="range" min="8" max="32" step="2" class="mt-3 w-full accent-brand-500" /></label>
            </div>
            <div class="grid gap-4 sm:grid-cols-3">
              <label class="block"><span class="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">Launcher shape</span><select v-model="settings.launcherStyle" class="field"><option value="circle">Round button</option><option value="pill">Labeled button</option></select></label>
              <label class="block"><span class="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">Launcher label</span><input v-model="settings.launcherLabel" class="field" maxlength="24" placeholder="Chat with us" /></label>
              <label class="block"><span class="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">Avatar / icon</span><input v-model="settings.avatar" class="field" maxlength="4" placeholder="✦ or emoji" /></label>
            </div>
            <div class="grid gap-4 sm:grid-cols-2">
              <label class="block"><span class="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">Bottom offset <span class="font-normal text-gray-400">{{ settings.bottomOffset }} px</span></span><input v-model.number="settings.bottomOffset" type="range" min="12" max="96" step="4" class="mt-3 w-full accent-brand-500" /></label>
              <label class="block"><span class="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">Side offset <span class="font-normal text-gray-400">{{ settings.sideOffset }} px</span></span><input v-model.number="settings.sideOffset" type="range" min="12" max="96" step="4" class="mt-3 w-full accent-brand-500" /></label>
            </div>
          </div>

          <div class="space-y-4 border-t border-gray-100 pt-5 dark:border-gray-800">
            <div><h3 class="text-sm font-bold text-gray-900 dark:text-white">Conversation behavior</h3><p class="mt-1 text-xs text-gray-500">Choose how and when the widget starts a conversation.</p></div>
            <label class="flex items-center justify-between gap-4 rounded-xl bg-gray-50 p-3 dark:bg-white/5"><span><span class="block text-xs font-semibold text-gray-700 dark:text-gray-200">Open chat automatically</span><span class="mt-1 block text-[11px] text-gray-500">Show the conversation after a delay.</span></span><input v-model="settings.autoOpen" type="checkbox" class="size-4 accent-brand-500" /></label>
            <div class="grid gap-4 sm:grid-cols-2">
              <label class="block"><span class="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">Auto-open delay</span><select v-model.number="settings.autoOpenDelay" class="field" :disabled="!settings.autoOpen"><option :value="0">Immediately</option><option :value="5">5 seconds</option><option :value="15">15 seconds</option><option :value="30">30 seconds</option></select></label>
              <label class="block"><span class="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">Greeting language</span><select v-model="settings.greetingLanguage" class="field"><option value="auto">Use visitor's language</option><option value="uk">Ukrainian</option><option value="en">English</option><option value="pl">Polish</option></select></label>
            </div>
            <label class="block"><span class="mb-2 block text-xs font-semibold text-gray-600 dark:text-gray-300">Quick reply suggestions <span class="font-normal text-gray-400">Separate with commas</span></span><input v-model="quickReplyInput" class="field" placeholder="Book a visit, Check prices, Ask a question" /></label>
          </div>

          <div class="space-y-4 border-t border-gray-100 pt-5 dark:border-gray-800">
            <div><h3 class="text-sm font-bold text-gray-900 dark:text-white">Lead capture</h3><p class="mt-1 text-xs text-gray-500">Ask visitors for contact details during the conversation.</p></div>
            <label class="flex items-center justify-between gap-4 rounded-xl bg-gray-50 p-3 dark:bg-white/5"><span><span class="block text-xs font-semibold text-gray-700 dark:text-gray-200">Collect contact details</span><span class="mt-1 block text-[11px] text-gray-500">Offer an optional short contact form.</span></span><input v-model="settings.collectContacts" type="checkbox" class="size-4 accent-brand-500" /></label>
            <div v-if="settings.collectContacts" class="grid gap-3 sm:grid-cols-3">
              <label v-for="field in contactFields" :key="field.key" class="flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-xs text-gray-700 dark:border-gray-700 dark:text-gray-300"><input v-model="settings.contactFields[field.key]" type="checkbox" class="size-4 accent-brand-500" />{{ field.label }}</label>
            </div>
            <label v-if="settings.collectContacts" class="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300"><input v-model="settings.requireConsent" type="checkbox" class="size-4 accent-brand-500" />Show consent checkbox before submitting details</label>
          </div>

          <div>
            <div class="mb-2 flex items-center justify-between gap-3"><div><h3 class="text-sm font-bold text-gray-900 dark:text-white">Allowed domains</h3><p class="mt-1 text-xs text-gray-500">Only these websites should be able to load your widget.</p></div></div>
            <form class="flex gap-2" @submit.prevent="addDomain"><input v-model="domainInput" class="field min-w-0 flex-1" placeholder="example.com" /><button class="rounded-xl bg-gray-900 px-4 text-sm font-semibold text-white hover:bg-gray-700 dark:bg-white dark:text-gray-900" type="submit">Add</button></form>
            <div v-if="settings.domains.length" class="mt-3 flex flex-wrap gap-2"><span v-for="domain in settings.domains" :key="domain" class="inline-flex items-center gap-2 rounded-full bg-gray-100 px-3 py-1.5 text-xs text-gray-700 dark:bg-white/10 dark:text-gray-200">{{ domain }}<button class="font-bold text-gray-400 hover:text-red-500" :aria-label="`Remove ${domain}`" @click="removeDomain(domain)">×</button></span></div>
            <p v-else class="mt-3 rounded-xl border border-dashed border-gray-200 p-3 text-xs text-amber-600 dark:border-gray-700">Add at least one domain before publishing the widget.</p>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-5 dark:border-gray-800">
            <p class="text-xs text-gray-500">{{ savedMessage }}</p>
            <button @click="saveSettings" class="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700">Save settings</button>
          </div>
        </section>

        <div class="min-w-0 space-y-6">
          <section class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6">
            <div class="mb-5 flex items-start justify-between"><div><h2 class="text-lg font-bold text-gray-900 dark:text-white">Live preview</h2><p class="mt-1 text-sm text-gray-500">Preview updates as you edit.</p></div><span class="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">Preview</span></div>
            <div class="relative flex min-h-[330px] items-end overflow-hidden rounded-2xl border border-gray-100 bg-gradient-to-br from-slate-50 via-white to-indigo-50 p-5 dark:border-gray-800 dark:from-gray-900 dark:via-gray-950 dark:to-indigo-950/30" :class="settings.position === 'left' ? 'justify-start' : 'justify-end'">
              <div class="absolute left-3 top-3 flex flex-wrap gap-1.5">
                <span class="preview-tag">{{ settings.theme }} theme</span>
                <span class="preview-tag">{{ settings.language === 'auto' ? 'Visitor language' : settings.language.toUpperCase() }}</span>
                <span class="preview-tag">{{ settings.autoOpen ? `Opens after ${settings.autoOpenDelay}s` : 'Manual open' }}</span>
                <span class="preview-tag">{{ settings.position }} · {{ settings.bottomOffset }} / {{ settings.sideOffset }} px</span>
              </div>
              <div class="w-full max-w-[290px] overflow-hidden shadow-xl ring-1 ring-black/5" :style="{ borderRadius: `${settings.radius}px`, backgroundColor: previewSurface }">
                <div class="flex items-center gap-3 px-4 py-3 text-white" :style="{ backgroundColor: settings.color }"><div class="flex size-9 items-center justify-center rounded-full bg-white/20 text-sm font-bold">{{ settings.avatar || initials }}</div><div class="min-w-0 flex-1"><p class="truncate text-sm font-bold">{{ settings.headerTitle || settings.agentName || 'Chat with us' }}</p><p class="text-[10px] text-white/80">{{ settings.headerSubtitle || 'Typically replies instantly' }}</p></div><span class="text-white/80">⌄</span></div>
                <div class="min-h-28 p-4" :style="{ backgroundColor: previewSurface }"><p class="inline-block max-w-[95%] px-3 py-2 text-xs leading-5 text-gray-700 shadow-sm dark:text-gray-200" :style="{ borderRadius: `${Math.max(8, settings.radius - 6)}px`, backgroundColor: settings.theme === 'dark' ? '#1f2937' : '#ffffff' }">{{ settings.greeting || 'Hi! How can I help you today?' }}</p><div v-if="settings.quickReplies.length" class="mt-3 flex flex-wrap gap-1.5"><span v-for="reply in settings.quickReplies.slice(0, 3)" :key="reply" class="rounded-full border px-2 py-1 text-[9px]" :style="{ color: settings.color, borderColor: settings.color + '55' }">{{ reply }}</span></div><div v-if="settings.collectContacts" class="mt-3 rounded-lg border border-dashed border-gray-300 px-2 py-2 text-[9px] text-gray-400">{{ contactFieldSummary }}<span v-if="settings.requireConsent"> · consent</span></div><p class="mt-3 text-right text-[9px] text-gray-400">Just now</p></div>
                <div class="flex items-center gap-2 border-t border-gray-100 p-3 dark:border-gray-800"><span class="flex-1 rounded-full bg-gray-100 px-3 py-2 text-[10px] text-gray-400 dark:bg-gray-800">Write a message…</span><span class="flex size-8 items-center justify-center rounded-full text-white" :style="{ backgroundColor: settings.color }">➤</span></div>
              </div>
              <div class="absolute bottom-3 flex items-center justify-center text-white shadow-lg" :class="[settings.position === 'left' ? 'left-3' : 'right-3', settings.launcherStyle === 'circle' ? 'size-12 rounded-full' : 'rounded-full px-4 py-3 text-xs font-semibold']" :style="{ backgroundColor: settings.color, bottom: `${Math.max(12, settings.bottomOffset / 4)}px`, [settings.position]: `${Math.max(12, settings.sideOffset / 4)}px` }"><span class="mr-2">{{ settings.avatar || '✦' }}</span><span v-if="settings.launcherStyle === 'pill'">{{ settings.launcherLabel || 'Chat with us' }}</span></div>
            </div>
          </section>

          <section class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] md:p-6">
            <div class="flex items-start justify-between gap-3"><div><h2 class="text-lg font-bold text-gray-900 dark:text-white">Install on your website</h2><p class="mt-1 text-sm text-gray-500">Paste this snippet before the closing <code class="text-xs">&lt;/body&gt;</code> tag.</p></div><button @click="copySnippet" class="shrink-0 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:border-brand-400 hover:text-brand-600 dark:border-gray-700 dark:text-gray-200">{{ copied ? 'Copied!' : 'Copy code' }}</button></div>
            <pre class="mt-4 max-w-full overflow-x-auto rounded-xl bg-gray-950 p-4 text-xs leading-6 text-emerald-300"><code>{{ snippet }}</code></pre>
            <p class="mt-3 text-xs leading-5 text-amber-700 dark:text-amber-300">Widget settings are stored in this browser for now. A live install requires the widget script and settings API to be connected to your production backend.</p>
          </section>
        </div>
      </div>
    </div>
  </admin-layout>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import AdminLayout from '@/components/layout/AdminLayout.vue'
import PageBreadcrumb from '@/components/common/PageBreadcrumb.vue'

const storageKey = 'ai-sales-widget-settings'
const defaults = {
  agentName: 'AI Assistant',
  headerTitle: 'Chat with us',
  headerSubtitle: 'Typically replies instantly',
  greeting: 'Hi! How can I help you today?',
  color: '#465fff',
  surfaceColor: '#f9fafb',
  theme: 'light',
  language: 'auto',
  greetingLanguage: 'auto',
  radius: 18,
  avatar: '✦',
  launcherStyle: 'circle',
  launcherLabel: 'Chat with us',
  bottomOffset: 24,
  sideOffset: 24,
  position: 'right',
  autoOpen: false,
  autoOpenDelay: 5,
  quickReplies: ['Book a visit', 'Check prices', 'Ask a question'],
  collectContacts: false,
  contactFields: { name: true, email: false, phone: true },
  requireConsent: false,
  scriptUrl: 'https://autotermin.ai/widget.js',
  domains: [],
  enabled: false,
}
const settings = reactive({ ...defaults })
const domainInput = ref('')
const copied = ref(false)
const savedMessage = ref('Changes are saved locally in this browser.')
const initials = computed(() => (settings.agentName.trim().slice(0, 1) || 'A').toUpperCase())
const quickReplyInput = computed({
  get: () => settings.quickReplies.join(', '),
  set: (value) => { settings.quickReplies = value.split(',').map((item) => item.trim()).filter(Boolean) },
})
const contactFields = [
  { key: 'name', label: 'Name' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone' },
]
const previewSurface = computed(() => settings.theme === 'dark' ? '#111827' : settings.surfaceColor)
const contactFieldSummary = computed(() => {
  const selected = contactFields.filter(({ key }) => settings.contactFields[key]).map(({ label }) => label.toLowerCase())
  return selected.length ? `Ask for ${selected.join(', ')}` : 'No fields selected'
})
const snippet = computed(() => `<script src="${settings.scriptUrl || 'https://your-domain.com/widget.js'}" data-agent="default" data-position="${settings.position}" data-color="${settings.color}" data-theme="${settings.theme}" data-language="${settings.language}" data-radius="${settings.radius}" defer><\/script>`)

onMounted(() => {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || '{}')
    Object.assign(settings, defaults, stored)
    settings.contactFields = { ...defaults.contactFields, ...(stored.contactFields || {}) }
  } catch {
    Object.assign(settings, defaults)
    settings.contactFields = { ...defaults.contactFields }
  }
})

watch(settings, () => {
  const stored = localStorage.getItem(storageKey)
  if (stored !== JSON.stringify(settings)) savedMessage.value = 'Unsaved changes'
}, { deep: true })

function saveSettings() {
  localStorage.setItem(storageKey, JSON.stringify(settings))
  savedMessage.value = 'Saved in this browser just now.'
}

function addDomain() {
  const domain = domainInput.value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '')
  if (!domain || !/^(localhost|([a-z0-9-]+\.)+[a-z]{2,})(:\d+)?$/i.test(domain)) return
  if (!settings.domains.includes(domain)) settings.domains.push(domain)
  domainInput.value = ''
  saveSettings()
}

function removeDomain(domain) {
  settings.domains = settings.domains.filter((item) => item !== domain)
  saveSettings()
}

async function copySnippet() {
  try {
    await navigator.clipboard.writeText(snippet.value)
    copied.value = true
    window.setTimeout(() => { copied.value = false }, 1800)
  } catch {
    copied.value = false
    savedMessage.value = 'Clipboard access is unavailable in this browser.'
  }
}
</script>

<style scoped>
.field { box-sizing: border-box; width: 100%; min-height: 2.75rem; border: 1px solid #e5e7eb; border-radius: .75rem; background: white; padding: .625rem .75rem; color: #1f2937; font-size: .875rem; outline: none; transition: border-color .15s, box-shadow .15s; }
.field::placeholder { color: #9ca3af; }
.field:focus { border-color: #8098f9; box-shadow: 0 0 0 4px rgb(70 95 255 / 10%); }
textarea.field { min-height: 6rem; padding-top: .75rem; padding-bottom: .75rem; }
.preview-tag { border: 1px solid rgb(148 163 184 / 25%); border-radius: 9999px; background: rgb(255 255 255 / 75%); padding: .25rem .5rem; color: #64748b; font-size: 9px; font-weight: 600; text-transform: capitalize; }
:global(.dark) .field { border-color: #374151; background: #030712; color: #f3f4f6; }
:global(.dark) .preview-tag { border-color: rgb(255 255 255 / 10%); background: rgb(15 23 42 / 80%); color: #cbd5e1; }
</style>
