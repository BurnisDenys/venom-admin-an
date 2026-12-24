<template>
  <div class="hidden lg:block relative" v-click-outside="closeSearch">
    <div class="relative">
      <button class="absolute -translate-y-1/2 left-4 top-1/2">
        <svg class="fill-gray-500 dark:fill-gray-400" width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path fill-rule="evenodd" clip-rule="evenodd" d="M3.04175 9.37363C3.04175 5.87693 5.87711 3.04199 9.37508 3.04199C12.8731 3.04199 15.7084 5.87693 15.7084 9.37363C15.7084 12.8703 12.8731 15.7053 9.37508 15.7053C5.87711 15.7053 3.04175 12.8703 3.04175 9.37363ZM9.37508 1.54199C5.04902 1.54199 1.54175 5.04817 1.54175 9.37363C1.54175 13.6991 5.04902 17.2053 9.37508 17.2053C11.2674 17.2053 13.003 16.5344 14.357 15.4176L17.177 18.238C17.4699 18.5309 17.9448 18.5309 18.2377 18.238C18.5306 17.9451 18.5306 17.4703 18.2377 17.1774L15.418 14.3573C16.5365 13.0033 17.2084 11.2669 17.2084 9.37363C17.2084 5.04817 13.7011 1.54199 9.37508 1.54199Z" />
        </svg>
      </button>
      <input
        v-model="query"
        @input="handleSearch"
        type="text"
        placeholder="Search customers or messages..."
        class="dark:bg-dark-900 h-11 w-full rounded-lg border border-gray-200 bg-transparent py-2.5 pl-12 pr-14 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 outline-none focus:ring-3 focus:ring-brand-500/10 dark:border-gray-800 dark:bg-gray-900 dark:bg-white/[0.03] dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 xl:w-[430px]"
      />
      <div v-if="loading" class="absolute right-14 top-1/2 -translate-y-1/2">
         <span class="animate-spin text-gray-400 text-xs text-center">⏳</span>
      </div>
    </div>

    <!-- Search Results Dropdown -->
    <Transition name="fade">
      <div v-if="results.length > 0 && showResults" class="absolute top-[120%] left-0 w-full bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl border border-gray-200 dark:border-gray-800 rounded-2xl shadow-[0_32px_64px_-16px_rgba(0,0,0,0.2)] dark:shadow-none overflow-hidden z-[9999] p-2">
         <div v-for="res in results" :key="res.path" 
            @click="navigate(res.path)"
            class="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer transition-all border-b border-gray-50 dark:border-gray-800 last:border-0"
         >
            <div class="size-8 rounded-lg bg-brand-500/10 text-brand-500 flex items-center justify-center text-sm">
               {{ res.type === 'Customer' ? '👤' : '💬' }}
            </div>
            <div>
               <p class="text-xs font-black text-gray-800 dark:text-white line-clamp-1">{{ res.title }}</p>
               <p class="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{{ res.subtitle }}</p>
            </div>
         </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import api from '@/api';

const query = ref('');
const results = ref([]);
const loading = ref(false);
const showResults = ref(false);
const router = useRouter();

let searchTimeout = null;

const handleSearch = () => {
   showResults.value = true;
   if (searchTimeout) clearTimeout(searchTimeout);
   
   if (query.value.length < 2) {
      results.value = [];
      return;
   }

   searchTimeout = setTimeout(async () => {
      loading.value = true;
      try {
         const { data } = await api.get(`/api/admin/search?q=${query.value}`);
         results.value = data.results;
      } catch (err) {
         console.error(err);
      } finally {
         loading.value = false;
      }
   }, 300);
}

const navigate = (path) => {
   router.push(path);
   closeSearch();
};

const closeSearch = () => {
   showResults.value = false;
   query.value = '';
};

const vClickOutside = {
  mounted(el, binding) {
    el.clickOutsideEvent = (event) => {
      if (!(el === event.target || el.contains(event.target))) {
        binding.value(event);
      }
    };
    document.addEventListener("click", el.clickOutsideEvent);
  },
  unmounted(el) {
    document.removeEventListener("click", el.clickOutsideEvent);
  },
};
</script>

<style scoped>
.fade-enter-active, .fade-leave-active {
  transition: all 0.3s ease;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
</style>
