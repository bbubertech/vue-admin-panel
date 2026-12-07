<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { AnimatePresence, motion } from 'motion-v'
import AppIcon from '@/components/AppIcon.vue'
import { useAuth } from '@/lib/auth'
import { navItems } from '@/lib/nav'
import { useToast } from '@/lib/useToast'
import ToastMessage from '@/components/ToastMessage.vue'

const auth = useAuth()
const toast = useToast()
const route = useRoute()
const router = useRouter()

const collapsed = ref(false)
const drawerOpen = ref(false)
const menuOpen = ref(false)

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

watch(
  () => route.fullPath,
  () => {
    drawerOpen.value = false
    menuOpen.value = false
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
  <div class="min-h-dvh lg:flex">
    <a
      href="#content"
      class="sr-only z-50 rounded-md bg-surface px-3 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
    >
      Skip to content
    </a>

    <AnimatePresence>
      <motion.div
        v-if="drawerOpen"
        class="fixed inset-0 z-30 bg-ink/40 lg:hidden"
        :initial="{ opacity: 0 }"
        :animate="{ opacity: 1 }"
        :exit="{ opacity: 0 }"
        @click="drawerOpen = false"
      />
    </AnimatePresence>

    <nav
      aria-label="Main"
      class="fixed inset-y-0 left-0 z-40 flex flex-col bg-ink text-white/75 transition-[width,transform] duration-200 lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0"
      :class="[
        collapsed ? 'lg:w-16' : 'lg:w-58',
        drawerOpen ? 'w-64 translate-x-0' : 'w-64 -translate-x-full',
      ]"
    >
      <div class="flex h-14 items-center gap-2.5 px-4">
        <svg viewBox="0 0 32 32" class="size-7 shrink-0" aria-hidden="true">
          <rect width="32" height="32" rx="6" fill="#ffffff14" />
          <path
            d="M7 22h18M7 22v-4M13 22v-6M19 22v-9M25 22v-3"
            stroke="#d99a1e"
            stroke-width="2"
            stroke-linecap="round"
          />
        </svg>
        <span v-if="!collapsed" class="text-base font-semibold text-white">Opsdesk</span>
        <button
          class="ml-auto rounded-md p-1.5 hover:bg-white/10 lg:hidden"
          aria-label="Close menu"
          @click="drawerOpen = false"
        >
          <AppIcon name="close" />
        </button>
      </div>

      <ul class="mt-4 flex-1 space-y-0.5 px-2">
        <li v-for="item in items" :key="item.to">
          <RouterLink
            :to="item.to"
            class="relative flex h-9 items-center gap-3 rounded-md px-3 transition-colors hover:bg-white/8 hover:text-white"
            :class="{ 'bg-white/10 text-white': isActive(item.to) }"
            :aria-current="isActive(item.to) ? 'page' : undefined"
            :title="collapsed ? item.label : undefined"
          >
            <span
              v-if="isActive(item.to)"
              class="absolute top-2 bottom-2 -left-2 w-0.5 rounded-full bg-amber"
              aria-hidden="true"
            />
            <AppIcon :name="item.icon" />
            <span v-if="!collapsed">{{ item.label }}</span>
          </RouterLink>
        </li>
      </ul>

      <button
        class="m-2 hidden h-9 items-center gap-3 rounded-md px-3 text-sm hover:bg-white/8 hover:text-white lg:flex"
        :aria-label="collapsed ? 'Expand menu' : 'Collapse menu'"
        @click="collapsed = !collapsed"
      >
        <AppIcon name="collapse" :class="{ 'rotate-180': collapsed }" />
        <span v-if="!collapsed">Collapse</span>
      </button>
    </nav>

    <div class="min-w-0 flex-1">
      <header
        class="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-rule bg-paper/95 px-4 backdrop-blur sm:px-6"
      >
        <button
          class="rounded-md p-1.5 text-muted hover:bg-surface hover:text-ink lg:hidden"
          aria-label="Open menu"
          @click="drawerOpen = true"
        >
          <AppIcon name="menu" />
        </button>
        <p class="truncate font-medium">{{ user?.tenant?.name }}</p>

        <div class="relative ml-auto">
          <button
            class="flex items-center gap-2.5 rounded-md py-1 pr-2 pl-1 hover:bg-surface"
            :aria-expanded="menuOpen"
            aria-haspopup="menu"
            @click="menuOpen = !menuOpen"
          >
            <span
              class="grid size-7 place-items-center rounded-full bg-pine-soft text-xs font-semibold text-pine"
              aria-hidden="true"
            >
              {{ initials }}
            </span>
            <span class="hidden text-left sm:block">
              <span class="block text-sm leading-tight font-medium">{{ user?.name }}</span>
              <span class="block text-xs leading-tight text-muted">{{ user?.role?.name }}</span>
            </span>
          </button>
          <AnimatePresence>
            <motion.div
              v-if="menuOpen"
              role="menu"
              class="absolute right-0 mt-1 w-56 rounded-md border border-rule bg-surface py-1 shadow-[0_8px_24px_-12px_rgb(22_32_42/0.25)]"
              :initial="{ opacity: 0, y: -4 }"
              :animate="{ opacity: 1, y: 0 }"
              :exit="{ opacity: 0, y: -4 }"
              :transition="{ duration: 0.12 }"
            >
              <p class="border-b border-rule px-3 pt-1.5 pb-2 text-sm text-muted">
                {{ user?.email }}
              </p>
              <button
                role="menuitem"
                class="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-paper"
                @click="signOut"
              >
                <AppIcon name="logout" />
                Sign out
              </button>
            </motion.div>
          </AnimatePresence>
        </div>
      </header>

      <main id="content" class="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-10">
        <RouterView />
      </main>
    </div>
    <ToastMessage :message="toast.message.value" />
  </div>
</template>
