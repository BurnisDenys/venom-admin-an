<template>
  <admin-layout>
    <page-breadcrumb pageTitle="Conversations" />
    <div class="mb-5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs leading-5 text-sky-800 dark:border-sky-500/20 dark:bg-sky-500/10 dark:text-sky-200">
      This inbox currently loads Telegram conversations. Website widget conversations can be added here once the widget messaging API is connected.
    </div>
    
    <div class="grid grid-cols-12 gap-6 h-[calc(100vh-250px)]">
      <!-- Chat List (List of Users) -->
      <div class="col-span-12 md:col-span-3 rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] overflow-hidden flex flex-col">
        <div class="p-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-transparent">
           <h3 class="font-bold text-gray-800 dark:text-white flex items-center gap-2">
             <span class="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
             Active conversations
           </h3>
        </div>
        <div class="flex-1 overflow-y-auto">
          <div v-if="loadingChats" class="p-8 text-center text-gray-400">Loading...</div>
          <div v-else-if="chats.length === 0" class="p-8 text-center text-gray-400">No active chats.</div>
          <div v-else>
            <div v-for="chat in chats" :key="chat.session_id" 
              @click="selectChat(chat)"
              :class="selectedChat?.session_id === chat.session_id ? 'bg-brand-50 dark:bg-brand-500/10 border-l-4 border-brand-500' : 'hover:bg-gray-50 dark:hover:bg-white/5 border-l-4 border-transparent'"
              class="p-4 cursor-pointer transition-all border-b border-gray-50 dark:border-gray-800"
            >
              <div class="flex justify-between items-start mb-1">
                <div class="font-bold text-gray-800 dark:text-white text-sm">{{ chat.name }}</div>
                <div class="text-[9px] text-gray-400">{{ formatTime(chat.last_message_time) }}</div>
              </div>
              <div class="text-[10px] text-brand-500 font-bold uppercase tracking-widest truncate">
                Telegram · {{ chat.telegram_id }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Chat Window (Center) -->
      <div class="col-span-12 md:col-span-6 rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] overflow-hidden flex flex-col shadow-sm">
        <div v-if="!selectedChat" class="flex-1 flex items-center justify-center text-gray-400 flex-col gap-4">
           <div class="w-16 h-16 bg-brand-50 dark:bg-brand-500/10 rounded-full flex items-center justify-center text-2xl">💬</div>
           <p class="font-medium">Select a conversation to start</p>
        </div>
        <div v-else class="flex-1 flex flex-col h-full bg-gray-50/20 dark:bg-transparent">
          <!-- History -->
          <div class="flex-1 overflow-y-auto p-6 space-y-6" ref="historyBox">
            <div v-for="msg in history" :key="msg.id" class="flex flex-col gap-2">
              <!-- User Message -->
              <div class="self-end max-w-[85%] bg-white dark:bg-white/10 p-4 rounded-2xl rounded-tr-none shadow-sm border border-gray-100 dark:border-gray-800">
                <p class="text-[10px] text-brand-500 mb-1 font-black uppercase flex items-center gap-1">
                  👤 CLIENT
                </p>
                <p class="text-sm dark:text-gray-200 leading-relaxed">{{ msg.user_message }}</p>
              </div>
              <!-- AI/Admin Response -->
              <div class="self-start max-w-[85%] bg-brand-600 dark:bg-brand-500 text-white p-4 rounded-2xl rounded-tl-none shadow-lg">
                <p class="text-[10px] text-white/60 mb-1 font-black uppercase">
                  🤖 ASSISTANT
                </p>
                <p class="text-sm leading-relaxed">{{ msg.ai_response }}</p>
              </div>
            </div>
          </div>

          <!-- Bottom Controls (Quick Replies + Input) -->
          <div class="p-4 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-white/[0.02]">
             <!-- Quick Replies -->
             <div class="flex gap-2 overflow-x-auto pb-4 no-scrollbar">
                <button v-for="reply in quickReplies" :key="reply"
                  @click="newMessage = reply"
                  class="whitespace-nowrap px-3 py-1.5 rounded-full border border-gray-200 dark:border-gray-700 text-[11px] font-bold text-gray-600 dark:text-gray-400 hover:bg-brand-500 hover:text-white hover:border-brand-500 transition-all shadow-sm bg-white dark:bg-transparent"
                >
                  {{ reply }}
                </button>
             </div>

             <div class="flex gap-3">
                <input v-model="newMessage" @keyup.enter="sendMessage" 
                  class="flex-1 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-800 rounded-2xl px-5 py-4 text-sm focus:border-brand-500 outline-none focus:ring-4 focus:ring-brand-500/10 transition-all"
                  placeholder="Ask something or type response..."
                />
                <button @click="sendMessage" :disabled="sending || !newMessage" 
                   class="bg-brand-600 hover:bg-brand-700 text-white px-8 py-4 rounded-2xl font-black transition-all shadow-lg hover:shadow-brand-500/20 disabled:opacity-50">
                   {{ sending ? '...' : 'SEND' }}
                </button>
             </div>
          </div>
        </div>
      </div>

      <!-- Smart Insights Sidebar (Right) -->
      <div class="col-span-12 md:col-span-3 flex flex-col gap-6">
        <div class="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] p-5 flex flex-col gap-6 shadow-sm min-h-[400px]">
          <h3 class="font-bold text-gray-800 dark:text-white text-xs uppercase tracking-widest border-b border-gray-50 dark:border-gray-800 pb-3">
            Customer Insights
          </h3>
          
          <div v-if="!selectedChat" class="flex-1 flex items-center justify-center text-center text-gray-400 text-[11px] px-4">
            Select a chat to see customer data, LTV and preferences.
          </div>
          
          <div v-else-if="loadingInsights" class="flex-1 flex items-center justify-center">
            <span class="animate-spin text-brand-500">⏳</span>
          </div>

          <div v-else-if="insights" class="flex flex-col gap-6">
            <!-- Stats -->
            <div class="grid grid-cols-2 gap-3">
              <div class="p-3 bg-gray-50 dark:bg-white/5 rounded-2xl border border-gray-100 dark:border-gray-800">
                <p class="text-[9px] font-bold text-gray-400 uppercase">Loyalty</p>
                <p class="text-xs font-black text-brand-500">{{ insights.status }}</p>
              </div>
              <div class="p-3 bg-gray-50 dark:bg-white/5 rounded-2xl border border-gray-100 dark:border-gray-800">
                <p class="text-[9px] font-bold text-gray-400 uppercase">LTV</p>
                <p class="text-xs font-black text-green-500">{{ insights.ltv }} ₴</p>
              </div>
            </div>

            <!-- More Details -->
            <div class="space-y-4">
              <div>
                <p class="text-[10px] font-black text-gray-400 uppercase mb-2">Style Preferences</p>
                <p class="text-sm p-3 bg-brand-50 dark:bg-brand-500/10 text-brand-700 dark:text-brand-300 rounded-xl border border-brand-100 dark:border-brand-500/20 italic">
                  "{{ insights.preferences.style }}"
                </p>
              </div>
              
              <div>
                <p class="text-[10px] font-black text-gray-400 uppercase mb-2">Metadata</p>
                <div class="flex flex-wrap gap-2">
                  <span v-for="(v, k) in insights.onboarding_data" :key="k" class="px-2 py-1 bg-gray-100 dark:bg-white/10 rounded text-[10px] font-bold uppercase text-gray-600 dark:text-gray-400">
                     {{ k }}: {{ v }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Actions -->
            <div class="mt-auto border-t border-gray-50 dark:border-gray-800 pt-6 flex flex-col gap-3">
              <button class="w-full py-3 bg-brand-500/10 text-brand-500 border border-brand-500/20 rounded-xl text-[11px] font-bold hover:bg-brand-500 hover:text-white transition-all uppercase tracking-wider">
                Mark as VIP
              </button>
              <button class="w-full py-3 bg-red-500/10 text-red-500 border border-red-500/20 rounded-xl text-[11px] font-bold hover:bg-red-500 hover:text-white transition-all uppercase tracking-wider">
                Block Client
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </admin-layout>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue';
import AdminLayout from '@/components/layout/AdminLayout.vue';
import PageBreadcrumb from '@/components/common/PageBreadcrumb.vue';
import api from '@/api';

const chats = ref([]);
const selectedChat = ref(null);
const history = ref([]);
const loadingChats = ref(false);
const loadingHistory = ref(false);
const loadingInsights = ref(false);
const insights = ref(null);
const newMessage = ref('');
const sending = ref(false);
const historyBox = ref(null);

const quickReplies = [
  "🏙 Коли вам зручно?",
  "👨‍💻 Менеджер скоро зателефонує",
  "❓ Яку послугу бажаєте?",
  "🚫 Цей час вже зайнятий",
  "✅ Запис підтверджено!",
  "📏 Ми працюємо з 10:00 до 21:00"
];

const fetchChats = async () => {
    loadingChats.value = true;
    try {
        const { data } = await api.get('/api/admin/chats/active');
        chats.value = data;
    } catch (err) {
        console.error("Failed to fetch chats", err);
    } finally {
        loadingChats.value = false;
    }
}

const selectChat = async (chat) => {
    selectedChat.value = chat;
    history.value = [];
    insights.value = null;
    await Promise.all([
      fetchHistory(chat.session_id),
      fetchInsights(chat.telegram_id)
    ]);
}

const fetchHistory = async (session_id) => {
    loadingHistory.value = true;
    try {
        const { data } = await api.get(`/api/admin/chats/history/${session_id}`);
        history.value = data;
        await scrollChat();
    } catch (err) {
        console.error("Failed to fetch history", err);
    } finally {
        loadingHistory.value = false;
    }
}

const fetchInsights = async (telegram_id) => {
    loadingInsights.value = true;
    try {
        const { data } = await api.get(`/api/customers/telegram/${telegram_id}/insights`);
        insights.value = data;
    } catch (err) {
        console.error("Failed to fetch insights", err);
    } finally {
        loadingInsights.value = false;
    }
}

const refreshHistory = () => {
    if (selectedChat.value) fetchHistory(selectedChat.value.session_id);
    fetchChats();
}

const sendMessage = async () => {
    if (!newMessage.value || sending.value || !selectedChat.value) return;
    
    sending.value = true;
    try {
        await api.post('/api/admin/chats/send', {
            telegram_id: selectedChat.value.telegram_id,
            text: newMessage.value
        });
        
        history.value.push({
            id: Date.now(),
            user_message: "👨‍💻 MANUAL RESPONSE",
            ai_response: newMessage.value,
            created_at: new Date().toISOString()
        });
        
        newMessage.value = '';
        await scrollChat();
    } catch (err) {
        alert("Failed to send message. Telegram API Error.");
    } finally {
        sending.value = false;
    }
}

const scrollChat = async () => {
    await nextTick();
    if (historyBox.value) {
        historyBox.value.scrollTop = historyBox.value.scrollHeight;
    }
}

const formatTime = (iso) => {
    if (!iso) return '---';
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

onMounted(() => {
    fetchChats();
    connectWS();
});

let socket = null;
const connectWS = () => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = import.meta.env.VITE_API_URL || 'http://localhost:8000';
    const wsUrl = url.replace('http', 'ws') + '/ws/admin';
    
    socket = new WebSocket(wsUrl);
    socket.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.type === 'NEW_MESSAGE') {
            // Refresh list
            fetchChats();
            // If the message is for the currently selected chat, refresh history
            if (selectedChat.value && msg.data.session_id === selectedChat.value.session_id) {
                fetchHistory(selectedChat.value.session_id);
            }
        }
    };
    socket.onclose = () => setTimeout(connectWS, 3000);
}
</script>

<style scoped>
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>
