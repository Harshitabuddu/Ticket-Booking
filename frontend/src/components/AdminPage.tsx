import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api } from '../api'
import type { EventItem } from '../types'

const empty = { title: '', venue: '', date: '', price: '0', capacity: '50' }

export default function AdminPage({ notify }: { notify: (msg: string, ok?: boolean) => void }) {
  const [events, setEvents] = useState<EventItem[]>([])
  const [form, setForm] = useState(empty)
  const load = useCallback(() => api<EventItem[]>('/api/events').then(setEvents), [])
  useEffect(() => {
    load()
  }, [load])

  const set = (key: keyof typeof empty) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value })

  const create = async (e: FormEvent) => {
    e.preventDefault()
    try {
      await api('/api/events', {
        method: 'POST',
        body: {
          title: form.title,
          venue: form.venue,
          date: form.date ? new Date(form.date).toISOString() : '',
          price: Number(form.price),
          capacity: Number(form.capacity),
        },
      })
      notify('Event created')
      setForm(empty)
      load()
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not create event', false)
    }
  }

  const remove = async (id: number) => {
    try {
      await api(`/api/events/${id}`, { method: 'DELETE' })
      notify('Event deleted')
      load()
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete event', false)
    }
  }

  const input = 'rounded-lg border border-slate-300 px-3 py-2'
  return (
    <div className="space-y-8">
      <form onSubmit={create} className="grid gap-3 rounded-xl bg-white p-5 shadow-sm sm:grid-cols-2">
        <h2 className="text-lg font-semibold sm:col-span-2">Create event</h2>
        <input className={input} placeholder="Title" value={form.title} onChange={set('title')} />
        <input className={input} placeholder="Venue" value={form.venue} onChange={set('venue')} />
        <input className={input} type="datetime-local" value={form.date} onChange={set('date')} />
        <input className={input} type="number" min="0" placeholder="Price" value={form.price} onChange={set('price')} />
        <input className={input} type="number" min="1" placeholder="Capacity" value={form.capacity} onChange={set('capacity')} />
        <button className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700">Create</button>
      </form>
      <ul className="space-y-3">
        {events.map((ev) => (
          <li key={ev.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
            <div>
              <p className="font-semibold text-slate-900">{ev.title}</p>
              <p className="text-sm text-slate-600">
                {ev.venue} · {ev.capacity - ev.availableSeats}/{ev.capacity} booked
              </p>
            </div>
            <button className="rounded-lg border border-red-300 px-3 py-1 text-sm text-red-600 hover:bg-red-50" onClick={() => remove(ev.id)}>
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
