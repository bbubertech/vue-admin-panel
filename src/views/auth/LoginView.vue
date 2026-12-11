<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppButton from '@/components/AppButton.vue'
import TextField from '@/components/TextField.vue'
import { ApiError } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { demoAccount, isDemo } from '@/lib/demo'
import AuthLayout from './AuthLayout.vue'

const auth = useAuth()
const route = useRoute()
const router = useRouter()

const email = ref('')
const password = ref('')
const error = ref<ApiError | null>(null)
const busy = ref(false)

function useDemoAccount() {
  email.value = demoAccount.email
  password.value = demoAccount.password
  void submit()
}

async function submit() {
  busy.value = true
  error.value = null
  try {
    await auth.login(email.value, password.value)
    const target = typeof route.query.redirect === 'string' ? route.query.redirect : '/'
    await router.replace(target.startsWith('/') ? target : '/')
  } catch (e) {
    error.value =
      e instanceof ApiError ? e : new ApiError(0, 'Could not reach the server. Try again.')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <AuthLayout title="Sign in" lead="Use the email and password of your company account.">
    <div
      v-if="isDemo"
      class="mb-6 flex items-center justify-between gap-4 rounded-md border border-amber/50 bg-amber/10 px-4 py-3 text-sm"
    >
      <p>
        This is a demo with made-up data. Sign in as
        <span class="font-medium">{{ demoAccount.email }}</span>.
      </p>
      <AppButton
        variant="secondary"
        class="shrink-0 whitespace-nowrap"
        :disabled="busy"
        @click="useDemoAccount"
        >Use demo account</AppButton
      >
    </div>
    <form class="space-y-5" novalidate @submit.prevent="submit">
      <p
        v-if="error && !error.field('email')"
        role="alert"
        class="rounded-md bg-brick-soft px-3 py-2 text-sm text-brick"
      >
        {{ error.message }}
      </p>
      <TextField
        v-model="email"
        label="Email"
        type="email"
        autocomplete="email"
        required
        :error="error?.field('email')"
      />
      <TextField
        v-model="password"
        label="Password"
        type="password"
        autocomplete="current-password"
        required
        :error="error?.field('password')"
      />
      <AppButton type="submit" variant="primary" class="w-full" :loading="busy">Sign in</AppButton>
    </form>
    <p class="mt-8 text-sm text-muted">
      New here?
      <RouterLink to="/register" class="font-medium text-pine underline underline-offset-4">
        Create a company account
      </RouterLink>
    </p>
  </AuthLayout>
</template>
