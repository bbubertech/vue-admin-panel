<script setup lang="ts">
import { ref } from 'vue'
import FilterBar from '@/components/table/FilterBar.vue'
import TablePagination from '@/components/table/TablePagination.vue'
import { api, type Page } from '@/lib/api'
import { timeAgo } from '@/lib/format'
import type { AuditEntry } from '@/lib/types'
import { useListQuery } from '@/lib/useListQuery'
import { useRequest } from '@/lib/useRequest'

const { filters, page } = useListQuery({ event: '', subject_type: '' })

const list = useRequest(
  (signal) =>
    api<Page<AuditEntry>>('/audit-logs', {
      query: {
        page: page.value,
        event: filters.value.event,
        subject_type: filters.value.subject_type,
      },
      signal,
    }),
  [page, () => filters.value.event, () => filters.value.subject_type],
)

const open = ref<number | null>(null)
const verbs = { created: 'Added', updated: 'Changed', deleted: 'Removed' } as const

function fields(entry: AuditEntry): { name: string; before: unknown; after: unknown }[] {
  const keys = new Set([
    ...Object.keys(entry.old_values ?? {}),
    ...Object.keys(entry.new_values ?? {}),
  ])
  return [...keys].map((name) => ({
    name,
    before: entry.old_values?.[name],
    after: entry.new_values?.[name],
  }))
}

function show(value: unknown): string {
  return value === null || value === undefined || value === '' ? '—' : String(value)
}
</script>

<template>
  <div>
    <div class="mb-6">
      <h1 class="text-2xl font-semibold tracking-tight">Audit log</h1>
      <p class="mt-1 text-muted">Who changed what, and when. Entries cannot be edited.</p>
    </div>

    <FilterBar
      v-model:filters="filters"
      search-label="Search"
      class="[&>div:first-child]:hidden"
      :selects="[
        {
          key: 'event',
          label: 'Change',
          options: [
            { value: '', label: 'All' },
            { value: 'created', label: 'Added' },
            { value: 'updated', label: 'Changed' },
            { value: 'deleted', label: 'Removed' },
          ],
        },
        {
          key: 'subject_type',
          label: 'Record',
          options: [
            { value: '', label: 'All' },
            { value: 'customer', label: 'Customers' },
            { value: 'user', label: 'Users' },
            { value: 'role', label: 'Roles' },
          ],
        },
      ]"
    />

    <div
      class="rounded-md border border-rule bg-surface"
      :aria-busy="list.loading.value || undefined"
    >
      <p v-if="list.error.value" role="alert" class="px-4 py-10 text-brick">
        {{ list.error.value.message }}
      </p>
      <p v-else-if="list.data.value?.data.length === 0" class="px-4 py-10 text-muted">
        No entries match these filters.
      </p>
      <ol v-else class="divide-y divide-rule">
        <li v-for="entry in list.data.value?.data ?? []" :key="entry.id">
          <button
            class="flex w-full flex-wrap items-baseline gap-x-4 gap-y-1 px-4 py-3 text-left hover:bg-paper/70"
            :aria-expanded="open === entry.id"
            @click="open = open === entry.id ? null : entry.id"
          >
            <span class="w-20 shrink-0 text-sm text-muted">{{ verbs[entry.event] }}</span>
            <span class="font-medium">{{ entry.subject.type }} #{{ entry.subject.id }}</span>
            <span class="text-muted">by {{ entry.user?.name ?? 'the system' }}</span>
            <time :datetime="entry.created_at" class="ml-auto text-sm text-muted">
              {{ timeAgo(entry.created_at) }}
            </time>
          </button>
          <table v-if="open === entry.id" class="mx-4 mb-4 w-[calc(100%-2rem)] text-sm">
            <thead>
              <tr class="text-left text-muted">
                <th class="py-1 pr-4 font-medium">Field</th>
                <th class="py-1 pr-4 font-medium">Before</th>
                <th class="py-1 font-medium">After</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="f in fields(entry)" :key="f.name" class="border-t border-rule">
                <td class="py-1.5 pr-4 font-medium">{{ f.name }}</td>
                <td class="py-1.5 pr-4 text-muted line-through decoration-brick/50">
                  {{ show(f.before) }}
                </td>
                <td class="py-1.5">{{ show(f.after) }}</td>
              </tr>
            </tbody>
          </table>
        </li>
      </ol>
    </div>
    <TablePagination v-model="page" :meta="list.data.value?.meta ?? null" />
  </div>
</template>
