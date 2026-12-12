import type { BookingItem, SearchFilters } from './types'

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre']

/** An event counts as started once its start time is now or in the past. */
export function isStarted(isoDate: string, now: Date = new Date()): boolean {
  return new Date(isoDate).getTime() <= now.getTime()
}

/** Mirrors the backend rule: only confirmed bookings, and only before the event starts. */
export function canCancel(booking: BookingItem, now: Date = new Date()): boolean {
  return booking.status === 'confirmed' && !isStarted(booking.eventDate, now)
}

/** Turns the filter form into a query string, skipping empty fields. */
export function buildSearchQuery(filters: SearchFilters): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    const trimmed = value.trim()
    if (trimmed) params.set(key, trimmed)
  }
  return params.toString()
}

export const formatPrice = (price: number) => (price === 0 ? 'Free' : `₹${price}`)
