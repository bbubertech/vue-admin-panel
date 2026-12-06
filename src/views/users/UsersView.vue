<script setup lang="ts">
import { computed } from 'vue'
import DataTable, { type Column } from '@/components/table/DataTable.vue'
import FilterBar from '@/components/table/FilterBar.vue'
import TablePagination from '@/components/table/TablePagination.vue'
import { api, type Page } from '@/lib/api'
import type { Role, User } from '@/lib/auth'
import { shortDate } from '@/lib/format'
import { debounced, useListQuery } from '@/lib/useListQuery'
import { useRequest } from '@/lib/useRequest'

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

const columns: Column<Member>[] = [
  { key: 'name', label: 'Name', class: 'font-medium' },
  { key: 'email', label: 'Email' },
  { key: 'role', label: 'Role', value: (u) => u.role?.name },
  { key: 'created_at', label: 'Joined', align: 'right', value: (u) => shortDate(u.created_at) },
]
</script>

<template>
  <div>
    <div class="mb-6">
      <h1 class="text-2xl font-semibold">Team</h1>
      <p class="mt-1 text-muted">People who can sign in to your company account.</p>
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
  </div>
</template>
