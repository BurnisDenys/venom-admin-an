<template>
  <div class="min-h-screen xl:flex bg-gray-50 dark:bg-gray-950 relative overflow-hidden transition-colors duration-500">
    <!-- Premium Background Layers -->
    <div class="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-brand-500/5 blur-[120px] rounded-full animate-float pointer-events-none"></div>
    <div class="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-500/5 blur-[120px] rounded-full animate-float pointer-events-none" style="animation-delay: 2s"></div>
    <div class="absolute inset-0 bg-dot-grid text-gray-900/10 dark:text-white/5 pointer-events-none"></div>

    <app-sidebar />
    <Backdrop />
    <div
      class="flex-1 transition-all duration-300 ease-in-out relative z-10"
      :class="[isExpanded || isHovered ? 'lg:ml-[220px]' : 'lg:ml-[80px]']"
    >
      <app-header />
      <div class="p-4 md:p-6 min-h-[calc(100vh-140px)]">
        <slot></slot>
      </div>
      <NotificationToast />
      <!-- Footer -->
      <footer class="p-4 mx-auto max-w-(--breakpoint-2xl) md:p-6 pt-0">
        <p class="text-sm text-center text-gray-500 dark:text-gray-400">
          Designed and Developed by 
          <a 
            href="https://tailadmin.com/" 
            target="_blank" 
            rel="noopener noreferrer"
            class="text-brand-500 hover:text-brand-600 transition-colors duration-200 font-medium"
          >
            TailAdmin
          </a>
          ~ Distributed by 
          <a 
            href="https://themewagon.com/" 
            target="_blank" 
            rel="noopener noreferrer"
            class="text-brand-500 hover:text-brand-600 transition-colors duration-200 font-medium"
          >
            ThemeWagon
          </a>
          .
        </p>
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useSidebar } from '@/composables/useSidebar'
import AppHeader from './AppHeader.vue'
import AppSidebar from './AppSidebar.vue'
import Backdrop from './Backdrop.vue'
import NotificationToast from '@/components/common/NotificationToast.vue'
const { isExpanded, isHovered } = useSidebar()
</script>
