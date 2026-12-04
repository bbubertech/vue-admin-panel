<script setup lang="ts">
import { useId } from 'vue'

defineProps<{
  label: string
  type?: string
  autocomplete?: string
  error?: string
  hint?: string
  required?: boolean
}>()

const model = defineModel<string>({ default: '' })
const id = useId()
</script>

<template>
  <div>
    <label :for="id" class="block text-sm font-medium">{{ label }}</label>
    <input
      :id="id"
      v-model="model"
      :type="type ?? 'text'"
      :autocomplete="autocomplete"
      :required="required"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="error || hint ? `${id}-note` : undefined"
      class="mt-1.5 block h-9 w-full rounded-md border bg-surface px-3 text-base transition-colors outline-none placeholder:text-muted/70 focus:border-pine focus-visible:outline-amber"
      :class="error ? 'border-brick' : 'border-rule hover:border-muted'"
    />
    <p v-if="error" :id="`${id}-note`" class="mt-1 text-sm text-brick">{{ error }}</p>
    <p v-else-if="hint" :id="`${id}-note`" class="mt-1 text-sm text-muted">{{ hint }}</p>
  </div>
</template>
