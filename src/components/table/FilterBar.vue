<script setup lang="ts">
import { useId } from 'vue'

export interface SelectFilter {
  key: string
  label: string
  options: { value: string; label: string }[]
}

defineProps<{ searchLabel: string; selects?: SelectFilter[] }>()

const search = defineModel<string>('search', { default: '' })
const filters = defineModel<Record<string, string>>('filters', { default: () => ({}) })
const id = useId()
</script>

<template>
  <div class="mb-3 flex flex-wrap items-end gap-3" role="search">
    <div class="min-w-56 flex-1 sm:max-w-80">
      <label :for="id" class="sr-only">{{ searchLabel }}</label>
      <input
        :id="id"
        v-model="search"
        type="search"
        :placeholder="searchLabel"
        class="h-9 w-full rounded-md border border-rule bg-surface px-3 outline-none placeholder:text-muted hover:border-muted focus:border-pine"
      />
    </div>
    <label v-for="select in selects" :key="select.key" class="flex items-center gap-2 text-sm">
      <span class="text-muted">{{ select.label }}</span>
      <select
        v-model="filters[select.key]"
        class="h-9 rounded-md border border-rule bg-surface pr-8 pl-3 hover:border-muted focus:border-pine"
      >
        <option v-for="option in select.options" :key="option.value" :value="option.value">
          {{ option.label }}
        </option>
      </select>
    </label>
    <slot />
  </div>
</template>
