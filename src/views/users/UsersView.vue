<script setup lang="ts">
import { computed, ref } from 'vue'
import AppButton from '@/components/AppButton.vue'
import DataTable, { type Column } from '@/components/table/DataTable.vue'
import FilterBar from '@/components/table/FilterBar.vue'
import TablePagination from '@/components/table/TablePagination.vue'
import { api, type Page } from '@/lib/api'
import { useAuth, type Role, type User } from '@/lib/auth'
import { shortDate } from '@/lib/format'
import { debounced, useListQuery } from '@/lib/useListQuery'
import { useRequest } from '@/lib/useRequest'
import { useToast } from '@/lib/useToast'
import MemberPanel from './MemberPanel.vue'

type Member = User & { created_at: string }

const { search, filters, page, params } = useListQuery({ role_id: '' })
const term = debounced(() => params.value.search)

const roles = useRequest((signal) =>
  api<{ data: Role[] }>('/roles', { signal }).then((r) => r.data),
)
const list = useRequest(
  (signal) =>
    api<Page<Member>>('/users', {
      query: { search: term.value, page: page.value, role_id: filters.value.role_id },
      signal,
    }),
  [term, page, () => filters.value.role_id],
)

const roleOptions = computed(() => [
  { value: '', label: 'All roles' },
  ...(roles.data.value ?? []).map((r) => ({ value: String(r.id), label: r.name })),
])

const auth = useAuth()
const toast = useToast()
const panelOpen = ref(false)
const editing = ref<Member | null>(null)

function openPanel(member: Member | null) {
  if (!auth.can('users.manage')) return
  editing.value = member
  panelOpen.value = true
}

function onSaved(message: string) {
  panelOpen.value = false
  toast.show(message)
  void list.reload()
}

const columns: Column<Member>[] = [
  { key: 'name', label: 'Name', class: 'font-medium' },
  { key: 'email', label: 'Email' },
  { key: 'role', label: 'Role', value: (u) => u.role?.name },
  { key: 'created_at', label: 'Joined', align: 'right', value: (u) => shortDate(u.created_at) },
]
</script>

<template>
  <div>
    <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight">Team</h1>
        <p class="mt-1 text-muted">People who can sign in to your company account.</p>
      </div>
      <AppButton v-if="auth.can('users.manage')" variant="primary" @click="openPanel(null)">
        Add member
      </AppButton>
    </div>

    <FilterBar
      v-model:search="search"
      v-model:filters="filters"
      search-label="Search by name or email"
      :selects="[{ key: 'role_id', label: 'Role', options: roleOptions }]"
    />

    <DataTable
      caption="Team members"
      :columns="columns"
      :rows="list.data.value?.data ?? []"
      :loading="list.loading.value"
      :error="list.error.value?.message"
      empty="Nobody matches these filters."
      :class="{ '[&_tbody_tr]:cursor-pointer': auth.can('users.manage') }"
      @select="openPanel"
    >
      <template #cell-role="{ row }">
        <span
          class="rounded-sm px-1.5 py-0.5 text-sm"
          :class="row.role?.slug === 'owner' ? 'bg-pine-soft text-pine' : 'text-muted'"
        >
          {{ row.role?.name }}
        </span>
      </template>
    </DataTable>
    <TablePagination v-model="page" :meta="list.data.value?.meta ?? null" />
    <MemberPanel
      :open="panelOpen"
      :member="editing"
      :roles="roles.data.value ?? []"
      @close="panelOpen = false"
      @saved="onSaved"
    />
  </div>
</template>
