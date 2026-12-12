import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { api, ApiError, tokenStore } from './api'

const respond = (status: number, body: unknown) =>
  vi.fn().mockResolvedValue({ ok: status < 400, status, json: async () => body })

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

it('sends the stored JWT as a Bearer token', async () => {
  const fetchMock = respond(200, [])
  vi.stubGlobal('fetch', fetchMock)
  tokenStore.set('abc')
  await api('/api/events')
  expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer abc')
})

it('sends JSON bodies with a content-type header', async () => {
  const fetchMock = respond(201, {})
  vi.stubGlobal('fetch', fetchMock)
  await api('/api/auth/register', { method: 'POST', body: { name: 'A' } })
  const init = fetchMock.mock.calls[0][1]
  expect(init.method).toBe('POST')
  expect(init.headers['Content-Type']).toBe('application/json')
  expect(init.body).toBe('{"name":"A"}')
})

it('throws an ApiError carrying the server message and status', async () => {
  vi.stubGlobal('fetch', respond(409, { error: 'Only 2 seat(s) left' }))
  await expect(api('/api/events/1/bookings', { method: 'POST', body: { quantity: 5 } })).rejects.toMatchObject({
    status: 409,
    message: 'Only 2 seat(s) left',
  })
  await expect(api('/x')).rejects.toBeInstanceOf(ApiError)
})
