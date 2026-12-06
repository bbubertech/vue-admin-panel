<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  meta: { current_page: number; last_page: number; per_page: number; total: number } | null
}>()
const page = defineModel<number>({ required: true })

const range = computed(() => {
  if (!props.meta || props.meta.total === 0) return null
  const from = (props.meta.current_page - 1) * props.meta.per_page + 1
  const to = Math.min(props.meta.current_page * props.meta.per_page, props.meta.total)
  return { from, to, total: props.meta.total }
})
</script>

<template>
  <nav
    v-if="meta && range"
    aria-label="Pagination"
    class="mt-3 flex items-center justify-between gap-4 text-sm text-muted"
  >
    <p class="tabular">{{ range.from }}–{{ range.to }} of {{ range.total.toLocaleString() }}</p>
    <div class="flex items-center gap-1">
      <button
        class="h-8 rounded-md px-3 hover:bg-surface hover:text-ink disabled:opacity-40"
        :disabled="page <= 1"
        @click="page -= 1"
      >
        Previous
      </button>
      <span class="tabular px-2">Page {{ meta.current_page }} of {{ meta.last_page }}</span>
      <button
        class="h-8 rounded-md px-3 hover:bg-surface hover:text-ink disabled:opacity-40"
        :disabled="page >= meta.last_page"
        @click="page += 1"
      >
        Next
      </button>
    </div>
  </nav>
</template>
