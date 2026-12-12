import { describe, expect, it } from 'vitest'
import { buildSearchQuery, canCancel, isStarted } from './rules'
import type { BookingItem } from './types'

const now = new Date('2030-06-01T12:00:00Z')

describe('isStarted', () => {
  it('is true when the event time has passed, false when it is still ahead', () => {
    expect(isStarted('2030-06-01T11:59:59Z', now)).toBe(true)
    expect(isStarted('2030-06-01T12:00:00Z', now)).toBe(true) // starting right now counts as started
    expect(isStarted('2030-06-01T12:00:01Z', now)).toBe(false)
  })
})

describe('canCancel', () => {
  const booking: BookingItem = {
    id: 1, eventId: 1, eventName: 'Rock', eventDate: '2030-07-01T18:00:00Z', tickets: 2,
    status: 'confirmed', ticketPrice: 100, totalPrice: 200, bookedAt: '2030-05-01T10:00:00Z',
  }
  it('allows cancelling a confirmed booking for a future event', () => {
    expect(canCancel(booking, now)).toBe(true)
  })
  it('does not allow cancelling an already cancelled booking', () => {
    expect(canCancel({ ...booking, status: 'cancelled' }, now)).toBe(false)
  })
  it('does not allow cancelling once the event has started', () => {
    expect(canCancel({ ...booking, eventDate: '2030-05-31T18:00:00Z' }, now)).toBe(false)
  })
})

describe('buildSearchQuery', () => {
  it('keeps only filled-in filters and trims them', () => {
    expect(buildSearchQuery({ name: ' rock ', venue: '', category: 'concert', dateFrom: '', dateTo: '', minPrice: '100', maxPrice: '' }))
      .toBe('name=rock&category=concert&minPrice=100')
  })
  it('returns an empty string when nothing is filled in', () => {
    expect(buildSearchQuery({ name: '', venue: '', category: '', dateFrom: '', dateTo: '', minPrice: '', maxPrice: '' })).toBe('')
  })
  it('URL-encodes values', () => {
    expect(buildSearchQuery({ name: 'a&b', venue: '', category: '', dateFrom: '', dateTo: '', minPrice: '', maxPrice: '' })).toBe('name=a%26b')
  })
})
