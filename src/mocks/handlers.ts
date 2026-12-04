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

export const handlers: HttpHandler[] = [...authHandlers]
