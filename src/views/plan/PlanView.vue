<script setup lang="ts">
import { computed, ref } from 'vue'
import AppButton from '@/components/AppButton.vue'
import UsageRuler from '@/components/UsageRuler.vue'
import { api, ApiError } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { featureLabels, plans } from '@/lib/plans'
import type { PlanOverview } from '@/lib/types'
import { useRequest } from '@/lib/useRequest'
import { useToast } from '@/lib/useToast'

const auth = useAuth()
const toast = useToast()
const overview = useRequest((signal) =>
  api<{ data: PlanOverview }>('/billing/plan', { signal }).then((r) => r.data),
)

const current = computed(() => overview.data.value?.plan?.slug)
const features = computed(() => Object.entries(overview.data.value?.features ?? {}))
const metered = computed(() => features.value.filter(([, f]) => f.enabled && f.used !== null))
const switching = ref<string | null>(null)
const error = ref<string | null>(null)

async function choose(slug: string) {
  switching.value = slug
  error.value = null
  try {
    await api('/billing/plan', { method: 'PUT', body: { plan: slug } })
    await overview.reload()
    toast.show(`You are now on the ${plans.find((p) => p.slug === slug)?.name} plan.`)
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Could not reach the server.'
  } finally {
    switching.value = null
  }
}
</script>

<template>
  <div>
    <h1 class="text-2xl font-semibold tracking-tight">Plan</h1>
    <p class="mt-1 text-muted">What your plan includes and how much of it you use.</p>

    <section
      class="mt-8 grid gap-x-12 gap-y-8 rounded-md border border-rule bg-surface p-5 md:grid-cols-2"
    >
      <UsageRuler
        v-for="[key, f] in metered"
        :key="key"
        :label="featureLabels[key] ?? key"
        :used="f.used ?? 0"
        :limit="f.limit"
      />
      <ul class="space-y-1.5 md:col-span-2" aria-label="Features">
        <li
          v-for="[key, f] in features.filter(([, x]) => x.used === null)"
          :key="key"
          class="flex items-center gap-2.5"
          :class="f.enabled ? '' : 'text-muted'"
        >
          <span
            class="size-1.5 rounded-full"
            :class="f.enabled ? 'bg-pine' : 'bg-rule'"
            aria-hidden="true"
          />
          {{ featureLabels[key] ?? key }}
          <span v-if="f.enabled && f.limit !== null" class="tabular text-muted">
            (up to {{ f.limit }})
          </span>
          <span v-if="!f.enabled" class="text-sm">not included</span>
        </li>
      </ul>
    </section>

    <h2 class="mt-10 font-semibold">Plans</h2>
    <p v-if="error" role="alert" class="mt-2 text-brick">{{ error }}</p>
    <div
      class="mt-3 grid divide-y divide-rule rounded-md border border-rule bg-surface md:grid-cols-3 md:divide-x md:divide-y-0"
    >
      <article v-for="plan in plans" :key="plan.slug" class="flex flex-col p-5">
        <h3 class="flex items-center gap-2 font-semibold">
          {{ plan.name }}
          <span
            v-if="plan.slug === current"
            class="rounded-sm bg-pine-soft px-1.5 py-0.5 text-xs font-medium text-pine"
          >
            Current
          </span>
        </h3>
        <p class="tabular mt-1 text-muted">{{ plan.price }}</p>
        <ul class="mt-4 flex-1 space-y-1.5 text-sm">
          <li v-for="line in plan.lines" :key="line">{{ line }}</li>
        </ul>
        <AppButton
          v-if="plan.slug !== current && auth.can('billing.manage')"
          class="mt-5 self-start"
          :loading="switching === plan.slug"
          @click="choose(plan.slug)"
        >
          Switch to {{ plan.name }}
        </AppButton>
      </article>
    </div>
    <p v-if="!auth.can('billing.manage')" class="mt-3 text-sm text-muted">
      Only the company owner can change the plan.
    </p>
  </div>
</template>
