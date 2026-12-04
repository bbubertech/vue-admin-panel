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
}

export function nextId(rows: { id: number }[]): number {
  return rows.reduce((max, row) => Math.max(max, row.id), 0) + 1
}
