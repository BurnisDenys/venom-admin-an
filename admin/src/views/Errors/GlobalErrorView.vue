<template>
  <div class="min-h-screen bg-slate-50 dark:bg-[#0b0f19] flex items-center justify-center p-6 transition-colors duration-500 overflow-hidden relative">
    
    <!-- Background Orbs -->
    <div class="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-600/10 blur-[120px] rounded-full animate-pulse"></div>
    <div class="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-600/10 blur-[120px] rounded-full animate-pulse" style="animation-delay: 2s"></div>

    <div class="max-w-xl w-full text-center relative z-10">
      <!-- Error Code Display -->
      <div class="relative inline-block mb-8">
        <h1 class="text-[160px] font-black leading-none tracking-tighter text-transparent bg-clip-text bg-linear-to-b from-slate-900 to-slate-400 dark:from-white dark:to-white/20 select-none animate-error-float">
          {{ code }}
        </h1>
        <div class="absolute -bottom-2 translate-y-full left-0 right-0">
          <div class="h-px w-full bg-linear-to-r from-transparent via-purple-500/50 to-transparent"></div>
        </div>
      </div>

      <!-- Icon & Message -->
      <div class="mb-12 space-y-4">
        <div class="text-6xl mb-6">{{ errorInfo.icon }}</div>
        <h2 class="text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
          {{ errorInfo.title }}
        </h2>
        <p class="text-lg text-slate-500 dark:text-gray-400 font-medium max-w-md mx-auto leading-relaxed">
          {{ errorInfo.description }}
        </p>
      </div>

      <!-- Actions -->
      <div class="flex flex-col sm:flex-row items-center justify-center gap-4">
        <button @click="goBack" class="w-full sm:w-auto px-8 py-4 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-white/10 transition-all shadow-sm">
          Повернутися
        </button>
        <router-link to="/" class="w-full sm:w-auto px-10 py-4 bg-purple-600 hover:bg-purple-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-[0_20px_40px_-10px_rgba(147,51,234,0.4)] transition-all">
          Головна сторінка
        </router-link>
      </div>

      <!-- Legal/Help -->
      <div class="mt-20 pt-8 border-t border-slate-200/50 dark:border-white/5">
        <p class="text-[10px] font-black text-slate-400 dark:text-gray-500 uppercase tracking-[0.2em]">
          ARFI Intelligence System • Status: {{ code === '200' ? 'Operational' : 'Incident' }}
        </p>
      </div>
    </div>

    <!-- Decorative elements -->
    <div class="fixed top-1/2 -left-20 w-40 h-40 border border-purple-500/10 rounded-full animate-spin-slow"></div>
    <div class="fixed bottom-1/2 -right-20 w-60 h-60 border border-blue-500/10 rounded-full animate-spin-slow-reverse"></div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';

const router = useRouter();
const route = useRoute();

const code = computed(() => route.params.code || '404');

const errorContent = {
  '401': {
    icon: '🔐',
    title: 'Потрібна авторизація',
    description: 'Ви намагаєтесь отримати доступ до секретної зони. Будь ласка, увійдіть у свій аккаунт.'
  },
  '402': {
    icon: '💳',
    title: 'Оплата обов\'язкова',
    description: 'Здається, підписка закінчилася. Поповніть баланс, щоб продовжити користування ARFI.'
  },
  '403': {
    icon: '🚫',
    title: 'Доступ заборонено',
    description: 'Цей розділ заблоковано для вашого рівня доступу. Зверніться до головного адміністратора.'
  },
  '404': {
    icon: '🛰️',
    title: 'Сторінку не знайдено',
    description: 'Сигнал втрачено. Ця сторінка або переїхала, або ніколи не існувала у нашому всесвіті.'
  },
  '405': {
    icon: '🚧',
    title: 'Метод не дозволено',
    description: 'Ми не можемо обробити цей запит у такий спосіб. Спробуйте інший шлях.'
  },
  '500': {
    icon: '💥',
    title: 'Внутрішня помилка сервера',
    description: 'Наші сервери трохи втомилися. Ми вже працюємо над їх відновленням.'
  },
  '501': {
    icon: '🔨',
    title: 'Не реалізовано',
    description: 'Ця функція ще знаходиться в розробці. Слідкуйте за оновленнями ARFI!'
  },
  '502': {
    icon: '🔌',
    title: 'Помилка шлюзу',
    description: 'Сервер отримав некоректну відповідь від вищого сервера. На лінії виникли перешкоди.'
  },
  '503': {
    icon: '🛠️',
    title: 'Сервіс недоступний',
    description: 'Йдуть технічні роботи. Ми робимо ARFI ще кращим для вас. Повертайтеся за декілька хвилин.'
  },
  '504': {
    icon: '⏳',
    title: 'Час запиту вичерпано',
    description: 'Сервер чекав занадто довго. Спробуйте оновити сторінку.'
  },
  '505': {
    icon: '📱',
    title: 'Версія HTTP не підтримується',
    description: 'Ваш браузер використовує надто стару (або занадто нову) версію протоколу.'
  }
};

const errorInfo = computed(() => {
  return errorContent[code.value] || errorContent['404'];
});

const goBack = () => {
  router.back();
};
</script>

<style scoped>
@keyframes error-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-20px); }
}
.animate-error-float {
  animation: error-float 6s ease-in-out infinite;
}

@keyframes spin-slow {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
.animate-spin-slow {
  animation: spin-slow 20s linear infinite;
}

@keyframes spin-slow-reverse {
  from { transform: rotate(360deg); }
  to { transform: rotate(0deg); }
}
.animate-spin-slow-reverse {
  animation: spin-slow-reverse 25s linear infinite;
}

/* Scrollbar Hide */
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>
