<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AppButton from '@/components/AppButton.vue'
import SchemaForm, { type Field } from '@/components/form/SchemaForm.vue'
import SidePanel from '@/components/SidePanel.vue'
import { api, ApiError } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import type { Customer } from '@/lib/types'

const props = defineProps<{ open: boolean; customer: Customer | null }>()
const emit = defineEmits<{ close: []; saved: [message: string] }>()

const auth = useAuth()
const busy = ref(false)
const error = ref<ApiError | null>(null)
const dirty = ref(false)
const confirmingDelete = ref(false)

const fields: Field[] = [
  { name: 'name', label: 'Name', required: true, autocomplete: 'off' },
  { name: 'email', label: 'Email', type: 'email', autocomplete: 'off' },
  { name: 'phone', label: 'Phone', type: 'tel', autocomplete: 'off' },
  { name: 'company', label: 'Company' },
  { name: 'notes', label: 'Notes', type: 'textarea' },
]

const initial = computed(() => ({
  name: props.customer?.name ?? '',
  email: props.customer?.email ?? '',
  phone: props.customer?.phone ?? '',
  company: props.customer?.company ?? '',
  notes: props.customer?.notes ?? '',
}))

watch(
  () => props.open,
  () => {
    error.value = null
    confirmingDelete.value = false
  },
)

function close() {
  if (dirty.value && !window.confirm('Discard your changes?')) return
  emit('close')
}

async function save(values: Record<string, string>) {
  busy.value = true
  error.value = null
  try {
    if (props.customer) {
      await api(`/customers/${props.customer.id}`, { method: 'PATCH', body: values })
      emit('saved', `Saved ${values.name}.`)
    } else {
      await api('/customers', { method: 'POST', body: values })
      emit('saved', `Added ${values.name}.`)
    }
    dirty.value = false
  } catch (e) {
    error.value = e instanceof ApiError ? e : new ApiError(0, 'Could not reach the server.')
  } finally {
    busy.value = false
  }
}

async function remove() {
  if (!props.customer) return
  busy.value = true
  try {
    await api(`/customers/${props.customer.id}`, { method: 'DELETE' })
    dirty.value = false
    emit('saved', `Deleted ${props.customer.name}.`)
  } catch (e) {
    error.value = e instanceof ApiError ? e : new ApiError(0, 'Could not reach the server.')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <SidePanel :open="open" :title="customer ? 'Edit customer' : 'Add customer'" @close="close">
    <SchemaForm
      :fields="fields"
      :initial="initial"
      :submit-label="customer ? 'Save changes' : 'Add customer'"
      :busy="busy"
      :error="error"
      @submit="save"
      @dirty="dirty = $event"
    >
      <template #actions>
        <AppButton variant="quiet" @click="close">Cancel</AppButton>
      </template>
    </SchemaForm>

    <div v-if="customer && auth.can('customers.delete')" class="mt-10 border-t border-rule pt-6">
      <template v-if="!confirmingDelete">
        <AppButton variant="quiet" class="text-brick!" @click="confirmingDelete = true">
          Delete customer
        </AppButton>
      </template>
      <div v-else role="alertdialog" aria-label="Confirm delete" class="space-y-3">
        <p>
          Delete <strong>{{ customer.name }}</strong>? This cannot be undone, but the audit log
          keeps a record of it.
        </p>
        <div class="flex gap-3">
          <AppButton variant="danger" :loading="busy" @click="remove">Delete customer</AppButton>
          <AppButton variant="quiet" @click="confirmingDelete = false">Keep</AppButton>
        </div>
      </div>
    </div>
  </SidePanel>
</template>
