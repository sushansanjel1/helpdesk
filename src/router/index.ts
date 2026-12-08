import { createRouter, createWebHistory } from 'vue-router'
import { supabase } from '@/lib/supabase.ts'
import { useAuthStore } from '@/stores/auth'
import { formatTicketNumber } from '@/utils/formatTicketNumber'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),

  routes: [
    {
      path: '/',
      component: () => import('../layouts/AppLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          redirect: '/login',
        },
        {
          path: 'dashboard',
          name: 'dashboard',
          component: () => import('../views/DashboardView.vue'), //lazy loading
        },
        {
          path: 'tickets',
          name: 'tickets',
          component: () => import('../views/TicketsView.vue'),
        },
        {
          path: 'tickets/:id(\\d+)',
          redirect: (to) => ({
            name: 'ticket-details',
            params: { ticketCode: formatTicketNumber(Number(to.params.id)) },
            query: to.query,
            hash: to.hash,
          }),
        },
        {
          path: 'tickets/:ticketCode',
          name: 'ticket-details',
          component: () => import('../views/TicketDetailsView.vue'),
        },
        {
          path: 'trash',
          name: 'trash',
          component: () => import('../views/TicketTrashView.vue'),
          meta: { requiresManager: true },
        },
        {
          path: 'account',
          name: 'my-account',
          component: () => import('../views/MyAccountView.vue'),
        },
      ],
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
    },
  ],
})

//Navigation guard for logged out users
router.beforeEach(async (to) => {
  const {
    data: { session },
  } = await supabase.auth.getSession()

  // Redirect logged-out users from protected pages
  if (to.meta.requiresAuth && !session) {
    return '/login'
  }

  if (to.meta.requiresManager && session) {
    const authStore = useAuthStore()
    if (authStore.profile?.id !== session.user.id) {
      await authStore.fetchProfile(session.user.id)
    }

    if (!authStore.isManager) {
      return '/dashboard'
    }
  }

  // Redirect logged-in users away from the login page
  if (to.name === 'login' && session) {
    return '/dashboard'
  }
})

export default router
