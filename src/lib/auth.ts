import { computed, reactive, readonly } from 'vue'
import { api, useTokenStore } from './api'

export interface Role {
  id: number
  slug: string
  name: string
  permissions: string[]
}

export interface User {
  id: number
  name: string
  email: string
  role?: Role
  tenant?: { id: number; name: string; slug: string }
}

interface TokenResponse {
  data: { access_token: string; token_type: string; expires_in: number }
}

const STORAGE_KEY = 'opsdesk.token'

function readToken(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function writeToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(STORAGE_KEY, token)
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Storage can be unavailable (private mode, blocked cookies); the session then lives in memory.
  }
}

const state = reactive({
  token: readToken(),
  user: null as User | null,
})

let refreshing: Promise<boolean> | null = null

async function refresh(): Promise<boolean> {
  // Several requests can fail at once; they all wait for one refresh call.
  refreshing ??= api<TokenResponse>('/auth/refresh', { method: 'POST' })
    .then((res) => {
      setToken(res.data.access_token)
      return true
    })
    .catch(() => false)
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

function setToken(token: string | null): void {
  state.token = token
  writeToken(token)
}

function clear(): void {
  setToken(null)
  state.user = null
}

useTokenStore({
  get: () => state.token,
  refresh,
  onUnauthorized: clear,
})

async function login(email: string, password: string): Promise<void> {
  const res = await api<TokenResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
  })
  setToken(res.data.access_token)
  await loadUser()
}

async function register(input: {
  company_name: string
  name: string
  email: string
  password: string
  password_confirmation: string
}): Promise<void> {
  const res = await api<TokenResponse>('/auth/register', { method: 'POST', body: input })
  setToken(res.data.access_token)
  await loadUser()
}

async function loadUser(): Promise<User | null> {
  if (!state.token) return null
  try {
    state.user = (await api<{ data: User }>('/auth/me')).data
  } catch {
    clear()
  }
  return state.user
}

async function logout(): Promise<void> {
  try {
    if (state.token) await api('/auth/logout', { method: 'POST' })
  } finally {
    clear()
  }
}

function can(permission: string): boolean {
  const granted = state.user?.role?.permissions ?? []
  return granted.includes('*') || granted.includes(permission)
}

export function useAuth() {
  return {
    state: readonly(state),
    isAuthenticated: computed(() => state.token !== null),
    login,
    register,
    logout,
    loadUser,
    refresh,
    can,
  }
}
