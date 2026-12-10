<script setup lang="ts">
import BrandMark from '@/components/BrandMark.vue'

defineProps<{ title: string; lead: string }>()

const notes = [
  'Customers, team and roles of your company in one place.',
  'Every change goes in an audit log with who made it.',
  'Spreadsheet imports run in the background while you keep working.',
]
// A ruler across the top of the page, the same instrument the panel uses for plan limits.
const ticks = Array.from({ length: 121 }, (_, i) => i)
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <svg
      class="h-12 w-full shrink-0"
      viewBox="0 0 1200 48"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <line x1="0" y1="47.5" x2="1200" y2="47.5" stroke="#d9e0e5" />
      <line
        v-for="i in ticks"
        :key="i"
        :x1="i * 10"
        :x2="i * 10"
        y1="48"
        :y2="i % 10 === 0 ? 22 : i % 5 === 0 ? 32 : 40"
        stroke="#b9c3ca"
        vector-effect="non-scaling-stroke"
      />
      <line
        x1="732"
        x2="732"
        y1="10"
        y2="48"
        stroke="#d99a1e"
        stroke-width="2"
        vector-effect="non-scaling-stroke"
      />
    </svg>

    <div
      class="mx-auto grid w-full max-w-5xl flex-1 content-center gap-12 px-6 py-12 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-20"
    >
      <div class="flex flex-col justify-center">
        <BrandMark />
        <p
          class="mt-10 max-w-[16ch] font-display text-3xl leading-[1.05] font-semibold tracking-tight sm:text-[3.25rem]"
        >
          The back office of your company, kept in order.
        </p>
        <ul class="mt-8 hidden max-w-md space-y-2.5 text-muted lg:block">
          <li v-for="note in notes" :key="note" class="flex gap-3">
            <span class="mt-2.5 h-0.5 w-4 shrink-0 rounded-full bg-amber" aria-hidden="true" />
            <span>{{ note }}</span>
          </li>
        </ul>
      </div>

      <main class="self-center rounded-md border border-rule bg-surface p-7">
        <h1 class="text-2xl font-semibold tracking-tight">{{ title }}</h1>
        <p class="mt-1.5 text-muted">{{ lead }}</p>
        <div class="mt-7">
          <slot />
        </div>
      </main>
    </div>
  </div>
</template>
