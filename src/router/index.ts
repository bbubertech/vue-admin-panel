import { createRouter, createWebHistory } from 'vue-router'
import { useAuth } from '@/lib/auth'

declare module 'vue-router' {
  interface RouteMeta {
    guest?: boolean
    public?: boolean
  }
}

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/auth/LoginView.vue'),
      meta: { guest: true },
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/views/auth/RegisterView.vue'),
      meta: { guest: true },
    },
    {
      path: '/',
      component: () => import('@/layouts/AppShell.vue'),
      children: [
        {
          path: '',
          name: 'home',
          component: () => import('@/views/dashboard/DashboardView.vue'),
        },
        {
          path: 'customers',
          name: 'customers',
          component: () => import('@/views/customers/CustomersView.vue'),
        },
        { path: 'team', name: 'team', component: () => import('@/views/users/UsersView.vue') },
        {
          path: 'audit-log',
          name: 'audit-log',
          component: () => import('@/views/audit/AuditLogView.vue'),
        },
        {
          path: 'imports',
          name: 'imports',
          component: () => import('@/views/imports/ImportsView.vue'),
        },
        { path: 'plan', name: 'plan', component: () => import('@/views/plan/PlanView.vue') },
      ],
    },
    {
      path: '/styleguide',
      name: 'styleguide',
      component: () => import('@/views/StyleGuide.vue'),
      meta: { public: true },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/NotFound.vue'),
      meta: { public: true },
    },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuth()

  if (to.meta.public) return true

  if (to.meta.guest) {
    return auth.isAuthenticated.value ? { name: 'home' } : true
  }

  if (!auth.isAuthenticated.value) {
    return { name: 'login', query: to.fullPath !== '/' ? { redirect: to.fullPath } : {} }
  }

  if (!auth.state.user && !(await auth.loadUser())) {
    return { name: 'login' }
  }

  return true
})
