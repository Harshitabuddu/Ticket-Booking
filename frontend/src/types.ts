export type Role = 'user' | 'admin'

export interface User {
  id: number
  name: string
  email: string
  role: Role
}

export interface EventItem {
  id: number
  title: string
  venue: string
  date: string
  price: number
  capacity: number
  availableSeats: number
}

export interface BookingItem {
  id: number
  eventId: number
  eventTitle: string
  quantity: number
  status: 'confirmed' | 'cancelled'
  totalPrice: number
}
