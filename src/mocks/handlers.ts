import { http, HttpResponse, type HttpHandler } from 'msw'
import { db } from './db'

const API = '*/api/v1'
const TOKEN = 'mock-token'

function authorized(request: Request): boolean {
  return request.headers.get('Authorization') === `Bearer ${TOKEN}`
}

function unauthorized() {
  return HttpResponse.json({ message: 'Unauthenticated.' }, { status: 401 })
}

function token() {
  return HttpResponse.json({
    data: { access_token: TOKEN, token_type: 'bearer', expires_in: 3600 },
  })
}

export const authHandlers: HttpHandler[] = [
  http.post(`${API}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { email?: string; password?: string }
    if (body.email !== db.user.email || body.password !== db.user.password) {
      return HttpResponse.json(
        { message: 'These credentials do not match our records.' },
        { status: 401 },
      )
    }
    return token()
  }),

  http.post(`${API}/auth/register`, async ({ request }) => {
    const body = (await request.json()) as Record<string, string | undefined>
    const errors: Record<string, string[]> = {}
    if (!body.company_name) errors.company_name = ['The company name field is required.']
    if (!body.name) errors.name = ['The name field is required.']
    if (!body.email?.includes('@'))
      errors.email = ['The email field must be a valid email address.']
    if ((body.password ?? '').length < 8)
      errors.password = ['The password field must be at least 8 characters.']
    if (body.password !== body.password_confirmation)
      errors.password = ['The password field confirmation does not match.']
    if (Object.keys(errors).length) {
      return HttpResponse.json({ message: 'The given data was invalid.', errors }, { status: 422 })
    }
    db.user = {
      ...db.user,
      name: body.name!,
      email: body.email!,
      password: body.password!,
      tenant: { id: 1, name: body.company_name!, slug: 'company' },
    }
    return token()
  }),

  http.post(`${API}/auth/refresh`, ({ request }) =>
    authorized(request) ? token() : unauthorized(),
  ),
  http.post(`${API}/auth/logout`, () => HttpResponse.json({ message: 'Logged out.' })),

  http.get(`${API}/auth/me`, ({ request }) => {
    if (!authorized(request)) return unauthorized()
    const { password: _password, ...user } = db.user
    return HttpResponse.json({ data: user })
  }),
]

function guard(request: Request) {
  return authorized(request) ? null : unauthorized()
}

function paginate<T>(rows: T[], url: URL) {
  const perPage = Math.min(Math.max(Number(url.searchParams.get('per_page') ?? 25), 1), 100)
  const total = rows.length
  const lastPage = Math.max(1, Math.ceil(total / perPage))
  const page = Math.min(Math.max(Number(url.searchParams.get('page') ?? 1), 1), lastPage)
  return {
    data: rows.slice((page - 1) * perPage, page * perPage),
    meta: { current_page: page, last_page: lastPage, per_page: perPage, total },
  }
}

export const overviewHandlers: HttpHandler[] = [
  http.get(`${API}/billing/plan`, ({ request }) => {
    const denied = guard(request)
    if (denied) return denied
    const used: Record<string, number> = {
      customers: db.customers.length,
      users: db.users.length,
    }
    const features = Object.fromEntries(
      Object.entries(db.limits).map(([key, f]) => [key, { ...f, used: used[key] ?? null }]),
    )
    return HttpResponse.json({ data: { plan: db.plan, features } })
  }),

  http.get(`${API}/audit-logs`, ({ request }) => {
    const denied = guard(request)
    if (denied) return denied
    const url = new URL(request.url)
    const event = url.searchParams.get('event')
    const type = url.searchParams.get('subject_type')
    const rows = db.audit.filter(
      (row) => (!event || row.event === event) && (!type || row.subject.type === type),
    )
    return HttpResponse.json(paginate(rows, url))
  }),
]

export const listHandlers: HttpHandler[] = [
  http.get(`${API}/customers`, ({ request }) => {
    const denied = guard(request)
    if (denied) return denied
    const url = new URL(request.url)
    const search = (url.searchParams.get('search') ?? '').toLocaleLowerCase('tr')
    let rows = db.customers.filter((c) =>
      [c.name, c.email, c.company].some((v) => v?.toLocaleLowerCase('tr').includes(search)),
    )
    rows =
      url.searchParams.get('sort') === 'name'
        ? [...rows].sort((a, b) => a.name.localeCompare(b.name, 'tr'))
        : [...rows].sort((a, b) => b.id - a.id)
    return HttpResponse.json(paginate(rows, url))
  }),

  http.get(`${API}/users`, ({ request }) => {
    const denied = guard(request)
    if (denied) return denied
    const url = new URL(request.url)
    const roleId = Number(url.searchParams.get('role_id') ?? 0)
    const search = (url.searchParams.get('search') ?? '').toLocaleLowerCase('tr')
    const rows = db.users
      .filter((u) => !roleId || u.role_id === roleId)
      .filter((u) => [u.name, u.email].some((v) => v.toLocaleLowerCase('tr').includes(search)))
      .sort((a, b) => a.name.localeCompare(b.name, 'tr'))
      .map(({ role_id, ...u }) => ({ ...u, role: db.roles.find((r) => r.id === role_id) }))
    return HttpResponse.json(paginate(rows, url))
  }),

  http.get(`${API}/roles`, ({ request }) => {
    const denied = guard(request)
    if (denied) return denied
    return HttpResponse.json({ data: db.roles })
  }),
]

export const handlers: HttpHandler[] = [...authHandlers, ...overviewHandlers, ...listHandlers]
