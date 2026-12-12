import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import EventCard from './EventCard'
import type { EventItem } from '../types'

const base: EventItem = {
  id: 1, code: 'ROCK-01', name: 'Rock Night', venue: 'City Arena', category: 'concert',
  date: '2099-01-01T18:00:00.000Z', price: 499, seatsAvailable: 40,
}

it('shows event details, code, category and seats left', () => {
  render(<EventCard event={base} onBook={vi.fn()} />)
  expect(screen.getByText('Rock Night')).toBeInTheDocument()
  expect(screen.getByText(/City Arena/)).toBeInTheDocument()
  expect(screen.getByText(/ROCK-01/)).toBeInTheDocument()
  expect(screen.getByText(/concert/i)).toBeInTheDocument()
  expect(screen.getByText(/40 seats left/)).toBeInTheDocument()
})

it('shows "Free" for a zero price', () => {
  render(<EventCard event={{ ...base, price: 0 }} onBook={vi.fn()} />)
  expect(screen.getByText('Free')).toBeInTheDocument()
})

it('books the chosen number of tickets', async () => {
  const onBook = vi.fn()
  render(<EventCard event={base} onBook={onBook} />)
  const input = screen.getByLabelText(/tickets/i)
  await userEvent.clear(input)
  await userEvent.type(input, '3')
  await userEvent.click(screen.getByRole('button', { name: /book/i }))
  expect(onBook).toHaveBeenCalledWith(1, 3)
})

it('disables Book and says "Sold out" when no seats remain', () => {
  render(<EventCard event={{ ...base, seatsAvailable: 0 }} onBook={vi.fn()} />)
  expect(screen.getByText(/sold out/i)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /book/i })).toBeDisabled()
})

it('disables Book and says "Started" when the event has already started', () => {
  render(<EventCard event={{ ...base, date: '2000-01-01T18:00:00.000Z' }} onBook={vi.fn()} />)
  expect(screen.getByText(/already started/i)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /book/i })).toBeDisabled()
})

it('disables Book for 0 tickets or more tickets than seats left', async () => {
  render(<EventCard event={{ ...base, seatsAvailable: 5 }} onBook={vi.fn()} />)
  const input = screen.getByLabelText(/tickets/i)
  const button = screen.getByRole('button', { name: /book/i })
  await userEvent.clear(input)
  await userEvent.type(input, '6')
  expect(button).toBeDisabled()
  await userEvent.clear(input)
  await userEvent.type(input, '0')
  expect(button).toBeDisabled()
  await userEvent.clear(input)
  await userEvent.type(input, '5')
  expect(button).toBeEnabled()
})
