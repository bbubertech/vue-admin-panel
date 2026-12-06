<script setup lang="ts" generic="Row extends { id: number }">
export interface Column<R> {
  key: string
  label: string
  align?: 'left' | 'right'
  class?: string
  value?: (row: R) => string | number | null | undefined
}

defineProps<{
  columns: Column<Row>[]
  rows: Row[]
  loading?: boolean
  error?: string | null
  empty: string
  caption: string
}>()

defineEmits<{ select: [row: Row] }>()

function cell(column: Column<Row>, row: Row): string {
  const value = column.value ? column.value(row) : (row as Record<string, unknown>)[column.key]
  return value === null || value === undefined || value === '' ? '—' : String(value)
}
</script>

<template>
  <div class="overflow-x-auto rounded-md border border-rule bg-surface">
    <table class="w-full border-collapse text-left">
      <caption class="sr-only">
        {{
          caption
        }}
      </caption>
      <thead>
        <tr class="border-b border-rule">
          <th
            v-for="column in columns"
            :key="column.key"
            scope="col"
            class="h-10 px-4 text-sm font-medium whitespace-nowrap text-muted"
            :class="[column.align === 'right' && 'text-right', column.class]"
          >
            {{ column.label }}
          </th>
        </tr>
      </thead>
      <tbody :aria-busy="loading || undefined" :class="{ 'opacity-60': loading }">
        <tr v-if="error">
          <td :colspan="columns.length" class="px-4 py-10 text-brick" role="alert">{{ error }}</td>
        </tr>
        <tr v-else-if="!loading && rows.length === 0">
          <td :colspan="columns.length" class="px-4 py-10 text-muted">{{ empty }}</td>
        </tr>
        <tr
          v-for="row in rows"
          v-else
          :key="row.id"
          class="border-b border-rule last:border-b-0 hover:bg-paper/70"
          @click="$emit('select', row)"
        >
          <td
            v-for="column in columns"
            :key="column.key"
            class="h-10 px-4 whitespace-nowrap"
            :class="[column.align === 'right' && 'tabular text-right', column.class]"
          >
            <slot :name="`cell-${column.key}`" :row="row" :value="cell(column, row)">
              {{ cell(column, row) }}
            </slot>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
