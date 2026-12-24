<template>
  <admin-layout>
    <page-breadcrumb pageTitle="Telegram Bot Management" />
    
    <div class="grid grid-cols-12 gap-6">
      
      <!-- Bot Primary Status Card -->
      <div class="col-span-12 lg:col-span-4 rounded-3xl bg-linear-to-br from-blue-600 to-indigo-700 p-8 text-white shadow-2xl relative overflow-hidden">
         <div class="absolute top-0 right-0 p-10 opacity-10">
            <svg class="w-40 h-40" viewBox="0 0 24 24" fill="currentColor">
               <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
         </div>
         <div class="relative z-10">
            <div class="flex items-center gap-3 mb-8">
               <div class="size-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-2xl">🤖</div>
               <div>
                  <h3 class="font-black text-xl leading-none">{{ stats.bot_username }}</h3>
                  <span class="text-[10px] uppercase font-bold tracking-widest opacity-60">Production Bot</span>
               </div>
            </div>
            
            <div class="space-y-4">
               <div class="flex justify-between items-center">
                  <span class="text-xs opacity-70">Status</span>
                  <span class="px-3 py-1 rounded-full bg-green-400/20 border border-green-400 text-[10px] font-black uppercase">
                     {{ stats.status || 'Active' }}
                  </span>
               </div>
               <div class="flex justify-between items-center">
                  <span class="text-xs opacity-70">API Version</span>
                  <span class="text-xs font-bold">7.2 (Bot API)</span>
               </div>
               <div class="pt-4 flex gap-4">
                  <button class="flex-1 py-3 bg-white text-blue-700 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg">Reinstate Bot</button>
                  <button class="size-11 flex items-center justify-center rounded-xl bg-white/10 border border-white/20">⚙️</button>
               </div>
            </div>
         </div>
      </div>

      <!-- Quick Metrics -->
      <div class="col-span-12 lg:col-span-8 grid grid-cols-2 md:grid-cols-3 gap-6">
         <div class="rounded-3xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-white/[0.03] p-6 flex flex-col justify-between shadow-sm">
            <div class="size-10 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center text-xl">👥</div>
            <div>
               <p class="text-2xl font-black text-gray-800 dark:text-white">{{ stats.total_subscribers }}</p>
               <p class="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Subscribers</p>
            </div>
         </div>
         <div class="rounded-3xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-white/[0.03] p-6 flex flex-col justify-between shadow-sm">
            <div class="size-10 rounded-xl bg-green-500/10 text-green-500 flex items-center justify-center text-xl">🔥</div>
            <div>
               <p class="text-2xl font-black text-gray-800 dark:text-white">{{ stats.active_last_7_days }}</p>
               <p class="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Active (7d)</p>
            </div>
         </div>
         <div class="rounded-3xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-white/[0.03] p-6 flex flex-col justify-between shadow-sm col-span-2 md:col-span-1">
            <div class="size-10 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center text-xl">💬</div>
            <div>
               <p class="text-2xl font-black text-gray-800 dark:text-white">{{ stats.total_interactions }}</p>
               <p class="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Total Messages</p>
            </div>
         </div>
      </div>

      <!-- Command Management -->
      <div class="col-span-12 lg:col-span-7 rounded-3xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-white/[0.03] overflow-hidden shadow-sm">
         <div class="p-6 border-b border-gray-50 dark:border-gray-800 flex justify-between items-center">
            <h3 class="font-black text-xs text-gray-800 dark:text-white uppercase tracking-[0.2em]">Registered Commands</h3>
            <button class="text-[10px] font-black text-brand-500 uppercase">+ New Command</button>
         </div>
         <div class="p-0">
            <table class="w-full text-left">
               <thead>
                  <tr class="bg-gray-50/50 dark:bg-transparent text-[10px] font-black text-gray-400 uppercase tracking-widest">
                     <th class="px-6 py-4">Command</th>
                     <th class="px-6 py-4">Description</th>
                     <th class="px-6 py-4">Action</th>
                  </tr>
               </thead>
               <tbody class="divide-y divide-gray-50 dark:divide-gray-800">
                  <tr v-for="cmd in stats.commands" :key="cmd.command" class="hover:bg-gray-50/50 dark:hover:bg-white/2 transition-all">
                     <td class="px-6 py-4">
                        <span class="font-mono text-xs font-bold text-brand-500 bg-brand-500/10 px-2 py-1 rounded">{{ cmd.command }}</span>
                     </td>
                     <td class="px-6 py-4 text-xs text-gray-600 dark:text-gray-400 font-medium">
                        {{ cmd.description }}
                     </td>
                     <td class="px-6 py-4">
                        <button class="text-xs text-gray-400 hover:text-red-500">✕</button>
                     </td>
                  </tr>
               </tbody>
            </table>
         </div>
      </div>

      <!-- Advanced Features -->
      <div class="col-span-12 lg:col-span-5 flex flex-col gap-6">
         <div class="rounded-3xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-white/[0.03] p-8 shadow-sm">
            <h3 class="font-black text-xs text-gray-800 dark:text-white uppercase tracking-[0.2em] mb-6">Bot Connectivity</h3>
            <div class="space-y-6">
               <div class="flex items-center gap-4">
                  <div class="size-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600">🌐</div>
                  <div class="flex-1">
                     <p class="text-xs font-black dark:text-white">Webhook Mode</p>
                     <p class="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Active & Secure</p>
                  </div>
                  <div class="size-4 rounded-full bg-green-500"></div>
               </div>
               <div class="flex items-center gap-4 opacity-50">
                  <div class="size-10 rounded-full bg-gray-100 dark:bg-gray-900/30 flex items-center justify-center text-gray-600">🔗</div>
                  <div class="flex-1">
                     <p class="text-xs font-black dark:text-white">External CRM Sync</p>
                     <p class="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Not Configured</p>
                  </div>
               </div>
            </div>
         </div>

         <div class="rounded-3xl bg-slate-900 p-8 text-white shadow-xl relative overflow-hidden group">
            <div class="absolute top-[-20px] right-[-20px] size-40 bg-purple-600/30 blur-[80px] group-hover:bg-purple-600/50 transition-all duration-700"></div>
            <h3 class="font-black text-xs uppercase tracking-[0.3em] mb-4">AI Log Monitor</h3>
            <p class="text-xs text-slate-400 leading-relaxed mb-6">Monitor real-time interactions and system health with our proprietary AI neuro-diagnostics.</p>
            <button class="w-full py-4 bg-white/5 border border-white/10 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all">Launch Console</button>
         </div>
      </div>

    </div>
  </admin-layout>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import AdminLayout from '@/components/layout/AdminLayout.vue';
import PageBreadcrumb from '@/components/common/PageBreadcrumb.vue';
import api from '@/api';

const stats = ref({
   bot_username: 'Loading...',
   status: 'Connecting...',
   total_subscribers: 0,
   active_last_7_days: 0,
   total_interactions: 0,
   commands: []
});

const loading = ref(false);

const fetchStats = async () => {
   loading.value = true;
   try {
      const { data } = await api.get('/api/admin/bot-stats');
      stats.value = data;
   } catch (err) {
      console.error(err);
   } finally {
      loading.value = false;
   }
};

onMounted(fetchStats);
</script>
