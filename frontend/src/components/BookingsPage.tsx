import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import { canCancel, formatPrice } from '../rules'
import type { BookingItem } from '../types'

export default function BookingsPage({ notify }: { notify: (msg: string, ok?: boolean) => void }) {
  const [bookings, setBookings] = useState<BookingItem[]>([])
  const load = useCallback(() => api<BookingItem[]>('/api/bookings/me').then(setBookings), [])
  useEffect(() => {
    load()
  }, [load])

  const cancel = async (id: number) => {
    try {
      await api(`/api/bookings/${id}/cancel`, { method: 'POST' })
      notify('Booking cancelled')
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not cancel', false)
    }
    load()
  }

  if (bookings.length === 0) return <p className="text-slate-500">You have no bookings yet.</p>
  return (
    <ul className="space-y-3">
      {bookings.map((b) => (
        <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <div>
            <p className="font-semibold text-slate-900">{b.eventName}</p>
            <p className="text-sm text-slate-600">
              🗓️ {new Date(b.eventDate).toLocaleString()} · {b.tickets} × {formatPrice(b.ticketPrice)} = <strong>{formatPrice(b.totalPrice)}</strong>
            </p>
            <p className="text-xs text-slate-400">
              Booked {new Date(b.bookedAt).toLocaleString()} ·{' '}
              <span className={b.status === 'cancelled' ? 'font-semibold text-red-600' : 'font-semibold text-green-600'}>{b.status}</span>
            </p>
          </div>
          {canCancel(b) && (
            <button className="rounded-lg border border-red-300 px-3 py-1 text-sm text-red-600 hover:bg-red-50" onClick={() => cancel(b.id)}>
              Cancel
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}
