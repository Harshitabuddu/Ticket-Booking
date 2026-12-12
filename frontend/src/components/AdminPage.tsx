import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api } from '../api'
import { CATEGORIES } from '../rules'
import type { EventItem } from '../types'

const empty = { code: '', name: '', venue: '', category: 'concert', date: '', price: '0', seatsAvailable: '50' }

// <input type="datetime-local"> wants local time without a timezone suffix.
const toLocalInput = (iso: string) => {
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export default function AdminPage({ notify }: { notify: (msg: string, ok?: boolean) => void }) {
  const [events, setEvents] = useState<EventItem[]>([])
  const [form, setForm] = useState(empty)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [seatsToAdd, setSeatsToAdd] = useState<Record<number, string>>({})
  const load = useCallback(() => api<EventItem[]>('/api/events').then(setEvents), [])
  useEffect(() => {
    load()
  }, [load])

  const set = (key: keyof typeof empty) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value })
  const fail = (err: unknown, fallback: string) => notify(err instanceof Error ? err.message : fallback, false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const details = {
      code: form.code,
      name: form.name,
      venue: form.venue,
      category: form.category,
      date: form.date ? new Date(form.date).toISOString() : '',
      price: Number(form.price),
    }
    try {
      if (editingId === null) {
        await api('/api/events', { method: 'POST', body: { ...details, seatsAvailable: Number(form.seatsAvailable) } })
        notify('Event created')
      } else {
        await api(`/api/events/${editingId}`, { method: 'PUT', body: details })
        notify('Event updated')
      }
      setForm(empty)
      setEditingId(null)
      load()
    } catch (err) {
      fail(err, 'Could not save event')
    }
  }

  const startEdit = (ev: EventItem) => {
    setEditingId(ev.id)
    setForm({ ...ev, date: toLocalInput(ev.date), price: String(ev.price), seatsAvailable: String(ev.seatsAvailable) })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const remove = async (id: number) => {
    try {
      await api(`/api/events/${id}`, { method: 'DELETE' })
      notify('Event deleted')
      load()
    } catch (err) {
      fail(err, 'Could not delete event')
    }
  }

  const addSeats = async (id: number) => {
    try {
      await api(`/api/events/${id}/add-seats`, { method: 'POST', body: { seats: Number(seatsToAdd[id]) } })
      notify('Seats added')
      setSeatsToAdd({ ...seatsToAdd, [id]: '' })
      load()
    } catch (err) {
      fail(err, 'Could not add seats')
    }
  }

  const input = 'rounded-lg border border-slate-300 px-3 py-2 text-sm'
  return (
    <div className="space-y-8">
      <form onSubmit={submit} className="grid gap-3 rounded-2xl bg-white p-5 shadow-sm sm:grid-cols-2">
        <h2 className="text-lg font-semibold sm:col-span-2">{editingId === null ? 'Create event' : 'Edit event'}</h2>
        <input className={input} placeholder="Event code (unique, e.g. ROCK-01)" value={form.code} onChange={set('code')} />
        <input className={input} placeholder="Name" value={form.name} onChange={set('name')} />
        <input className={input} placeholder="Venue" value={form.venue} onChange={set('venue')} />
        <select className={input} value={form.category} onChange={set('category')} aria-label="Category">
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input className={input} type="datetime-local" value={form.date} onChange={set('date')} aria-label="Date and time" />
        <input className={input} type="number" min="0" placeholder="Ticket price" value={form.price} onChange={set('price')} />
        {editingId === null && (
          <input className={input} type="number" min="0" placeholder="Seats available" value={form.seatsAvailable} onChange={set('seatsAvailable')} />
        )}
        <div className="flex gap-2 sm:col-span-2">
          <button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
            {editingId === null ? 'Create' : 'Save changes'}
          </button>
          {editingId !== null && (
            <button
              type="button"
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm hover:bg-slate-100"
              onClick={() => {
                setEditingId(null)
                setForm(empty)
              }}
            >
              Cancel edit
            </button>
          )}
        </div>
      </form>

      <ul className="space-y-3">
        {events.map((ev) => (
          <li key={ev.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div>
              <p className="font-semibold text-slate-900">
                {ev.name} <span className="text-xs font-normal text-slate-400">({ev.code})</span>
              </p>
              <p className="text-sm text-slate-600">
                {ev.venue} · {ev.category} · {ev.seatsAvailable} seats available
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                className={`${input} w-24`}
                type="number"
                min="1"
                placeholder="+ seats"
                aria-label={`Seats to add to ${ev.name}`}
                value={seatsToAdd[ev.id] ?? ''}
                onChange={(e) => setSeatsToAdd({ ...seatsToAdd, [ev.id]: e.target.value })}
              />
              <button className="rounded-lg border border-indigo-300 px-3 py-1 text-sm text-indigo-700 hover:bg-indigo-50" onClick={() => addSeats(ev.id)}>
                Add seats
              </button>
              <button className="rounded-lg border border-slate-300 px-3 py-1 text-sm hover:bg-slate-100" onClick={() => startEdit(ev)}>
                Edit
              </button>
              <button className="rounded-lg border border-red-300 px-3 py-1 text-sm text-red-600 hover:bg-red-50" onClick={() => remove(ev.id)}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
