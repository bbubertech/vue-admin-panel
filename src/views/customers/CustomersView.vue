<script setup lang="ts">
import { ref } from 'vue'
import AppButton from '@/components/AppButton.vue'
import DataTable, { type Column } from '@/components/table/DataTable.vue'
import FilterBar from '@/components/table/FilterBar.vue'
import TablePagination from '@/components/table/TablePagination.vue'
import { api, type Page } from '@/lib/api'
import { shortDate } from '@/lib/format'
import type { Customer } from '@/lib/types'
import { debounced, useListQuery } from '@/lib/useListQuery'
import { useAuth } from '@/lib/auth'
import { useRequest } from '@/lib/useRequest'
import { useToast } from '@/lib/useToast'
import CustomerPanel from './CustomerPanel.vue'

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

const auth = useAuth()
const toast = useToast()
const panelOpen = ref(false)
const editing = ref<Customer | null>(null)

function openPanel(customer: Customer | null) {
  if (customer && !auth.can('customers.update')) return
  editing.value = customer
  panelOpen.value = true
}

function onSaved(message: string) {
  panelOpen.value = false
  toast.show(message)
  void list.reload()
}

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
    <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight">Customers</h1>
        <p class="mt-1 text-muted">Everyone your company works with.</p>
      </div>
      <AppButton v-if="auth.can('customers.create')" variant="primary" @click="openPanel(null)">
        Add customer
      </AppButton>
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
      :class="{ '[&_tbody_tr]:cursor-pointer': auth.can('customers.update') }"
      @select="openPanel"
    />
    <TablePagination v-model="page" :meta="list.data.value?.meta ?? null" />
    <CustomerPanel
      :open="panelOpen"
      :customer="editing"
      @close="panelOpen = false"
      @saved="onSaved"
    />
  </div>
</template>
