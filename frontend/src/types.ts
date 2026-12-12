export type Role = 'user' | 'admin'

export interface User {
  id: number
  name: string
  email: string
  role: Role
}

export interface EventItem {
  id: number
  code: string
  name: string
  venue: string
  category: string
  date: string
  price: number
  seatsAvailable: number
}

export interface BookingItem {
  id: number
  eventId: number
  eventName: string
  eventDate: string
  tickets: number
  status: 'confirmed' | 'cancelled'
  ticketPrice: number
  totalPrice: number
  bookedAt: string
}

export interface SearchFilters {
  name: string
  venue: string
  category: string
  dateFrom: string
  dateTo: string
  minPrice: string
  maxPrice: string
}
