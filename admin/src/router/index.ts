import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, savedPosition) {
    return savedPosition || { left: 0, top: 0 }
  },
  routes: [
    {
      path: '/',
      name: 'Ecommerce',
      component: () => import('../views/Ecommerce.vue'),
      meta: {
        title: 'Business Overview',
      },
    },
    {
      path: '/calendar',
      name: 'Calendar',
      component: () => import('../views/Others/Calendar.vue'),
      meta: {
        title: 'Calendar',
      },
    },
    {
      path: '/profile',
      name: 'Profile',
      component: () => import('../views/Others/UserProfile.vue'),
      meta: {
        title: 'Profile',
      },
    },
    {
      path: '/widget',
      name: 'WebsiteWidget',
      component: () => import('../views/Admin/WidgetSetup.vue'),
      meta: { title: 'Website Widget' },
    },
    {
      path: '/billing',
      name: 'Billing',
      component: () => import('../views/Admin/Billing.vue'),
      meta: { title: 'Billing & Plan' },
    },
    {
      path: '/error/:code',
      name: 'GlobalError',
      component: () => import('../views/Errors/GlobalErrorView.vue'),
      meta: {
        title: 'Error',
      },
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/error/404'
    },
    {
      path: '/bot-settings',
      name: 'BotSettings',
      component: () => import('../views/Admin/BotSettings.vue'),
      meta: {
        title: 'AI Agent',
      },
    },
    {
      path: '/crm',
      name: 'CRM',
      component: () => import('../views/Admin/CRM.vue'),
      meta: {
        title: 'CRM',
      },
    },
    {
      path: '/broadcast',
      name: 'Broadcast',
      component: () => import('../views/Admin/Broadcast.vue'),
      meta: {
        title: 'Broadcast',
      },
    },
    {
      path: '/live-chat',
      name: 'LiveChat',
      component: () => import('../views/Admin/LiveChat.vue'),
      meta: {
        title: 'Live Chat',
      },
    },
    {
      path: '/training-center',
      name: 'TrainingCenter',
      component: () => import('../views/Admin/TrainingCenter.vue'),
      meta: {
        title: 'AI Training',
      },
    },
    {
      path: '/telegram-bot',
      name: 'TelegramBot',
      component: () => import('../views/Admin/TelegramBot.vue'),
      meta: {
        title: 'Telegram Management',
      },
    },
  ],
})


export default router

router.beforeEach((to, from, next) => {
  document.title = `${to.meta.title} | Autotermin AI`
  next()
})
