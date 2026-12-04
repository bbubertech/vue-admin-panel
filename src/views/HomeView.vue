<script setup lang="ts">
import { useRouter } from 'vue-router'
import AppButton from '@/components/AppButton.vue'
import { useAuth } from '@/lib/auth'

const auth = useAuth()
const router = useRouter()

async function signOut() {
  await auth.logout()
  await router.replace('/login')
}
</script>

<template>
  <main class="mx-auto max-w-3xl px-6 py-12">
    <h1 class="text-xl font-semibold">{{ auth.state.user?.tenant?.name }}</h1>
    <p class="mt-1 text-muted">Signed in as {{ auth.state.user?.name }}.</p>
    <AppButton class="mt-6" @click="signOut">Sign out</AppButton>
  </main>
</template>
