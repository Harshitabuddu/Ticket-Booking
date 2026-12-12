import { useState } from 'react'
import type { EventItem } from '../types'

const MAX_TICKETS = 10

interface Props {
  event: EventItem
  onBook: (eventId: number, quantity: number) => void
}

export default function EventCard({ event, onBook }: Props) {
  const [quantity, setQuantity] = useState(1)
  const soldOut = event.availableSeats <= 0
  const options = Array.from({ length: Math.min(MAX_TICKETS, event.availableSeats) }, (_, i) => i + 1)

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-semibold text-slate-900">{event.title}</h3>
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700">
          {event.price === 0 ? 'Free' : `₹${event.price}`}
        </span>
      </div>
      <p className="mt-1 text-sm text-slate-600">
        {event.venue} · {new Date(event.date).toLocaleString()}
      </p>
      <p className={`mt-2 text-sm ${soldOut ? 'font-semibold text-red-600' : 'text-slate-500'}`}>
        {soldOut ? 'Sold out' : `${event.availableSeats} seats left`}
      </p>
      {!soldOut && (
        <div className="mt-4 flex items-center gap-3">
          <label className="text-sm text-slate-700">
            Tickets{' '}
            <select
              className="ml-1 rounded border border-slate-300 px-2 py-1"
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
            >
              {options.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <button
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            onClick={() => onBook(event.id, quantity)}
          >
            Book
          </button>
        </div>
      )}
    </div>
  )
}
