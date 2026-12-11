import type { AuditEntry, PlanOverview } from '@/lib/types'

interface Summary {
  headline: string
  detail: string | null
  tone: 'ok' | 'warn'
}

const n = (value: number, one: string, many: string) =>
  `${value.toLocaleString('en')} ${value === 1 ? one : many}`

/**
 * One sentence about the company's plan, then the thing to act on if there is one.
 * A limit at 90% or more is what the page leads with.
 */
export function planSummary(overview: PlanOverview): Summary {
  const customers = overview.features.customers
  const users = overview.features.users
  const planName = overview.plan?.name ?? 'current'

  const parts = [
    customers?.enabled ? n(customers.used ?? 0, 'customer', 'customers') : null,
    users?.enabled ? n(users.used ?? 0, 'person', 'people') + ' on the team' : null,
  ].filter(Boolean)

  const tight = [
    { label: 'Team seats', f: users },
    { label: 'Customer records', f: customers },
  ].find(({ f }) => f?.enabled && f.limit && (f.used ?? 0) / f.limit >= 0.9)

  if (tight?.f?.limit) {
    const left = Math.max(0, tight.f.limit - (tight.f.used ?? 0))
    return {
      headline: `${tight.label} are almost used up: ${left === 0 ? 'none' : n(left, 'is', 'are').replace(/ (is|are)$/, '')} left on the ${planName} plan.`,
      detail: 'Move to a bigger plan before the next import or invitation fails.',
      tone: 'warn',
    }
  }

  return {
    headline: parts.length
      ? `${parts.join(' and ')}, well within the ${planName} plan.`
      : `You are on the ${planName} plan.`,
    detail: null,
    tone: 'ok',
  }
}

export interface Day {
  label: string
  entries: AuditEntry[]
}

/** "Today", "Yesterday", then "Mon 7 Dec", newest first, keeping the API's order inside a day. */
export function groupByDay(entries: AuditEntry[], now: Date = new Date()): Day[] {
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const today = startOf(now)
  const days: Day[] = []
  for (const entry of entries) {
    const when = new Date(entry.created_at)
    const diff = Math.round((today - startOf(when)) / 86_400_000)
    const label =
      diff === 0
        ? 'Today'
        : diff === 1
          ? 'Yesterday'
          : when.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
    const last = days.at(-1)
    if (last?.label === label) last.entries.push(entry)
    else days.push({ label, entries: [entry] })
  }
  return days
}
