<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AppButton from '@/components/AppButton.vue'
import SchemaForm, { type Field } from '@/components/form/SchemaForm.vue'
import SidePanel from '@/components/SidePanel.vue'
import { api, ApiError } from '@/lib/api'
import type { Role, User } from '@/lib/auth'

const props = defineProps<{ open: boolean; member: User | null; roles: Role[] }>()
const emit = defineEmits<{ close: []; saved: [message: string] }>()

const busy = ref(false)
const error = ref<ApiError | null>(null)

watch(
  () => props.open,
  () => (error.value = null),
)

const roleField = computed<Field>(() => ({
  name: 'role_id',
  label: 'Role',
  type: 'select',
  required: true,
  options: props.roles.map((r) => ({ value: String(r.id), label: r.name })),
  hint: 'Owners can do everything, admins manage the team, members work with customers.',
}))

const fields = computed<Field[]>(() =>
  props.member
    ? [roleField.value]
    : [
        { name: 'name', label: 'Name', required: true, autocomplete: 'off' },
        { name: 'email', label: 'Email', type: 'email', required: true, autocomplete: 'off' },
        {
          name: 'password',
          label: 'Temporary password',
          type: 'password',
          required: true,
          autocomplete: 'new-password',
          hint: 'Share it with them privately. At least 8 characters.',
        },
        roleField.value,
      ],
)

const initial = computed((): Record<string, string> => {
  const member = props.roles.find((r) => r.slug === 'member')
  return props.member
    ? { role_id: String(props.member.role?.id ?? '') }
    : { name: '', email: '', password: '', role_id: String(member?.id ?? '') }
})

async function save(values: Record<string, string>) {
  busy.value = true
  error.value = null
  try {
    const body = { ...values, role_id: Number(values.role_id) }
    if (props.member) {
      await api(`/users/${props.member.id}`, { method: 'PATCH', body })
      emit('saved', `Updated the role of ${props.member.name}.`)
    } else {
      await api('/users', { method: 'POST', body })
      emit('saved', `Added ${values.name} to the team.`)
    }
  } catch (e) {
    error.value = e instanceof ApiError ? e : new ApiError(0, 'Could not reach the server.')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <SidePanel
    :open="open"
    :title="member ? `Role of ${member.name}` : 'Add a team member'"
    @close="emit('close')"
  >
    <SchemaForm
      :fields="fields"
      :initial="initial"
      :submit-label="member ? 'Save role' : 'Add member'"
      :busy="busy"
      :error="error"
      @submit="save"
    >
      <template #actions>
        <AppButton variant="quiet" @click="emit('close')">Cancel</AppButton>
      </template>
    </SchemaForm>
  </SidePanel>
</template>
