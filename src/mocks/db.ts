/**
 * In-memory data for the mock API, so the panel runs without the backend.
 * Deterministic on purpose: the same names show up on every reload.
 */

export interface MockCustomer {
  id: number
  name: string
  email: string | null
  phone: string | null
  company: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

const first = ['Ayla', 'Deniz', 'Emre', 'Selin', 'Kerem', 'Zeynep', 'Mert', 'Elif', 'Can', 'Ece']
const last = ['Yılmaz', 'Kaya', 'Demir', 'Şahin', 'Çelik', 'Aydın', 'Öztürk', 'Arslan']
const companies = [
  'Ege Lojistik',
  'Körfez Gıda',
  'Anka Yapı',
  'Mavi Tekstil',
  'Delta Medikal',
  null,
]

function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ç/g, 'c')
    .replace(/ö/g, 'o')
    .replace(/ü/g, 'u')
    .replace(/ğ/g, 'g')
    .replace(/[^a-z]+/g, '.')
}

function makeCustomers(count: number): MockCustomer[] {
  const start = Date.UTC(2026, 0, 5)
  return Array.from({ length: count }, (_, i) => {
    const name = `${first[i % first.length]} ${last[(i * 3) % last.length]}`
    const date = new Date(start + i * 86_400_000 * 0.9).toISOString()
    return {
      id: i + 1,
      name,
      email: i % 7 === 6 ? null : `${slug(name)}${i}@example.test`,
      phone:
        i % 4 === 0
          ? null
          : `+90 532 ${String(100 + i).padStart(3, '0')} ${String(10 + (i % 90)).padStart(2, '0')} 00`,
      company: companies[i % companies.length] ?? null,
      notes: null,
      created_at: date,
      updated_at: date,
    }
  })
}

export interface MockAudit {
  id: number
  event: 'created' | 'updated' | 'deleted'
  subject: { type: 'customer' | 'user' | 'role'; id: number }
  user: { id: number; name: string; email: string } | null
  old_values: Record<string, unknown> | null
  new_values: Record<string, unknown> | null
  ip_address: string | null
  created_at: string
}

const actor = { id: 1, name: 'Selin Demir', email: 'owner@demo.test' }

function seedAudit(customers: MockCustomer[]): MockAudit[] {
  const now = Date.now()
  const entries: MockAudit[] = []
  customers.slice(-14).forEach((customer, i) => {
    const at = new Date(now - (i * 97 + 12) * 60_000).toISOString()
    const updated = i % 3 === 0
    entries.push({
      id: 100 - i,
      event: updated ? 'updated' : 'created',
      subject: { type: 'customer', id: customer.id },
      user: actor,
      old_values: updated ? { phone: null } : null,
      new_values: updated ? { phone: customer.phone } : { name: customer.name },
      ip_address: '88.247.10.4',
      created_at: at,
    })
  })
  return entries
}

export interface MockRole {
  id: number
  slug: string
  name: string
  permissions: string[]
}

export interface MockUser {
  id: number
  name: string
  email: string
  role_id: number
  created_at: string
}

const roles: MockRole[] = [
  { id: 1, slug: 'owner', name: 'Owner', permissions: ['*'] },
  {
    id: 2,
    slug: 'admin',
    name: 'Admin',
    permissions: [
      'customers.view',
      'customers.create',
      'customers.update',
      'customers.delete',
      'users.view',
      'users.manage',
      'audit.view',
      'imports.manage',
      'webhooks.manage',
    ],
  },
  {
    id: 3,
    slug: 'member',
    name: 'Member',
    permissions: ['customers.view', 'customers.create', 'customers.update'],
  },
]

const team: MockUser[] = [
  ['Selin Demir', 'owner@demo.test', 1],
  ['Kerem Aydın', 'kerem@demo.test', 2],
  ['Ece Arslan', 'ece@demo.test', 3],
  ['Mert Kaya', 'mert@demo.test', 3],
  ['Zeynep Öztürk', 'zeynep@demo.test', 3],
  ['Can Yılmaz', 'can@demo.test', 2],
].map(([name, email, role], i) => ({
  id: i + 1,
  name: name as string,
  email: email as string,
  role_id: role as number,
  created_at: new Date(Date.UTC(2026, 0, 5 + i * 9)).toISOString(),
}))

export const db = {
  user: {
    id: 1,
    name: 'Selin Demir',
    email: 'owner@demo.test',
    password: 'password',
    role: {
      id: 1,
      slug: 'owner',
      name: 'Owner',
      permissions: ['*'],
    },
    tenant: { id: 1, name: 'Demo Company', slug: 'demo-company' },
  },
  customers: makeCustomers(64),
  audit: [] as MockAudit[],
  plan: {
    slug: 'growth',
    name: 'Growth',
    price_cents: 4900,
    currency: 'USD',
  },
  limits: {
    customers: { enabled: true, limit: 5000 },
    users: { enabled: true, limit: 15 },
    audit_log: { enabled: true, limit: null },
    bulk_import: { enabled: true, limit: null },
    webhooks: { enabled: true, limit: 3 },
  } as Record<string, { enabled: boolean; limit: number | null }>,
  roles,
  users: team,
}

db.audit = seedAudit(db.customers)

export function audit(entry: Omit<MockAudit, 'id' | 'created_at' | 'user' | 'ip_address'>): void {
  db.audit.unshift({
    ...entry,
    id: nextId(db.audit),
    user: actor,
    ip_address: '127.0.0.1',
    created_at: new Date().toISOString(),
  })
}

export function nextId(rows: { id: number }[]): number {
  return rows.reduce((max, row) => Math.max(max, row.id), 0) + 1
}
