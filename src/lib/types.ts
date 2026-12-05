export interface Customer {
  id: number
  name: string
  email: string | null
  phone: string | null
  company: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface AuditEntry {
  id: number
  event: 'created' | 'updated' | 'deleted'
  subject: { type: 'customer' | 'user' | 'role'; id: number }
  user: { id: number; name: string; email: string } | null
  old_values: Record<string, unknown> | null
  new_values: Record<string, unknown> | null
  ip_address: string | null
  created_at: string
}

export interface PlanFeature {
  enabled: boolean
  limit: number | null
  used: number | null
}

export interface PlanOverview {
  plan: { slug: string; name: string; price_cents: number; currency: string } | null
  features: Record<string, PlanFeature>
}
