<script setup lang="ts">
import { computed } from 'vue'
import UsageRuler from '@/components/UsageRuler.vue'
import { api, type Page } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { money, timeAgo } from '@/lib/format'
import type { AuditEntry, PlanOverview } from '@/lib/types'
import { useRequest } from '@/lib/useRequest'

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

const verbs = { created: 'added', updated: 'changed', deleted: 'removed' } as const

function describe(entry: AuditEntry): string {
  const who = entry.user?.name ?? 'The system'
  const name = (entry.new_values?.name ?? entry.old_values?.name) as string | undefined
  const what = name ? `${entry.subject.type} ${name}` : `${entry.subject.type} #${entry.subject.id}`
  return `${who} ${verbs[entry.event]} ${what}`
}

function changedFields(entry: AuditEntry): string {
  return entry.event === 'updated' ? Object.keys(entry.new_values ?? {}).join(', ') : ''
}
</script>

<template>
  <div>
    <h1 class="text-2xl font-semibold tracking-tight">Overview</h1>
    <p class="mt-1 text-muted">How much of your plan is in use and what changed lately.</p>

    <section class="mt-8 rounded-md border border-rule bg-surface" aria-labelledby="plan-heading">
      <div
        class="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule px-5 py-3"
      >
        <h2 id="plan-heading" class="font-semibold">
          {{ plan.data.value?.plan?.name ?? 'Your' }} plan
        </h2>
        <p v-if="plan.data.value?.plan" class="tabular text-sm text-muted">
          {{ money(plan.data.value.plan.price_cents, plan.data.value.plan.currency) }} a month
        </p>
      </div>
      <p v-if="plan.error.value" role="alert" class="px-5 py-6 text-brick">
        {{ plan.error.value.message }}
      </p>
      <div v-else-if="plan.loading.value && !plan.data.value" class="h-28 px-5 py-6">
        <span class="sr-only">Loading plan usage</span>
      </div>
      <div v-else class="grid gap-x-12 gap-y-8 px-5 py-6 md:grid-cols-2">
        <UsageRuler v-for="m in meters" :key="m.label" v-bind="m" />
      </div>
    </section>

    <section v-if="auth.can('audit.view')" class="mt-10" aria-labelledby="activity-heading">
      <h2 id="activity-heading" class="font-semibold">Recent activity</h2>
      <p v-if="activity.data.value?.length === 0" class="mt-3 text-muted">
        Nothing has changed yet. Changes to customers, users and roles show up here.
      </p>
      <ol v-else class="mt-3 divide-y divide-rule border-y border-rule">
        <li
          v-for="entry in activity.data.value ?? []"
          :key="entry.id"
          class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3"
        >
          <span>
            {{ describe(entry) }}
            <span v-if="changedFields(entry)" class="text-muted">({{ changedFields(entry) }})</span>
          </span>
          <time :datetime="entry.created_at" class="text-sm text-muted">
            {{ timeAgo(entry.created_at) }}
          </time>
        </li>
      </ol>
    </section>
  </div>
</template>
