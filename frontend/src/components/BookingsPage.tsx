import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import type { BookingItem } from '../types'

export default function BookingsPage({ notify }: { notify: (msg: string, ok?: boolean) => void }) {
  const [bookings, setBookings] = useState<BookingItem[]>([])
  const load = useCallback(() => api<BookingItem[]>('/api/bookings').then(setBookings), [])
  useEffect(() => {
    load()
  }, [load])

  const cancel = async (id: number) => {
    try {
      await api(`/api/bookings/${id}`, { method: 'DELETE' })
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
        <li key={b.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
          <div>
            <p className="font-semibold text-slate-900">{b.eventTitle}</p>
            <p className="text-sm text-slate-600">
              {b.quantity} ticket(s) · ₹{b.totalPrice} ·{' '}
              <span className={b.status === 'cancelled' ? 'text-red-600' : 'text-green-600'}>{b.status}</span>
            </p>
          </div>
          {b.status === 'confirmed' && (
            <button className="rounded-lg border border-red-300 px-3 py-1 text-sm text-red-600 hover:bg-red-50" onClick={() => cancel(b.id)}>
              Cancel
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}
