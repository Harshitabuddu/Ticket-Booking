import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import type { EventItem } from '../types'
import EventCard from './EventCard'

export default function EventsPage({ notify }: { notify: (msg: string, ok?: boolean) => void }) {
  const [events, setEvents] = useState<EventItem[]>([])

  const load = useCallback(() => api<EventItem[]>('/api/events').then(setEvents), [])
  useEffect(() => {
    load()
  }, [load])

  const book = async (eventId: number, quantity: number) => {
    try {
      await api(`/api/events/${eventId}/bookings`, { method: 'POST', body: { quantity } })
      notify(`Booked ${quantity} ticket(s)!`)
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Booking failed', false)
    }
    load() // refresh seat counts either way
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {events.length === 0 && <p className="text-slate-500">No events yet.</p>}
      {events.map((e) => (
        <EventCard key={e.id} event={e} onBook={book} />
      ))}
    </div>
  )
}
