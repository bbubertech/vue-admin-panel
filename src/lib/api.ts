/**
 * One place for every call to the API: base URL, auth header, JSON,
 * a single retry after refreshing an expired token, and typed errors.
 */

export type FieldErrors = Record<string, string[]>

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors: FieldErrors = {},
    public code?: string,
  ) {
    super(message)
  }

  /** First message for a field, ready to show under an input. */
  field(name: string): string | undefined {
    return this.errors[name]?.[0]
  }
}

export interface Page<T> {
  data: T[]
  meta: { current_page: number; last_page: number; per_page: number; total: number }
}

type Query = Record<string, string | number | undefined | null>

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  query?: Query
  signal?: AbortSignal
}

interface TokenStore {
  get(): string | null
  refresh(): Promise<boolean>
  onUnauthorized(): void
}

const baseUrl = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api/v1'

let tokens: TokenStore = {
  get: () => null,
  refresh: async () => false,
  onUnauthorized: () => {},
}

export function useTokenStore(store: TokenStore): void {
  tokens = store
}

export function buildUrl(path: string, query?: Query): string {
  const url = `${baseUrl}${path}`
  if (!query) return url
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
  }
  const qs = params.toString()
  return qs ? `${url}?${qs}` : url
}

async function send(path: string, options: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  const token = tokens.get()
  if (token) headers.Authorization = `Bearer ${token}`

  let body: BodyInit | undefined
  if (options.body instanceof FormData) {
    body = options.body
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(options.body)
  }

  return fetch(buildUrl(path, options.query), {
    method: options.method ?? 'GET',
    headers,
    body,
    signal: options.signal,
  })
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let response = await send(path, options)

  if (response.status === 401 && tokens.get() && !path.startsWith('/auth/')) {
    if (await tokens.refresh()) {
      response = await send(path, options)
    }
    if (response.status === 401) tokens.onUnauthorized()
  }

  if (response.status === 204) return undefined as T

  const data: unknown = await response.json().catch(() => ({}))

  if (!response.ok) {
    const payload = data as { message?: string; errors?: FieldErrors; code?: string }
    throw new ApiError(
      response.status,
      payload.message ?? `Request failed with status ${response.status}`,
      payload.errors,
      payload.code,
    )
  }

  return data as T
}
