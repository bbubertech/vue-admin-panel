<script setup lang="ts">
import DataTable, { type Column } from '@/components/table/DataTable.vue'
import FilterBar from '@/components/table/FilterBar.vue'
import TablePagination from '@/components/table/TablePagination.vue'
import { api, type Page } from '@/lib/api'
import { shortDate } from '@/lib/format'
import type { Customer } from '@/lib/types'
import { debounced, useListQuery } from '@/lib/useListQuery'
import { useRequest } from '@/lib/useRequest'

const { search, filters, page, params } = useListQuery({ sort: 'newest' })
const term = debounced(() => params.value.search)

const list = useRequest(
  (signal) =>
    api<Page<Customer>>('/customers', {
      query: {
        search: term.value,
        page: page.value,
        sort: filters.value.sort === 'name' ? 'name' : undefined,
      },
      signal,
    }),
  [term, page, () => filters.value.sort],
)

const columns: Column<Customer>[] = [
  { key: 'name', label: 'Name', class: 'font-medium' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone', class: 'tabular' },
  { key: 'company', label: 'Company' },
  { key: 'created_at', label: 'Added', align: 'right', value: (c) => shortDate(c.created_at) },
]
</script>

<template>
  <div>
    <div class="mb-6">
      <h1 class="text-2xl font-semibold">Customers</h1>
      <p class="mt-1 text-muted">Everyone your company works with.</p>
    </div>

    <FilterBar
      v-model:search="search"
      v-model:filters="filters"
      search-label="Search by name, email or company"
      :selects="[
        {
          key: 'sort',
          label: 'Sort',
          options: [
            { value: 'newest', label: 'Newest first' },
            { value: 'name', label: 'Name A–Z' },
          ],
        },
      ]"
    />

    <DataTable
      caption="Customers"
      :columns="columns"
      :rows="list.data.value?.data ?? []"
      :loading="list.loading.value"
      :error="list.error.value?.message"
      :empty="
        params.search
          ? `No customers match “${params.search}”.`
          : 'No customers yet. Add one or import a spreadsheet.'
      "
    />
    <TablePagination v-model="page" :meta="list.data.value?.meta ?? null" />
  </div>
</template>
