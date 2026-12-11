<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import UsageRuler from '@/components/UsageRuler.vue'
import { api, type Page } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { money } from '@/lib/format'
import type { AuditEntry, PlanOverview } from '@/lib/types'
import { useRequest } from '@/lib/useRequest'
import { groupByDay, planSummary } from './summary'

const auth = useAuth()

const plan = useRequest((signal) =>
  api<{ data: PlanOverview }>('/billing/plan', { signal }).then((r) => r.data),
)
const activity = useRequest((signal) =>
  auth.can('audit.view')
    ? api<Page<AuditEntry>>('/audit-logs', { query: { per_page: 8 }, signal }).then((r) => r.data)
    : Promise.resolve([]),
)

const meters = computed(() => {
  const features = plan.data.value?.features ?? {}
  return [
    { key: 'customers', label: 'Customers' },
    { key: 'users', label: 'Team members' },
  ]
    .filter(({ key }) => features[key]?.enabled)
    .map(({ key, label }) => ({
      label,
      used: features[key]?.used ?? 0,
      limit: features[key]?.limit ?? null,
    }))
})

const summary = computed(() => (plan.data.value ? planSummary(plan.data.value) : null))
const days = computed(() => groupByDay(activity.data.value ?? []))

const verbs = { created: 'added', updated: 'changed', deleted: 'removed' } as const

function describe(entry: AuditEntry): string {
  const name = (entry.new_values?.name ?? entry.old_values?.name) as string | undefined
  const what = name ? `${entry.subject.type} ${name}` : `${entry.subject.type} #${entry.subject.id}`
  return `${verbs[entry.event]} ${what}`
}

function changedFields(entry: AuditEntry): string {
  return entry.event === 'updated' ? Object.keys(entry.new_values ?? {}).join(', ') : ''
}

const initials = (name: string) =>
  name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')

const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
</script>

<template>
  <div>
    <p class="text-muted">Overview</p>
    <h1
      class="mt-1 max-w-[22ch] text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
      :class="{ 'text-brick': summary?.tone === 'warn' }"
    >
      {{ summary?.headline ?? 'Your plan at a glance.' }}
    </h1>
    <p v-if="summary?.detail" class="mt-3 max-w-[60ch] text-lg text-muted">{{ summary.detail }}</p>

    <section class="mt-10" aria-labelledby="plan-heading">
      <div class="flex flex-wrap items-baseline justify-between gap-2 border-b border-ink pb-2">
        <h2 id="plan-heading" class="font-display text-lg font-semibold">
          {{ plan.data.value?.plan?.name ?? 'Your' }} plan
        </h2>
        <p v-if="plan.data.value?.plan" class="tabular text-sm text-muted">
          {{ money(plan.data.value.plan.price_cents, plan.data.value.plan.currency) }} a month,
          <RouterLink to="/plan" class="text-ink underline underline-offset-4 hover:text-pine"
            >compare plans</RouterLink
          >
        </p>
      </div>
      <p v-if="plan.error.value" role="alert" class="py-6 text-brick">
        {{ plan.error.value.message }}
      </p>
      <div v-else-if="plan.loading.value && !plan.data.value" class="h-32 py-6">
        <span class="sr-only">Loading plan usage</span>
      </div>
      <div v-else class="grid gap-x-16 gap-y-10 py-8 md:grid-cols-2">
        <UsageRuler v-for="m in meters" :key="m.label" v-bind="m" size="large" />
      </div>
    </section>

    <section v-if="auth.can('audit.view')" class="mt-6" aria-labelledby="activity-heading">
      <div class="flex items-baseline justify-between gap-2 border-b border-ink pb-2">
        <h2 id="activity-heading" class="font-display text-lg font-semibold">Logbook</h2>
        <RouterLink
          to="/audit-log"
          class="text-sm text-muted underline-offset-4 hover:text-ink hover:underline"
        >
          Full audit log
        </RouterLink>
      </div>
      <p v-if="activity.data.value?.length === 0" class="py-6 text-muted">
        Nothing has changed yet. Changes to customers, users and roles show up here.
      </p>
      <!-- Grouped by day like a paper logbook: a date, then the entries under it. -->
      <div
        v-for="day in days"
        :key="day.label"
        class="grid gap-x-8 border-b border-rule py-4 md:grid-cols-[140px_minmax(0,1fr)]"
      >
        <h3 class="font-display font-semibold">{{ day.label }}</h3>
        <ol class="mt-2 space-y-3 md:mt-0">
          <li
            v-for="entry in day.entries"
            :key="entry.id"
            data-entry
            class="flex items-start gap-3"
          >
            <time
              :datetime="entry.created_at"
              class="tabular w-11 shrink-0 pt-0.5 text-sm text-muted"
            >
              {{ clock(entry.created_at) }}
            </time>
            <span
              class="grid size-6 shrink-0 place-items-center rounded-full bg-pine-soft text-[10px] font-semibold text-pine"
              aria-hidden="true"
            >
              {{ initials(entry.user?.name ?? 'System') }}
            </span>
            <span class="min-w-0">
              <span class="font-medium">{{ entry.user?.name ?? 'The system' }}</span>
              {{ describe(entry) }}
              <span v-if="changedFields(entry)" class="text-muted"
                >({{ changedFields(entry) }})</span
              >
            </span>
          </li>
        </ol>
      </div>
    </section>
  </div>
</template>
