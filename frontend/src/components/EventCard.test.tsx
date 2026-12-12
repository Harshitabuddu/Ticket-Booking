import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import EventCard from './EventCard'
import type { EventItem } from '../types'

const base: EventItem = {
  id: 1, title: 'Rock Night', venue: 'City Arena', date: '2030-01-01T18:00:00.000Z',
  price: 499, capacity: 100, availableSeats: 40,
}

it('shows event details and seats left', () => {
  render(<EventCard event={base} onBook={vi.fn()} />)
  expect(screen.getByText('Rock Night')).toBeInTheDocument()
  expect(screen.getByText(/City Arena/)).toBeInTheDocument()
  expect(screen.getByText(/40 seats left/)).toBeInTheDocument()
})

it('shows "Free" for a zero price', () => {
  render(<EventCard event={{ ...base, price: 0 }} onBook={vi.fn()} />)
  expect(screen.getByText('Free')).toBeInTheDocument()
})

it('books the chosen quantity', async () => {
  const onBook = vi.fn()
  render(<EventCard event={base} onBook={onBook} />)
  await userEvent.selectOptions(screen.getByLabelText(/tickets/i), '3')
  await userEvent.click(screen.getByRole('button', { name: /book/i }))
  expect(onBook).toHaveBeenCalledWith(1, 3)
})

it('is disabled and says "Sold out" when no seats remain', () => {
  render(<EventCard event={{ ...base, availableSeats: 0 }} onBook={vi.fn()} />)
  expect(screen.getByText(/sold out/i)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /book/i })).not.toBeInTheDocument()
})

it('offers at most 10 tickets, or fewer if fewer seats remain', () => {
  const { rerender } = render(<EventCard event={base} onBook={vi.fn()} />)
  expect(screen.getAllByRole('option')).toHaveLength(10)
  rerender(<EventCard event={{ ...base, availableSeats: 2 }} onBook={vi.fn()} />)
  expect(screen.getAllByRole('option')).toHaveLength(2)
})
