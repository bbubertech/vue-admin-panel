<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import AppButton from '@/components/AppButton.vue'
import type { ApiError } from '@/lib/api'

export interface Field {
  name: string
  label: string
  type?: 'text' | 'email' | 'tel' | 'password' | 'textarea' | 'select'
  options?: { value: string; label: string }[]
  required?: boolean
  hint?: string
  autocomplete?: string
}

const props = defineProps<{
  fields: Field[]
  initial: Record<string, string>
  submitLabel: string
  busy?: boolean
  error?: ApiError | null
}>()

const emit = defineEmits<{ submit: [values: Record<string, string>]; dirty: [dirty: boolean] }>()

const values = ref<Record<string, string>>({ ...props.initial })
const base = useId()

watch(
  () => props.initial,
  (next) => (values.value = { ...next }),
)

const dirty = computed(() =>
  props.fields.some((f) => (values.value[f.name] ?? '') !== (props.initial[f.name] ?? '')),
)
watch(dirty, (value) => emit('dirty', value))

const generalError = computed(() =>
  props.error && !props.fields.some((f) => props.error?.field(f.name)) ? props.error.message : null,
)

const inputClass =
  'mt-1.5 block w-full rounded-md border bg-surface px-3 text-base outline-none hover:border-muted focus:border-pine'
</script>

<template>
  <form class="space-y-5" novalidate @submit.prevent="emit('submit', { ...values })">
    <p
      v-if="generalError"
      role="alert"
      class="rounded-md bg-brick-soft px-3 py-2 text-sm text-brick"
    >
      {{ generalError }}
    </p>

    <div v-for="field in fields" :key="field.name">
      <label :for="`${base}-${field.name}`" class="block text-sm font-medium">
        {{ field.label }}
        <span v-if="!field.required" class="font-normal text-muted">(optional)</span>
      </label>
      <textarea
        v-if="field.type === 'textarea'"
        :id="`${base}-${field.name}`"
        v-model="values[field.name]"
        rows="4"
        :class="[inputClass, 'py-2', error?.field(field.name) ? 'border-brick' : 'border-rule']"
        :aria-invalid="error?.field(field.name) ? 'true' : undefined"
      />
      <select
        v-else-if="field.type === 'select'"
        :id="`${base}-${field.name}`"
        v-model="values[field.name]"
        :class="[inputClass, 'h-9', error?.field(field.name) ? 'border-brick' : 'border-rule']"
        :aria-invalid="error?.field(field.name) ? 'true' : undefined"
      >
        <option v-for="option in field.options" :key="option.value" :value="option.value">
          {{ option.label }}
        </option>
      </select>
      <input
        v-else
        :id="`${base}-${field.name}`"
        v-model="values[field.name]"
        :type="field.type ?? 'text'"
        :required="field.required"
        :autocomplete="field.autocomplete"
        :class="[inputClass, 'h-9', error?.field(field.name) ? 'border-brick' : 'border-rule']"
        :aria-invalid="error?.field(field.name) ? 'true' : undefined"
        :aria-describedby="`${base}-${field.name}-note`"
      />
      <p
        v-if="error?.field(field.name)"
        :id="`${base}-${field.name}-note`"
        class="mt-1 text-sm text-brick"
      >
        {{ error.field(field.name) }}
      </p>
      <p v-else-if="field.hint" :id="`${base}-${field.name}-note`" class="mt-1 text-sm text-muted">
        {{ field.hint }}
      </p>
    </div>

    <div class="flex items-center gap-3 pt-2">
      <AppButton type="submit" variant="primary" :loading="busy" :disabled="!dirty">
        {{ submitLabel }}
      </AppButton>
      <slot name="actions" />
    </div>
  </form>
</template>
