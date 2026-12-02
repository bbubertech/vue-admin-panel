<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <main class="mx-auto max-w-md px-6 py-24">
    <h1 class="text-xl font-semibold">This page does not exist</h1>
    <p class="mt-2 text-muted">The link may be old, or the page was moved.</p>
    <RouterLink to="/" class="mt-6 inline-block font-medium text-pine underline underline-offset-4">
      Go to the start page
    </RouterLink>
  </main>
</template>
