<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ label: string; used: number; limit: number | null }>()

const ratio = computed(() =>
  props.limit ? Math.min(props.used / props.limit, 1) : props.limit === null ? 0 : 1,
)
</script>

<template>
  <!-- A pocket version of the usage ruler for the side rail. -->
  <div class="text-xs">
    <div class="flex items-baseline justify-between gap-2">
      <span class="text-muted">{{ label }}</span>
      <span class="tabular">
        {{ used.toLocaleString() }}
        <span class="text-muted">/ {{ limit === null ? '∞' : limit.toLocaleString() }}</span>
      </span>
    </div>
    <div class="relative mt-1.5 h-2" aria-hidden="true">
      <div class="absolute inset-x-0 top-1 h-px bg-rule" />
      <span
        v-for="t in [0, 0.5, 1]"
        :key="t"
        class="absolute top-0 h-2 w-px bg-rule"
        :style="{ left: `${t * 100}%` }"
      />
      <div class="absolute top-1 h-px bg-ink" :style="{ width: `${ratio * 100}%` }" />
      <span
        v-if="limit !== null"
        class="absolute -top-0.5 -ml-px h-3 w-0.5 rounded-full bg-amber"
        :style="{ left: `${ratio * 100}%` }"
      />
    </div>
  </div>
</template>
