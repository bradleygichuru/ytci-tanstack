import { describe, it, expect } from 'vitest'
import { campaignSchema } from '../campaign.schema'

// start_date is NOT NULL in the campaigns table, so the schema requires it.
const VALID_DATE = '2026-06-01'

describe('campaignSchema', () => {
  it('accepts valid home_banner input', () => {
    const result = campaignSchema.safeParse({ title: 'Summer Campaign', type: 'home_banner', startDate: VALID_DATE })
    expect(result.success).toBe(true)
  })

  it('rejects empty title', () => {
    const result = campaignSchema.safeParse({ title: '', type: 'home_banner', startDate: VALID_DATE })
    expect(result.success).toBe(false)
  })

  it('rejects missing type', () => {
    const result = campaignSchema.safeParse({ title: 'Test', startDate: VALID_DATE })
    expect(result.success).toBe(false)
  })

  it('rejects missing startDate (NOT NULL in the campaigns table)', () => {
    const result = campaignSchema.safeParse({ title: 'Test', type: 'home_banner' })
    expect(result.success).toBe(false)
  })

  it('requires destinationId for featured_destination', () => {
    const result = campaignSchema.safeParse({ title: 'Test', type: 'featured_destination', startDate: VALID_DATE })
    expect(result.success).toBe(false)
  })

  it('requires audience for push_notification', () => {
    const result = campaignSchema.safeParse({ title: 'Test', type: 'push_notification', startDate: VALID_DATE })
    expect(result.success).toBe(false)
  })

  it('fills defaults', () => {
    const result = campaignSchema.parse({ title: 'Test', type: 'home_banner', startDate: VALID_DATE })
    expect(result.status).toBe('draft')
  })
})