<script setup lang="ts">
import { nextTick, ref, useId, watch } from 'vue'
import { AnimatePresence, motion } from 'motion-v'
import AppIcon from './AppIcon.vue'

const props = defineProps<{ open: boolean; title: string }>()
const emit = defineEmits<{ close: [] }>()
const panel = ref<HTMLElement | null>(null)
const titleId = useId()
let opener: HTMLElement | null = null

watch(
  () => props.open,
  async (open) => {
    if (open) {
      opener = document.activeElement as HTMLElement | null
      await nextTick()
      panel.value?.querySelector<HTMLElement>('input, select, textarea, button')?.focus()
    } else {
      opener?.focus()
    }
  },
)

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') emit('close')
  if (event.key !== 'Tab' || !panel.value) return
  const focusable = panel.value.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), input, select, textarea',
  )
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last?.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first?.focus()
  }
}
</script>

<template>
  <Teleport to="body">
    <AnimatePresence>
      <motion.div
        v-if="open"
        key="backdrop"
        class="fixed inset-0 z-40 bg-ink/30"
        :initial="{ opacity: 0 }"
        :animate="{ opacity: 1 }"
        :exit="{ opacity: 0 }"
        @click="emit('close')"
      />
      <motion.section
        v-if="open"
        key="panel"
        ref="panel"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        class="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-rule bg-surface shadow-[-12px_0_32px_-16px_rgb(22_32_42/0.3)]"
        :initial="{ x: 40, opacity: 0 }"
        :animate="{ x: 0, opacity: 1 }"
        :exit="{ x: 40, opacity: 0 }"
        :transition="{ duration: 0.18, ease: 'easeOut' }"
        @keydown="onKeydown"
      >
        <header class="flex h-14 items-center justify-between border-b border-rule px-5">
          <h2 :id="titleId" class="font-semibold">{{ title }}</h2>
          <button
            class="rounded-md p-1.5 text-muted hover:bg-paper hover:text-ink"
            aria-label="Close"
            @click="emit('close')"
          >
            <AppIcon name="close" />
          </button>
        </header>
        <div class="flex-1 overflow-y-auto px-5 py-6">
          <slot />
        </div>
      </motion.section>
    </AnimatePresence>
  </Teleport>
</template>
