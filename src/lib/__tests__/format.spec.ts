import { describe, expect, it } from 'vitest'
import { money, timeAgo } from '../format'

describe('timeAgo', () => {
  const now = new Date('2026-12-01T12:00:00Z')

  it('uses the largest fitting unit', () => {
    expect(timeAgo('2026-12-01T11:58:00Z', now)).toBe('2 minutes ago')
    expect(timeAgo('2026-12-01T09:00:00Z', now)).toBe('3 hours ago')
    expect(timeAgo('2026-11-30T12:00:00Z', now)).toBe('yesterday')
  })

  it('says just now for the last minute', () => {
    expect(timeAgo('2026-12-01T11:59:30Z', now)).toBe('just now')
  })
})

describe('money', () => {
  it('formats cents with the currency', () => {
    expect(money(4900, 'USD')).toBe('$49.00')
  })
})
