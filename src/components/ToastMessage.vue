<script setup lang="ts">
import { AnimatePresence, motion } from 'motion-v'

defineProps<{ message: string | null }>()
</script>

<template>
  <div aria-live="polite" class="pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2">
    <AnimatePresence>
      <motion.p
        v-if="message"
        :key="message"
        class="rounded-md bg-ink px-4 py-2.5 text-sm text-white shadow-lg"
        :initial="{ opacity: 0, y: 8 }"
        :animate="{ opacity: 1, y: 0 }"
        :exit="{ opacity: 0, y: 8 }"
        :transition="{ duration: 0.15 }"
      >
        {{ message }}
      </motion.p>
    </AnimatePresence>
  </div>
</template>
