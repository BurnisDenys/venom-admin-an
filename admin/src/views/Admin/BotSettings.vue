<template>
  <admin-layout>
    <page-breadcrumb pageTitle="AI Agent" />
    
    <div class="max-w-6xl mx-auto">
      <div class="flex gap-8">
        <!-- Sidebar Navigation -->
        <div class="w-64 space-y-2">
            <button v-for="tab in tabs" :key="tab.id" 
              @click="activeTab = tab.id"
              :class="activeTab === tab.id ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/20' : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-white/5'"
              class="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all text-left uppercase tracking-wider"
            >
              <span class="text-lg">{{ tab.icon }}</span>
              {{ tab.name }}
            </button>
            
            <div class="pt-8 px-4">
               <button @click="saveSettings" :disabled="loading" 
                 class="w-full py-4 bg-green-600 hover:bg-green-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl transition-all disabled:opacity-50">
                 {{ loading ? 'Saving...' : 'SAVE AGENT SETTINGS' }}
               </button>
            </div>
        </div>

        <!-- Main Content (Settings) -->
        <div class="flex-1 bg-white dark:bg-white/[0.03] rounded-3xl border border-gray-100 dark:border-gray-800 p-8 shadow-sm min-h-[600px]">
           
           <!-- Identity Tab -->
           <div v-if="activeTab === 'identity'" class="space-y-6">
              <h2 class="text-xl font-black dark:text-white mb-8">Agent identity & behavior</h2>
              <div class="grid grid-cols-2 gap-6">
                 <div>
                    <label class="block text-[10px] font-black text-gray-400 uppercase mb-2">Agent name</label>
                    <input v-model="settings.bot_name" type="text" class="w-full bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3 text-sm focus:border-brand-500 outline-none" />
                 </div>
                 <div>
                    <label class="block text-[10px] font-black text-gray-400 uppercase mb-2">Voice Tone</label>
                    <select v-model="settings.tone" class="w-full bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3 text-sm outline-none">
                       <option value="professional">Professional</option>
                       <option value="friendly">Friendly</option>
                       <option value="strict">Strict</option>
                       <option value="humorous">Humorous</option>
                    </select>
                 </div>
              </div>
              <div>
                <label class="block text-[10px] font-black text-gray-400 uppercase mb-2">Instructions for the agent</label>
                <p class="text-[11px] text-gray-400 mb-2">Додаткові інструкції для AI агента. Агент автоматично відповідає мовою клієнта. Тут можна вказати: продукти, ціни, заборонені теми, стиль спілкування.</p>
                <textarea v-model="settings.system_prompt_appendix" rows="8" placeholder="Наприклад: Ми продаємо CRM-системи для малого бізнесу. Ціна від $49/міс. Не обговорюй конкурентів. Завжди пропонуй безкоштовний демо-дзвінок." class="w-full bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-4 text-sm outline-none focus:border-brand-500 transition-all"></textarea>
              </div>
           </div>

           <!-- LLM Core Tab -->
           <div v-if="activeTab === 'core'" class="space-y-6">
              <h2 class="text-xl font-black dark:text-white mb-8">AI model</h2>
              <div class="grid grid-cols-2 gap-6">
                 <div>
                    <label class="block text-[10px] font-black text-gray-400 uppercase mb-2">Language Model</label>
                    <select v-model="settings.model_name" class="w-full bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3 text-sm outline-none">
                       <option value="gpt-4o-mini">GPT-4o Mini (Fast/Cheap)</option>
                       <option value="gpt-4o">GPT-4o (Smart/Vision)</option>
                       <option value="o1-preview">o1-preview (Reasoning)</option>
                    </select>
                 </div>
                 <div>
                    <label class="block text-[10px] font-black text-gray-400 uppercase mb-2">Creativity (Temperature: {{ settings.temperature }})</label>
                    <input type="range" v-model.number="settings.temperature" min="0" max="1.5" step="0.1" class="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-brand-500" />
                 </div>
                 <div>
                    <label class="block text-[10px] font-black text-gray-400 uppercase mb-2">Max Response Tokens</label>
                    <input v-model.number="settings.max_tokens" type="number" class="w-full bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3 text-sm outline-none" />
                 </div>
              </div>
           </div>

           <!-- Voice Tab -->
           <div v-if="activeTab === 'voice'" class="space-y-6">
              <h2 class="text-xl font-black dark:text-white mb-8">Audio & Voice Styling</h2>
              <div class="grid grid-cols-2 gap-6">
                 <div>
                    <label class="block text-[10px] font-black text-gray-400 uppercase mb-2">OpenAI Voice</label>
                    <select v-model="settings.voice_id" class="w-full bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3 text-sm outline-none">
                       <option value="alloy">Alloy (Neutral)</option>
                       <option value="echo">Echo (Deep)</option>
                       <option value="fable">Fable (Narrative)</option>
                       <option value="onyx">Onyx (Bold)</option>
                       <option value="nova">Nova (Cheerful)</option>
                       <option value="shimmer">Shimmer (Soft)</option>
                    </select>
                 </div>
                 <div>
                    <label class="block text-[10px] font-black text-gray-400 uppercase mb-2">Voice Speed ({{ settings.voice_speed }}x)</label>
                    <input type="range" v-model.number="settings.voice_speed" min="0.5" max="2.0" step="0.1" class="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-brand-500" />
                 </div>
              </div>
           </div>

           <!-- Security Tab -->
           <div v-if="activeTab === 'security'" class="space-y-6">
              <h2 class="text-xl font-black dark:text-white mb-8">Guardrails & Safety</h2>
              <div class="space-y-6">
                 <div class="flex items-center justify-between p-4 bg-gray-50 dark:bg-white/5 rounded-2xl border border-gray-100 dark:border-gray-800">
                    <div>
                       <p class="text-sm font-bold dark:text-white">Active Guardrails</p>
                       <p class="text-[10px] text-gray-500">Detect and block prompt injections and jailbreak attempts.</p>
                    </div>
                    <label class="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" v-model="settings.security_guardrails" class="sr-only peer">
                      <div class="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-brand-600"></div>
                    </label>
                 </div>

                 <div>
                    <label class="block text-[10px] font-black text-gray-400 uppercase mb-2">Rate Limit (Messages per Minute)</label>
                    <input v-model.number="settings.rate_limit_per_min" type="number" class="w-64 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3 text-sm outline-none" />
                 </div>
              </div>
           </div>

           <!-- Sales Tab -->
           <div v-if="activeTab === 'sales'" class="space-y-6">
              <h2 class="text-xl font-black dark:text-white mb-8">Lead qualification & sales behavior</h2>
              <div class="grid grid-cols-2 gap-6">
                 <div>
                    <label class="block text-[10px] font-black text-gray-400 uppercase mb-2">Base Closer Discount (%)</label>
                    <input v-model.number="settings.base_discount" type="number" class="w-full bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3 text-sm outline-none" />
                 </div>
                 <div>
                    <label class="block text-[10px] font-black text-gray-400 uppercase mb-2">Min Lead Score to qualify for discount</label>
                    <input v-model.number="settings.lead_score_threshold" type="number" class="w-full bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3 text-sm outline-none" />
                 </div>
                 <div>
                    <label class="block text-[10px] font-black text-gray-400 uppercase mb-2">Session Expiry (Hours)</label>
                    <input v-model.number="settings.session_expiry_hours" type="number" class="w-full bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3 text-sm outline-none" />
                 </div>
              </div>
           </div>

        </div>
      </div>

      <!-- Prettier Success Overlay -->
      <Transition name="fade">
        <div v-if="showSuccess" class="fixed inset-0 z-[9999] flex items-center justify-center pointer-events-none p-4">
          <div class="bg-white/80 dark:bg-gray-900/80 backdrop-blur-2xl border border-white/20 shadow-[0_32px_64px_-16px_rgba(34,197,94,0.3)] rounded-[2.5rem] p-10 flex flex-col items-center gap-6 max-w-sm w-full animate-success-pop pointer-events-auto">
            <div class="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center text-white text-4xl shadow-lg shadow-green-500/40">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div class="text-center">
              <h3 class="text-2xl font-black text-gray-800 dark:text-white mb-2">Settings saved</h3>
              <p class="text-xs font-bold text-gray-400 uppercase tracking-widest leading-relaxed">Your agent configuration has been saved.</p>
            </div>
            <button @click="showSuccess = false" class="mt-4 px-8 py-3 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 rounded-2xl text-xs font-black uppercase tracking-widest transition-all">Закрити</button>
          </div>
        </div>
      </Transition>
    </div>
  </admin-layout>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import AdminLayout from '@/components/layout/AdminLayout.vue';
import PageBreadcrumb from '@/components/common/PageBreadcrumb.vue';
import api from '@/api';

const activeTab = ref('identity');
const showSuccess = ref(false);
const tabs = [
  { id: 'identity', name: 'Identity', icon: '👤' },
  { id: 'core', name: 'LLM Core', icon: '⚙️' },
  { id: 'voice', name: 'Voice', icon: '🎙️' },
  { id: 'sales', name: 'Sales Logic', icon: '💰' },
  { id: 'security', name: 'Security', icon: '🛡️' },
];

const settings = ref({
  bot_name: 'AutoExpert AI',
  tone: 'professional',
  system_prompt_appendix: '',
  model_name: 'gpt-4o-mini',
  base_discount: 7,
  temperature: 0.7,
  max_tokens: 500,
  voice_id: 'alloy',
  voice_speed: 1.0,
  security_guardrails: true,
  rate_limit_per_min: 20,
  session_expiry_hours: 24,
  lead_score_threshold: 80
});

const loading = ref(false);

const fetchSettings = async () => {
  try {
    const { data } = await api.get('/api/admin/bot-settings');
    settings.value = data;
  } catch (err) {
    console.error('Failed to fetch settings:', err);
  }
};

const saveSettings = async () => {
  loading.value = true;
  try {
    await api.post('/api/admin/bot-settings', settings.value);
    showSuccess.value = true;
    setTimeout(() => { showSuccess.value = false; }, 4000);
  } catch (err) {
    console.error(err);
  } finally {
    loading.value = false;
  }
};

onMounted(fetchSettings);
</script>

<style scoped>
@keyframes success-pop {
  0% { transform: scale(0.9) translateY(20px); opacity: 0; }
  100% { transform: scale(1) translateY(0); opacity: 1; }
}
.animate-success-pop {
  animation: success-pop 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
}
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.4s ease;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>
