import { describe, expect, it } from 'vitest'
import type { AuditEntry, PlanOverview } from '@/lib/types'
import { groupByDay, planSummary } from '../summary'

const overview = (customers: number, users: number, userLimit = 15): PlanOverview => ({
  plan: { slug: 'growth', name: 'Growth', price_cents: 4900, currency: 'USD' },
  features: {
    customers: { enabled: true, limit: 5000, used: customers },
    users: { enabled: true, limit: userLimit, used: users },
  },
})

describe('planSummary', () => {
  it('says how things stand when there is room', () => {
    expect(planSummary(overview(64, 6))).toEqual({
      headline: '64 customers and 6 people on the team, well within the Growth plan.',
      detail: null,
      tone: 'ok',
    })
  })

  it('leads with a limit that is nearly reached', () => {
    const s = planSummary(overview(64, 14))
    expect(s.tone).toBe('warn')
    expect(s.headline).toBe('Team seats are almost used up: 1 left on the Growth plan.')
  })

  it('says none are left at the limit', () => {
    expect(planSummary(overview(64, 15)).headline).toContain('none left')
  })
})

describe('groupByDay', () => {
  const entry = (id: number, iso: string) => ({ id, created_at: iso }) as AuditEntry
  const now = new Date(2026, 11, 8, 15, 0)

  it('groups entries under today, yesterday and older dates', () => {
    const days = groupByDay(
      [
        entry(1, new Date(2026, 11, 8, 14, 0).toISOString()),
        entry(2, new Date(2026, 11, 8, 9, 0).toISOString()),
        entry(3, new Date(2026, 11, 7, 18, 0).toISOString()),
        entry(4, new Date(2026, 11, 5, 11, 0).toISOString()),
      ],
      now,
    )
    expect(days.map((d) => [d.label, d.entries.map((e) => e.id)])).toEqual([
      ['Today', [1, 2]],
      ['Yesterday', [3]],
      ['Sat 5 Dec', [4]],
    ])
  })
})
