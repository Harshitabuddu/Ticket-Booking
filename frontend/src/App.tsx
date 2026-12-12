import { useCallback, useState } from 'react'
import { AuthProvider, useAuth } from './AuthContext'
import AdminPage from './components/AdminPage'
import AuthForm from './components/AuthForm'
import BookingsPage from './components/BookingsPage'
import EventsPage from './components/EventsPage'

type Tab = 'events' | 'bookings' | 'admin'

function Shell() {
  const { user, loading, logout } = useAuth()
  const [tab, setTab] = useState<Tab>('events')
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null)

  const notify = useCallback((msg: string, ok = true) => {
    setToast({ msg, ok })
    setTimeout(() => setToast(null), 3000)
  }, [])

  if (loading) return <p className="p-8 text-slate-500">Loading…</p>
  if (!user) return <AuthForm />

  const tabs: { id: Tab; label: string }[] = [
    { id: 'events', label: 'Events' },
    { id: 'bookings', label: 'My bookings' },
    ...(user.role === 'admin' ? [{ id: 'admin' as Tab, label: 'Admin' }] : []),
  ]

  return (
    <div className="mx-auto max-w-5xl p-6">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">🎟️ Ticket Booking</h1>
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <span>
            {user.name} ({user.role})
          </span>
          <button className="rounded-lg border border-slate-300 px-3 py-1 hover:bg-slate-100" onClick={logout}>
            Log out
          </button>
        </div>
      </header>
      <nav className="mb-6 flex gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${tab === t.id ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700 hover:bg-slate-100'}`}
          >
            {t.label}
          </button>
        ))}
      </nav>
      {toast && (
        <div className={`mb-4 rounded-lg px-4 py-2 text-sm ${toast.ok ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {toast.msg}
        </div>
      )}
      {tab === 'events' && <EventsPage notify={notify} />}
      {tab === 'bookings' && <BookingsPage notify={notify} />}
      {tab === 'admin' && user.role === 'admin' && <AdminPage notify={notify} />}
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  )
}
