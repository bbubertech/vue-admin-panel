<script setup lang="ts">
import BrandMark from '@/components/BrandMark.vue'

defineProps<{ title: string; lead: string }>()

const notes = [
  'Customers, users and roles of your company in one place.',
  'Every change is written to an audit log with who made it.',
  'Spreadsheet imports run in the background while you keep working.',
]
const ticks = Array.from({ length: 41 }, (_, i) => i)
</script>

<template>
  <div class="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
    <main class="flex flex-col px-6 py-10 sm:py-16">
      <div class="mx-auto w-full max-w-sm">
        <BrandMark />
        <h1 class="mt-10 text-xl font-semibold">{{ title }}</h1>
        <p class="mt-1 text-muted">{{ lead }}</p>
        <div class="mt-8">
          <slot />
        </div>
      </div>
    </main>

    <aside class="relative hidden overflow-hidden bg-ink text-white/85 lg:flex lg:flex-col">
      <div class="px-14 pt-24">
        <p class="max-w-sm text-2xl leading-snug font-semibold text-white">
          The back office of your company, kept in order.
        </p>
        <ul class="mt-10 max-w-sm space-y-4">
          <li v-for="note in notes" :key="note" class="flex gap-3">
            <span class="mt-2.5 h-0.5 w-4 shrink-0 rounded-full bg-amber" aria-hidden="true" />
            <span>{{ note }}</span>
          </li>
        </ul>
      </div>

      <svg
        class="absolute inset-x-0 bottom-16 h-16 w-full"
        viewBox="0 0 400 64"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <line x1="0" y1="40" x2="400" y2="40" stroke="rgb(255 255 255 / 0.25)" stroke-width="1" />
        <line
          v-for="i in ticks"
          :key="i"
          :x1="i * 10"
          :x2="i * 10"
          y1="40"
          :y2="i % 10 === 0 ? 18 : i % 5 === 0 ? 26 : 32"
          stroke="rgb(255 255 255 / 0.3)"
          stroke-width="1"
          vector-effect="non-scaling-stroke"
        />
        <line
          x1="268"
          x2="268"
          y1="8"
          y2="48"
          stroke="#d99a1e"
          stroke-width="2"
          vector-effect="non-scaling-stroke"
        />
      </svg>
    </aside>
  </div>
</template>
