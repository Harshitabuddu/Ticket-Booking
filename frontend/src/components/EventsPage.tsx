import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api } from '../api'
import { buildSearchQuery, CATEGORIES } from '../rules'
import type { EventItem, SearchFilters } from '../types'
import EventCard from './EventCard'

const EMPTY: SearchFilters = { name: '', venue: '', category: '', dateFrom: '', dateTo: '', minPrice: '', maxPrice: '' }

export default function EventsPage({ notify }: { notify: (msg: string, ok?: boolean) => void }) {
  const [events, setEvents] = useState<EventItem[]>([])
  const [filters, setFilters] = useState<SearchFilters>(EMPTY)
  const [applied, setApplied] = useState<SearchFilters>(EMPTY)

  const load = useCallback(async () => {
    const query = buildSearchQuery(applied)
    try {
      setEvents(await api<EventItem[]>(query ? `/api/events/search?${query}` : '/api/events'))
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not load events', false)
    }
  }, [applied, notify])

  useEffect(() => {
    load()
  }, [load])

  const book = async (eventId: number, tickets: number) => {
    try {
      await api(`/api/events/${eventId}/book`, { method: 'POST', body: { tickets } })
      notify(`Booked ${tickets} ticket(s)!`)
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Booking failed', false)
    }
    load() // refresh seat counts either way
  }

  const set = (key: keyof SearchFilters) => (e: { target: { value: string } }) => setFilters({ ...filters, [key]: e.target.value })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    setApplied(filters)
  }
  const reset = () => {
    setFilters(EMPTY)
    setApplied(EMPTY)
  }

  const field = 'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm'
  return (
    <div>
      <form onSubmit={submit} className="mb-6 grid gap-3 rounded-2xl bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <input className={field} placeholder="Search by name" value={filters.name} onChange={set('name')} />
        <input className={field} placeholder="Venue" value={filters.venue} onChange={set('venue')} />
        <select className={field} value={filters.category} onChange={set('category')} aria-label="Category">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c} className="capitalize">
              {c}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <input className={`${field} w-1/2`} type="number" min="0" placeholder="Min ₹" value={filters.minPrice} onChange={set('minPrice')} />
          <input className={`${field} w-1/2`} type="number" min="0" placeholder="Max ₹" value={filters.maxPrice} onChange={set('maxPrice')} />
        </div>
        <label className="text-xs text-slate-500">
          From
          <input className={`${field} mt-1 w-full`} type="date" value={filters.dateFrom} onChange={set('dateFrom')} />
        </label>
        <label className="text-xs text-slate-500">
          To
          <input className={`${field} mt-1 w-full`} type="date" value={filters.dateTo} onChange={set('dateTo')} />
        </label>
        <div className="flex items-end gap-2 sm:col-span-2">
          <button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">Search</button>
          <button type="button" className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100" onClick={reset}>
            Reset
          </button>
        </div>
      </form>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {events.length === 0 && <p className="text-slate-500">No upcoming events found.</p>}
        {events.map((e) => (
          <EventCard key={e.id} event={e} onBook={book} />
        ))}
      </div>
    </div>
  )
}
