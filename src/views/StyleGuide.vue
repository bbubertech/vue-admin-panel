<script setup lang="ts">
import AppButton from '@/components/AppButton.vue'
import UsageRuler from '@/components/UsageRuler.vue'

const colors = [
  ['paper', 'Background'],
  ['surface', 'Tables, forms'],
  ['ink', 'Text, sidebar'],
  ['muted', 'Secondary text'],
  ['rule', 'Hairlines'],
  ['pine', 'Primary action'],
  ['amber', 'Focus, markers'],
  ['brick', 'Destructive, errors'],
] as const
</script>

<template>
  <main class="mx-auto max-w-4xl px-6 py-12">
    <h1 class="text-2xl font-semibold tracking-tight">Style guide</h1>
    <p class="mt-2 max-w-prose text-muted">
      Tokens and building blocks of the panel. See docs/design.md for the reasoning behind them.
    </p>

    <section class="mt-10">
      <h2 class="text-lg font-semibold">Colors</h2>
      <ul class="mt-4 grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-4">
        <li v-for="[name, use] in colors" :key="name" class="flex items-center gap-3">
          <span
            class="size-8 rounded-sm border border-rule"
            :style="{ background: `var(--color-${name})` }"
          />
          <span>
            <span class="block font-medium">{{ name }}</span>
            <span class="block text-xs text-muted">{{ use }}</span>
          </span>
        </li>
      </ul>
    </section>

    <section class="mt-10">
      <h2 class="text-lg font-semibold">Buttons</h2>
      <div class="mt-4 flex flex-wrap gap-3">
        <AppButton variant="primary">Save changes</AppButton>
        <AppButton>Export</AppButton>
        <AppButton variant="quiet">Cancel</AppButton>
        <AppButton variant="danger">Delete customer</AppButton>
        <AppButton variant="primary" loading>Saving</AppButton>
      </div>
    </section>

    <section class="mt-10 max-w-xl">
      <h2 class="text-lg font-semibold">Usage ruler</h2>
      <div class="mt-4 space-y-6">
        <UsageRuler label="Customers" :used="312" :limit="500" />
        <UsageRuler label="Users" :used="14" :limit="15" />
        <UsageRuler label="Webhooks" :used="1" :limit="null" />
      </div>
    </section>
  </main>
</template>
