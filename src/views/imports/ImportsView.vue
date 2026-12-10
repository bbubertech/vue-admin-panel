<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AppButton from '@/components/AppButton.vue'
import { api, ApiError } from '@/lib/api'
import type { PlanOverview } from '@/lib/types'
import { usePolling } from '@/lib/usePolling'
import { useRequest } from '@/lib/useRequest'

interface ImportJob {
  id: number
  status: 'pending' | 'processing' | 'completed' | 'failed'
  progress: number
  total_rows: number
  processed_rows: number
  failed_rows: number
  errors: { line: number; messages: string[] }[]
}

interface ExportJob {
  id: number
  status: string
  rows: number
  download_url: string | null
}

const plan = useRequest((signal) =>
  api<{ data: PlanOverview }>('/billing/plan', { signal }).then((r) => r.data),
)
const allowed = computed(() => plan.data.value?.features.bulk_import?.enabled ?? true)

const file = ref<File | null>(null)
const dragging = ref(false)
const job = ref<ImportJob | null>(null)
const error = ref<string | null>(null)
const uploading = ref(false)
const importPolling = usePolling(1000)

const exportJob = ref<ExportJob | null>(null)
const exporting = ref(false)
const exportPolling = usePolling(1000)

const running = computed(
  () => job.value?.status === 'pending' || job.value?.status === 'processing',
)
const imported = computed(() => (job.value ? job.value.processed_rows - job.value.failed_rows : 0))
const summary = computed(
  () => `${imported.value} ${imported.value === 1 ? 'customer' : 'customers'} imported.`,
)
const failedText = computed(() => {
  const n = job.value?.failed_rows ?? 0
  return `${n} ${n === 1 ? 'row needs' : 'rows need'} fixing.`
})

const template = `data:text/csv;charset=utf-8,${encodeURIComponent(
  'name,email,phone,company\nAyla Yılmaz,ayla@example.com,+90 532 000 00 00,Ege Lojistik\n',
)}`

function pick(files: FileList | null | undefined) {
  const chosen = files?.[0]
  error.value = null
  if (!chosen) return
  if (!chosen.name.toLowerCase().endsWith('.csv')) {
    error.value = 'Choose a .csv file. In Excel use File, Save as, CSV UTF-8.'
    return
  }
  file.value = chosen
}

async function upload() {
  if (!file.value) return
  uploading.value = true
  error.value = null
  try {
    const body = new FormData()
    body.append('file', file.value)
    job.value = (await api<{ data: ImportJob }>('/customers/import', { method: 'POST', body })).data
    await importPolling.start(async () => {
      job.value = (await api<{ data: ImportJob }>(`/imports/${job.value!.id}`)).data
      return !running.value
    })
  } catch (e) {
    error.value =
      e instanceof ApiError ? (e.field('file') ?? e.message) : 'Could not reach the server.'
  } finally {
    uploading.value = false
  }
}

function reset() {
  importPolling.stop()
  job.value = null
  file.value = null
}

async function startExport() {
  exporting.value = true
  try {
    exportJob.value = (await api<{ data: ExportJob }>('/customers/export', { method: 'POST' })).data
    await exportPolling.start(async () => {
      exportJob.value = (await api<{ data: ExportJob }>(`/exports/${exportJob.value!.id}`)).data
      return exportJob.value.status === 'completed' || exportJob.value.status === 'failed'
    })
  } finally {
    exporting.value = false
  }
}
</script>

<template>
  <div>
    <h1 class="text-2xl font-semibold tracking-tight">Import and export</h1>
    <p class="mt-1 max-w-prose text-muted">
      Add many customers at once from a spreadsheet. Rows with an email that already exists update
      that customer instead of adding a copy.
    </p>

    <p v-if="!allowed" class="mt-8 rounded-md border border-rule bg-surface px-5 py-4">
      Your plan does not include bulk import.
      <RouterLink to="/plan" class="font-medium text-pine underline underline-offset-4">
        See plans
      </RouterLink>
    </p>

    <section
      v-else
      class="mt-8 rounded-md border border-rule bg-surface"
      aria-labelledby="import-heading"
    >
      <div
        class="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule px-5 py-3"
      >
        <h2 id="import-heading" class="font-semibold">Import customers</h2>
        <a
          :href="template"
          download="customers-template.csv"
          class="text-sm text-pine underline underline-offset-4"
        >
          Download a template
        </a>
      </div>

      <div v-if="!job" class="p-5">
        <label
          class="flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed px-6 py-10 text-center transition-colors"
          :class="dragging ? 'border-pine bg-pine-soft' : 'border-rule hover:border-muted'"
          @dragover.prevent="dragging = true"
          @dragleave="dragging = false"
          @drop.prevent="((dragging = false), pick($event.dataTransfer?.files))"
        >
          <span class="font-medium">{{ file ? file.name : 'Drop a CSV file here' }}</span>
          <span class="mt-1 text-sm text-muted">
            {{
              file
                ? `${(file.size / 1024).toFixed(1)} KB`
                : 'or click to choose one. Columns: name, email, phone, company.'
            }}
          </span>
          <input
            type="file"
            accept=".csv,text/csv"
            class="sr-only"
            @change="pick(($event.target as HTMLInputElement).files)"
          />
        </label>
        <p v-if="error" role="alert" class="mt-3 text-sm text-brick">{{ error }}</p>
        <AppButton
          class="mt-4"
          variant="primary"
          :disabled="!file"
          :loading="uploading"
          @click="upload"
        >
          Start import
        </AppButton>
      </div>

      <div v-else class="p-5" aria-live="polite">
        <div class="flex items-baseline justify-between">
          <p class="font-medium">
            {{
              running
                ? 'Importing…'
                : job.status === 'failed'
                  ? 'Import stopped'
                  : 'Import finished'
            }}
          </p>
          <p class="tabular text-sm text-muted">
            {{ job.processed_rows }} of {{ job.total_rows }} rows
          </p>
        </div>
        <div
          class="relative mt-3 h-1 rounded-full bg-rule"
          role="progressbar"
          :aria-valuenow="job.progress"
          aria-valuemin="0"
          aria-valuemax="100"
          aria-label="Import progress"
        >
          <div
            class="h-1 rounded-full bg-pine transition-[width] duration-500"
            :style="{ width: `${job.progress}%` }"
          />
        </div>

        <p v-if="!running" class="mt-4">
          {{ summary }}
          <span v-if="job.failed_rows" class="text-brick">{{ failedText }}</span>
        </p>

        <table v-if="job.errors.length" class="mt-4 w-full text-sm">
          <caption class="sr-only">
            Rows that were not imported
          </caption>
          <thead>
            <tr class="text-left text-muted">
              <th class="w-20 py-1 font-medium">Line</th>
              <th class="py-1 font-medium">Problem</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in job.errors" :key="row.line" class="border-t border-rule">
              <td class="tabular py-1.5">{{ row.line }}</td>
              <td class="py-1.5">{{ row.messages.join(' ') }}</td>
            </tr>
          </tbody>
        </table>

        <AppButton v-if="!running" class="mt-5" @click="reset">Import another file</AppButton>
      </div>
    </section>

    <section
      class="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-md border border-rule bg-surface px-5 py-4"
    >
      <div>
        <h2 class="font-semibold">Export customers</h2>
        <p class="text-sm text-muted">A CSV file with every customer, ready for Excel.</p>
      </div>
      <a
        v-if="exportJob?.download_url"
        :href="exportJob.download_url"
        download="customers.csv"
        class="inline-flex h-9 items-center rounded-md bg-pine px-3.5 text-sm font-medium text-white hover:bg-pine-dark"
      >
        Download {{ exportJob.rows }} rows
      </a>
      <AppButton v-else :loading="exporting" @click="startExport">Prepare export</AppButton>
    </section>
  </div>
</template>
