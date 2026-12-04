<script setup lang="ts">
import { reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import AppButton from '@/components/AppButton.vue'
import TextField from '@/components/TextField.vue'
import { ApiError } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import AuthLayout from './AuthLayout.vue'

const auth = useAuth()
const router = useRouter()

const form = reactive({
  company_name: '',
  name: '',
  email: '',
  password: '',
  password_confirmation: '',
})
const error = ref<ApiError | null>(null)
const busy = ref(false)

async function submit() {
  busy.value = true
  error.value = null
  try {
    await auth.register({ ...form })
    await router.replace('/')
  } catch (e) {
    error.value =
      e instanceof ApiError ? e : new ApiError(0, 'Could not reach the server. Try again.')
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <AuthLayout
    title="Create a company account"
    lead="You become the owner and can invite your team afterwards."
  >
    <form class="space-y-5" novalidate @submit.prevent="submit">
      <p
        v-if="error && Object.keys(error.errors).length === 0"
        role="alert"
        class="rounded-md bg-brick-soft px-3 py-2 text-sm text-brick"
      >
        {{ error.message }}
      </p>
      <TextField
        v-model="form.company_name"
        label="Company name"
        autocomplete="organization"
        required
        :error="error?.field('company_name')"
      />
      <TextField
        v-model="form.name"
        label="Your name"
        autocomplete="name"
        required
        :error="error?.field('name')"
      />
      <TextField
        v-model="form.email"
        label="Work email"
        type="email"
        autocomplete="email"
        required
        :error="error?.field('email')"
      />
      <TextField
        v-model="form.password"
        label="Password"
        type="password"
        autocomplete="new-password"
        hint="At least 8 characters."
        required
        :error="error?.field('password')"
      />
      <TextField
        v-model="form.password_confirmation"
        label="Repeat password"
        type="password"
        autocomplete="new-password"
        required
      />
      <AppButton type="submit" variant="primary" class="w-full" :loading="busy">
        Create account
      </AppButton>
    </form>
    <p class="mt-8 text-sm text-muted">
      Already have an account?
      <RouterLink to="/login" class="font-medium text-pine underline underline-offset-4">
        Sign in
      </RouterLink>
    </p>
  </AuthLayout>
</template>
