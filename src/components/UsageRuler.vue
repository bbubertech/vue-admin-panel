<script setup lang="ts">
import { computed } from 'vue'
import { motion } from 'motion-v'

const props = defineProps<{
  label: string
  used: number
  limit: number | null
}>()

const ratio = computed(() => {
  if (props.limit === null || props.limit === 0) return 0
  return Math.min(props.used / props.limit, 1)
})
const nearLimit = computed(() => props.limit !== null && ratio.value >= 0.9)
const ticks = [0, 0.25, 0.5, 0.75, 1]
</script>

<template>
  <figure class="min-w-0">
    <figcaption class="flex items-baseline justify-between gap-4">
      <span class="font-medium">{{ label }}</span>
      <span class="tabular text-muted">
        <span class="text-ink" :class="{ 'text-brick': nearLimit }">{{
          used.toLocaleString()
        }}</span>
        of {{ limit === null ? 'unlimited' : limit.toLocaleString() }}
      </span>
    </figcaption>
    <div
      class="relative mt-3 h-6"
      role="meter"
      :aria-label="`${label} usage`"
      :aria-valuenow="used"
      aria-valuemin="0"
      :aria-valuemax="limit ?? undefined"
    >
      <div class="absolute inset-x-0 top-3 h-px bg-rule" />
      <span
        v-for="tick in ticks"
        :key="tick"
        class="absolute top-1.5 h-3 w-px bg-rule"
        :style="{ left: `${tick * 100}%` }"
      />
      <div class="absolute top-3 h-px bg-ink" :style="{ width: `${ratio * 100}%` }" />
      <motion.span
        v-if="limit !== null"
        class="absolute top-0 -ml-1.5 h-6 w-3"
        :initial="{ left: '0%' }"
        :animate="{ left: `${ratio * 100}%` }"
        :transition="{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }"
      >
        <span class="mx-auto block h-6 w-0.5 rounded-full bg-amber" />
      </motion.span>
    </div>
  </figure>
</template>
