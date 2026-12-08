import { http, HttpResponse, type HttpHandler } from 'msw'
import { audit, db, nextId } from './db'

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

function invalid(errors: Record<string, string[]>) {
  return HttpResponse.json({ message: Object.values(errors)[0]?.[0], errors }, { status: 422 })
}

type CustomerInput = Partial<Record<'name' | 'email' | 'phone' | 'company' | 'notes', string>>

function validateCustomer(body: CustomerInput, creating: boolean, id?: number) {
  const errors: Record<string, string[]> = {}
  if ((creating || 'name' in body) && !body.name?.trim())
    errors.name = ['The name field is required.']
  if (body.email && !/^\S+@\S+\.\S+$/.test(body.email))
    errors.email = ['The email field must be a valid email address.']
  if (body.email && db.customers.some((c) => c.email === body.email && c.id !== id))
    errors.email = ['The email has already been taken.']
  return errors
}

function clean(body: CustomerInput) {
  return Object.fromEntries(
    Object.entries(body).map(([k, v]) => [k, typeof v === 'string' && v.trim() === '' ? null : v]),
  )
}

export const mutationHandlers: HttpHandler[] = [
  http.post(`${API}/customers`, async ({ request }) => {
    const denied = guard(request)
    if (denied) return denied
    const body = (await request.json()) as CustomerInput
    const errors = validateCustomer(body, true)
    if (Object.keys(errors).length) return invalid(errors)
    const limit = db.limits.customers?.limit
    if (limit !== null && limit !== undefined && db.customers.length >= limit) {
      return HttpResponse.json(
        {
          message: `Your plan allows up to ${limit} customers. Upgrade to add more.`,
          code: 'plan_limit_reached',
        },
        { status: 403 },
      )
    }
    const now = new Date().toISOString()
    const customer = {
      id: nextId(db.customers),
      name: body.name!.trim(),
      email: null,
      phone: null,
      company: null,
      notes: null,
      ...clean(body),
      created_at: now,
      updated_at: now,
    } as (typeof db.customers)[number]
    db.customers.push(customer)
    audit({
      event: 'created',
      subject: { type: 'customer', id: customer.id },
      old_values: null,
      new_values: { name: customer.name },
    })
    return HttpResponse.json({ data: customer }, { status: 201 })
  }),

  http.patch(`${API}/customers/:id`, async ({ request, params }) => {
    const denied = guard(request)
    if (denied) return denied
    const customer = db.customers.find((c) => c.id === Number(params.id))
    if (!customer) return HttpResponse.json({ message: 'Not found.' }, { status: 404 })
    const body = (await request.json()) as CustomerInput
    const errors = validateCustomer(body, false, customer.id)
    if (Object.keys(errors).length) return invalid(errors)
    const changes = clean(body)
    const old = Object.fromEntries(
      Object.keys(changes).map((k) => [k, customer[k as keyof typeof customer]]),
    )
    Object.assign(customer, changes, { updated_at: new Date().toISOString() })
    audit({
      event: 'updated',
      subject: { type: 'customer', id: customer.id },
      old_values: old,
      new_values: changes,
    })
    return HttpResponse.json({ data: customer })
  }),

  http.delete(`${API}/customers/:id`, ({ request, params }) => {
    const denied = guard(request)
    if (denied) return denied
    const index = db.customers.findIndex((c) => c.id === Number(params.id))
    if (index === -1) return HttpResponse.json({ message: 'Not found.' }, { status: 404 })
    const [removed] = db.customers.splice(index, 1)
    audit({
      event: 'deleted',
      subject: { type: 'customer', id: removed!.id },
      old_values: { name: removed!.name },
      new_values: null,
    })
    return new HttpResponse(null, { status: 204 })
  }),

  http.post(`${API}/users`, async ({ request }) => {
    const denied = guard(request)
    if (denied) return denied
    const body = (await request.json()) as Record<string, string | number | undefined>
    const errors: Record<string, string[]> = {}
    if (!String(body.name ?? '').trim()) errors.name = ['The name field is required.']
    if (!/^\S+@\S+\.\S+$/.test(String(body.email ?? '')))
      errors.email = ['The email field must be a valid email address.']
    else if (db.users.some((u) => u.email === body.email))
      errors.email = ['The email has already been taken.']
    if (String(body.password ?? '').length < 8)
      errors.password = ['The password field must be at least 8 characters.']
    if (Object.keys(errors).length) return invalid(errors)
    const user = {
      id: nextId(db.users),
      name: String(body.name),
      email: String(body.email),
      role_id: Number(body.role_id),
      created_at: new Date().toISOString(),
    }
    db.users.push(user)
    audit({
      event: 'created',
      subject: { type: 'user', id: user.id },
      old_values: null,
      new_values: { name: user.name },
    })
    return HttpResponse.json(
      { data: { ...user, role: db.roles.find((r) => r.id === user.role_id) } },
      { status: 201 },
    )
  }),

  http.patch(`${API}/users/:id`, async ({ request, params }) => {
    const denied = guard(request)
    if (denied) return denied
    const user = db.users.find((u) => u.id === Number(params.id))
    if (!user) return HttpResponse.json({ message: 'Not found.' }, { status: 404 })
    const body = (await request.json()) as { role_id?: number | string; name?: string }
    const roleId = body.role_id === undefined ? user.role_id : Number(body.role_id)
    const owners = db.users.filter((u) => u.role_id === 1 && u.id !== user.id).length
    if (user.role_id === 1 && roleId !== 1 && owners === 0) {
      return invalid({ role_id: ['The company needs at least one owner.'] })
    }
    audit({
      event: 'updated',
      subject: { type: 'user', id: user.id },
      old_values: { role_id: user.role_id },
      new_values: { role_id: roleId },
    })
    Object.assign(user, { role_id: roleId, name: body.name ?? user.name })
    return HttpResponse.json({
      data: { ...user, role: db.roles.find((r) => r.id === user.role_id) },
    })
  }),

  http.put(`${API}/billing/plan`, async ({ request }) => {
    const denied = guard(request)
    if (denied) return denied
    const { plan } = (await request.json()) as { plan: string }
    const next = PLANS[plan]
    if (!next) return invalid({ plan: ['The selected plan is invalid.'] })
    db.plan = next.plan
    db.limits = next.limits
    return HttpResponse.json({ data: { plan: db.plan, features: {} } })
  }),
]

const PLANS: Record<string, { plan: typeof db.plan; limits: typeof db.limits }> = {
  starter: {
    plan: { slug: 'starter', name: 'Starter', price_cents: 0, currency: 'USD' },
    limits: {
      customers: { enabled: true, limit: 100 },
      users: { enabled: true, limit: 3 },
      audit_log: { enabled: false, limit: null },
      bulk_import: { enabled: false, limit: null },
      webhooks: { enabled: false, limit: null },
    },
  },
  growth: {
    plan: { slug: 'growth', name: 'Growth', price_cents: 4900, currency: 'USD' },
    limits: {
      customers: { enabled: true, limit: 5000 },
      users: { enabled: true, limit: 15 },
      audit_log: { enabled: true, limit: null },
      bulk_import: { enabled: true, limit: null },
      webhooks: { enabled: true, limit: 3 },
    },
  },
  enterprise: {
    plan: { slug: 'enterprise', name: 'Enterprise', price_cents: 19900, currency: 'USD' },
    limits: {
      customers: { enabled: true, limit: null },
      users: { enabled: true, limit: null },
      audit_log: { enabled: true, limit: null },
      bulk_import: { enabled: true, limit: null },
      webhooks: { enabled: true, limit: null },
    },
  },
}

interface MockImport {
  id: number
  status: 'pending' | 'processing' | 'completed' | 'failed'
  total_rows: number
  processed_rows: number
  failed_rows: number
  errors: { line: number; messages: string[] }[]
  rows: { line: number; data: Record<string, string> }[]
  started_at: string | null
  finished_at: string | null
}

const imports: MockImport[] = []
const exportsList: { id: number; status: string; rows: number; csv: string }[] = []

function parseCsv(text: string): { line: number; data: Record<string, string> }[] {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/)
  const header = (lines[0] ?? '').split(',').map((h) => h.trim().toLowerCase())
  return lines
    .slice(1)
    .map((raw, i) => ({ raw, line: i + 2 }))
    .filter(({ raw }) => raw.trim() !== '')
    .map(({ raw, line }) => {
      const cells = raw.split(',')
      return { line, data: Object.fromEntries(header.map((h, j) => [h, (cells[j] ?? '').trim()])) }
    })
}

/** Process a few rows per poll so the progress bar has something to show. */
function advance(job: MockImport) {
  if (job.status === 'completed' || job.status === 'failed') return
  job.status = 'processing'
  job.started_at ??= new Date().toISOString()
  const batch = job.rows.splice(0, Math.max(1, Math.ceil(job.total_rows / 3)))
  for (const row of batch) {
    const messages: string[] = []
    if (!row.data.name) messages.push('The name field is required.')
    if (row.data.email && !/^\S+@\S+\.\S+$/.test(row.data.email))
      messages.push('The email field must be a valid email address.')
    if (messages.length) {
      job.failed_rows++
      job.errors.push({ line: row.line, messages })
    } else {
      const existing = row.data.email ? db.customers.find((c) => c.email === row.data.email) : null
      const now = new Date().toISOString()
      if (existing) Object.assign(existing, clean(row.data), { updated_at: now })
      else
        db.customers.push({
          id: nextId(db.customers),
          name: row.data.name!,
          email: row.data.email || null,
          phone: row.data.phone || null,
          company: row.data.company || null,
          notes: null,
          created_at: now,
          updated_at: now,
        })
    }
    job.processed_rows++
  }
  if (job.rows.length === 0) {
    job.status = 'completed'
    job.finished_at = new Date().toISOString()
  }
}

function present({ rows: _rows, ...job }: MockImport) {
  const progress = job.total_rows ? Math.floor((job.processed_rows / job.total_rows) * 100) : 100
  return { ...job, progress }
}

export const bulkHandlers: HttpHandler[] = [
  http.post(`${API}/customers/import`, async ({ request }) => {
    const denied = guard(request)
    if (denied) return denied
    if (!db.limits.bulk_import?.enabled) {
      return HttpResponse.json(
        { message: 'Your plan does not include bulk_import.', code: 'feature_not_in_plan' },
        { status: 403 },
      )
    }
    const form = await request.formData()
    const file = form.get('file')
    if (!(file instanceof File) || !file.name.toLowerCase().endsWith('.csv')) {
      return invalid({ file: ['The file field must be a file of type: csv, txt.'] })
    }
    const rows = parseCsv(await file.text())
    const job: MockImport = {
      id: nextId(imports),
      status: 'pending',
      total_rows: rows.length,
      processed_rows: 0,
      failed_rows: 0,
      errors: [],
      rows,
      started_at: null,
      finished_at: null,
    }
    imports.push(job)
    return HttpResponse.json({ data: present(job) }, { status: 202 })
  }),

  http.get(`${API}/imports/:id`, ({ request, params }) => {
    const denied = guard(request)
    if (denied) return denied
    const job = imports.find((j) => j.id === Number(params.id))
    if (!job) return HttpResponse.json({ message: 'Not found.' }, { status: 404 })
    advance(job)
    return HttpResponse.json({ data: present(job) })
  }),

  http.post(`${API}/customers/export`, ({ request }) => {
    const denied = guard(request)
    if (denied) return denied
    const header = 'id,name,email,phone,company,created_at'
    const lines = db.customers.map((c) =>
      [c.id, c.name, c.email ?? '', c.phone ?? '', c.company ?? '', c.created_at].join(','),
    )
    const job = {
      id: exportsList.length + 1,
      status: 'processing',
      rows: lines.length,
      csv: [header, ...lines].join('\n'),
    }
    exportsList.push(job)
    return HttpResponse.json(
      { data: { id: job.id, status: 'pending', rows: 0, download_url: null } },
      { status: 202 },
    )
  }),

  http.get(`${API}/exports/:id`, ({ request, params }) => {
    const denied = guard(request)
    if (denied) return denied
    const job = exportsList.find((j) => j.id === Number(params.id))
    if (!job) return HttpResponse.json({ message: 'Not found.' }, { status: 404 })
    job.status = 'completed'
    const url = `data:text/csv;charset=utf-8,${encodeURIComponent(job.csv)}`
    return HttpResponse.json({
      data: { id: job.id, status: job.status, rows: job.rows, download_url: url },
    })
  }),
]

export const handlers: HttpHandler[] = [
  ...bulkHandlers,
  ...authHandlers,
  ...overviewHandlers,
  ...listHandlers,
  ...mutationHandlers,
]
