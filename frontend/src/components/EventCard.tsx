import { useState } from 'react'
import { formatPrice, isStarted } from '../rules'
import type { EventItem } from '../types'

const CATEGORY_STYLES: Record<string, string> = {
  concert: 'bg-pink-100 text-pink-700',
  conference: 'bg-sky-100 text-sky-700',
  sports: 'bg-emerald-100 text-emerald-700',
  theatre: 'bg-amber-100 text-amber-700',
}

interface Props {
  event: EventItem
  onBook: (eventId: number, tickets: number) => void
}

export default function EventCard({ event, onBook }: Props) {
  const [tickets, setTickets] = useState('1')
  const count = Number(tickets)
  const soldOut = event.seatsAvailable <= 0
  const started = isStarted(event.date)
  const validCount = Number.isInteger(count) && count >= 1 && count <= event.seatsAvailable
  const canBook = !soldOut && !started && validCount

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${CATEGORY_STYLES[event.category] ?? 'bg-slate-100 text-slate-700'}`}>
            {event.category}
          </span>
          <h3 className="mt-2 text-lg font-semibold text-slate-900">{event.name}</h3>
        </div>
        <span className="rounded-full bg-indigo-600 px-3 py-1 text-sm font-semibold text-white">{formatPrice(event.price)}</span>
      </div>
      <p className="mt-1 text-sm text-slate-600">
        📍 {event.venue} · 🗓️ {new Date(event.date).toLocaleString()}
      </p>
      <p className="mt-1 text-xs text-slate-400">Code: {event.code}</p>
      <p className={`mt-2 text-sm ${soldOut || started ? 'font-semibold text-red-600' : 'text-slate-500'}`}>
        {started ? 'Already started' : soldOut ? 'Sold out' : `${event.seatsAvailable} seats left`}
      </p>
      <div className="mt-auto flex items-center gap-3 pt-4">
        <label className="text-sm text-slate-700">
          Tickets{' '}
          <input
            type="number"
            min={1}
            max={event.seatsAvailable}
            className="ml-1 w-20 rounded-lg border border-slate-300 px-2 py-1"
            value={tickets}
            disabled={soldOut || started}
            onChange={(e) => setTickets(e.target.value)}
          />
        </label>
        <button
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          disabled={!canBook}
          onClick={() => onBook(event.id, count)}
        >
          Book
        </button>
      </div>
    </div>
  )
}
