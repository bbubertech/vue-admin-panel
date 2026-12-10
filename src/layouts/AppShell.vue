<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { AnimatePresence, motion } from 'motion-v'
import AppIcon from '@/components/AppIcon.vue'
import RailMeter from '@/components/RailMeter.vue'
import ToastMessage from '@/components/ToastMessage.vue'
import { api } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { navItems } from '@/lib/nav'
import type { PlanOverview } from '@/lib/types'
import { useRequest } from '@/lib/useRequest'
import { useToast } from '@/lib/useToast'

const auth = useAuth()
const toast = useToast()
const route = useRoute()
const router = useRouter()

const drawerOpen = ref(false)

const items = computed(() =>
  navItems.filter((item) => !item.permission || auth.can(item.permission)),
)
const user = computed(() => auth.state.user)
const initials = computed(() =>
  (user.value?.name ?? '?')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join(''),
)

// The rail keeps the plan in view: counts next to the pages and two pocket rulers.
const plan = useRequest((signal) =>
  api<{ data: PlanOverview }>('/billing/plan', { signal }).then((r) => r.data),
)
const counts = computed<Record<string, number | undefined>>(() => {
  const f = plan.data.value?.features ?? {}
  return {
    '/customers': f.customers?.used ?? undefined,
    '/team': f.users?.used ?? undefined,
  }
})
const meters = computed(() => {
  const f = plan.data.value?.features ?? {}
  return [
    { key: 'customers', label: 'Customers' },
    { key: 'users', label: 'Team' },
  ]
    .filter(({ key }) => f[key]?.enabled)
    .map(({ key, label }) => ({ label, used: f[key]?.used ?? 0, limit: f[key]?.limit ?? null }))
})

watch(
  () => route.fullPath,
  () => {
    drawerOpen.value = false
  },
)

function isActive(to: string): boolean {
  return to === '/' ? route.path === '/' : route.path.startsWith(to)
}

async function signOut() {
  await auth.logout()
  await router.replace('/login')
}
</script>

<template>
  <div class="min-h-dvh lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
    <a
      href="#content"
      class="sr-only z-50 rounded-md bg-surface px-3 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
    >
      Skip to content
    </a>

    <!-- Phones: a slim bar with the menu button. -->
    <header
      class="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-rule bg-paper/95 px-4 backdrop-blur lg:hidden"
    >
      <button
        class="rounded-md p-1.5 text-muted hover:bg-surface hover:text-ink"
        aria-label="Open menu"
        @click="drawerOpen = true"
      >
        <AppIcon name="menu" />
      </button>
      <p class="truncate font-display text-lg font-semibold">{{ user?.tenant?.name }}</p>
    </header>

    <AnimatePresence>
      <motion.div
        v-if="drawerOpen"
        class="fixed inset-0 z-30 bg-ink/30 lg:hidden"
        :initial="{ opacity: 0 }"
        :animate="{ opacity: 1 }"
        :exit="{ opacity: 0 }"
        @click="drawerOpen = false"
      />
    </AnimatePresence>

    <nav
      aria-label="Main"
      class="fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-rule bg-paper transition-transform duration-200 lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0"
      :class="drawerOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div class="px-5 pt-5">
        <div class="flex items-center gap-2">
          <svg viewBox="0 0 32 32" class="size-6 shrink-0" aria-hidden="true">
            <rect width="32" height="32" rx="6" fill="#16202a" />
            <path
              d="M7 22h18M7 22v-4M13 22v-6M19 22v-9M25 22v-3"
              stroke="#d99a1e"
              stroke-width="2"
              stroke-linecap="round"
            />
          </svg>
          <span class="text-sm font-semibold">Opsdesk</span>
          <button
            class="ml-auto rounded-md p-1.5 text-muted hover:bg-surface lg:hidden"
            aria-label="Close menu"
            @click="drawerOpen = false"
          >
            <AppIcon name="close" />
          </button>
        </div>
        <p class="mt-5 font-display text-xl leading-tight font-semibold">
          {{ user?.tenant?.name }}
        </p>
        <p v-if="plan.data.value?.plan" class="text-sm text-muted">
          {{ plan.data.value.plan.name }} plan
        </p>
      </div>

      <ul class="mt-6 flex-1 space-y-px px-3">
        <li v-for="item in items" :key="item.to">
          <RouterLink
            :to="item.to"
            class="relative flex h-9 items-center gap-3 rounded-md px-2.5 text-ink/75 transition-colors hover:bg-surface hover:text-ink"
            :class="{ 'bg-surface font-medium text-ink ring-1 ring-rule': isActive(item.to) }"
            :aria-current="isActive(item.to) ? 'page' : undefined"
          >
            <!-- The current page carries the same amber marker as the usage rulers. -->
            <span
              v-if="isActive(item.to)"
              class="absolute top-1.5 bottom-1.5 -left-3 w-0.5 rounded-full bg-amber"
              aria-hidden="true"
            />
            <AppIcon :name="item.icon" class="text-muted" />
            <span class="flex-1">{{ item.label }}</span>
            <span v-if="counts[item.to] !== undefined" class="tabular text-xs text-muted">
              {{ counts[item.to]?.toLocaleString() }}
            </span>
          </RouterLink>
        </li>
      </ul>

      <div v-if="meters.length" class="mx-5 space-y-3 border-t border-rule py-4">
        <RailMeter v-for="m in meters" :key="m.label" v-bind="m" />
      </div>

      <div class="flex items-center gap-2.5 border-t border-rule px-5 py-3.5">
        <span
          class="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-xs font-semibold text-paper"
          aria-hidden="true"
        >
          {{ initials }}
        </span>
        <span class="min-w-0 flex-1">
          <span class="block truncate text-sm leading-tight font-medium">{{ user?.name }}</span>
          <span class="block truncate text-xs leading-tight text-muted">{{
            user?.role?.name
          }}</span>
        </span>
        <button
          class="rounded-md p-1.5 text-muted hover:bg-surface hover:text-ink"
          aria-label="Sign out"
          title="Sign out"
          @click="signOut"
        >
          <AppIcon name="logout" />
        </button>
      </div>
    </nav>

    <main
      id="content"
      class="mx-auto w-full max-w-[1160px] px-4 pt-8 pb-16 sm:px-8 lg:px-12 lg:pt-12"
    >
      <RouterView />
    </main>
    <ToastMessage :message="toast.message.value" />
  </div>
</template>
