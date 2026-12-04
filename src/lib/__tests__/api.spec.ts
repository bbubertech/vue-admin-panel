import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError, buildUrl, useTokenStore } from '../api'

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('buildUrl', () => {
  it('drops empty query values', () => {
    expect(buildUrl('/customers', { search: 'ada', page: 2, sort: '', role: undefined })).toMatch(
      /\/api\/v1\/customers\?search=ada&page=2$/,
    )
  })
})

describe('api', () => {
  it('sends the token and parses JSON', async () => {
    const fetch = vi.fn().mockResolvedValue(json(200, { data: { id: 1 } }))
    vi.stubGlobal('fetch', fetch)
    useTokenStore({ get: () => 't1', refresh: async () => false, onUnauthorized: () => {} })

    const result = await api<{ data: { id: number } }>('/customers/1')

    expect(result.data.id).toBe(1)
    expect(fetch.mock.calls[0]?.[1].headers.Authorization).toBe('Bearer t1')
  })

  it('refreshes an expired token once and repeats the request', async () => {
    let token = 'old'
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(json(401, { message: 'Token expired' }))
      .mockResolvedValueOnce(json(200, { ok: true }))
    vi.stubGlobal('fetch', fetch)
    useTokenStore({
      get: () => token,
      refresh: async () => {
        token = 'new'
        return true
      },
      onUnauthorized: () => {},
    })

    await expect(api('/customers')).resolves.toEqual({ ok: true })
    expect(fetch.mock.calls[1]?.[1].headers.Authorization).toBe('Bearer new')
  })

  it('signs out when the refresh fails', async () => {
    const onUnauthorized = vi.fn()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(401, { message: 'Unauthenticated.' })))
    useTokenStore({ get: () => 'old', refresh: async () => false, onUnauthorized })

    await expect(api('/customers')).rejects.toBeInstanceOf(ApiError)
    expect(onUnauthorized).toHaveBeenCalledOnce()
  })

  it('turns validation errors into field messages', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        json(422, {
          message: 'Invalid',
          errors: { email: ['The email has already been taken.'] },
        }),
      ),
    )

    const error = await api('/users', { method: 'POST', body: {} }).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).field('email')).toBe('The email has already been taken.')
  })
})
