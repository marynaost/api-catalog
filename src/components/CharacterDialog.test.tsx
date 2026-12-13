import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '../App'

const rick = {
  id: 1,
  name: 'Rick Sanchez',
  image: 'https://example.com/1.jpeg',
  status: 'Alive',
  species: 'Human',
  type: 'Genius',
  gender: 'Male',
  origin: { name: 'Earth (C-137)' },
  location: { name: 'Citadel of Ricks' },
  episode: ['https://example.com/api/episode/1', 'https://example.com/api/episode/28'],
}

// The gender is missing on purpose.
const incomplete = {
  id: 2,
  name: 'Mystery',
  image: 'https://example.com/2.jpeg',
  status: 'unknown',
  species: null,
  type: '',
  origin: { name: 'unknown' },
  location: null,
  episode: [],
}

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  fetchMock.mockResolvedValue(Response.json({ info: { pages: 1 }, results: [rick, incomplete] }))
  vi.stubGlobal('fetch', fetchMock)

  // jsdom does not implement these methods.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
})

afterEach(() => {
  cleanup()
  fetchMock.mockReset()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
})

async function openDialog(name: string) {
  fireEvent.click(await screen.findByRole('button', { name }))
  return screen.getByRole('dialog', { name })
}

function shownDetails(dialog: HTMLElement) {
  const values = within(dialog).queryAllByRole('definition')
  return within(dialog)
    .queryAllByRole('term')
    .map((term, index) => [term.textContent, values[index].textContent])
}

it('shows the details of the clicked character without a new request', async () => {
  render(<App />)
  const dialog = await openDialog('Rick Sanchez')

  expect(within(dialog).getByRole<HTMLImageElement>('img').src).toBe(rick.image)
  expect(within(dialog).getByRole('heading').textContent).toBe('Rick Sanchez')
  expect(shownDetails(dialog)).toEqual([
    ['Status', 'Alive'],
    ['Species', 'Human'],
    ['Type', 'Genius'],
    ['Gender', 'Male'],
    ['Origin', 'Earth (C-137)'],
    ['Location', 'Citadel of Ricks'],
    ['Episodes', '1, 28'],
  ])
  expect(fetchMock).toHaveBeenCalledTimes(1)
})

it('hides missing, null, empty and unknown values', async () => {
  render(<App />)
  const dialog = await openDialog('Mystery')

  expect(shownDetails(dialog)).toEqual([])
  expect(dialog.textContent).toBe('Mystery')
})

it('closes with the button and then opens another character', async () => {
  render(<App />)
  const dialog = await openDialog('Rick Sanchez')
  const closeButton = within(dialog).getByRole('button', { name: 'Close' })

  // The second half of a double click on the card can land on the button.
  fireEvent.click(closeButton, { detail: 2 })
  expect(screen.queryByRole('dialog')).not.toBeNull()

  fireEvent.click(closeButton, { detail: 1 })
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(await openDialog('Mystery')).toBeDefined()
})

it('closes with a click on the backdrop, but not inside the dialog', async () => {
  render(<App />)
  const dialog = await openDialog('Rick Sanchez')
  const text = within(dialog).getByText('Human')

  fireEvent.mouseDown(text)
  fireEvent.click(text)
  expect(screen.queryByRole('dialog')).not.toBeNull()

  // A text selection that starts inside and ends on the backdrop.
  fireEvent.mouseDown(text)
  fireEvent.click(dialog)
  expect(screen.queryByRole('dialog')).not.toBeNull()

  // The second half of a double click on the card lands on the backdrop.
  fireEvent.mouseDown(dialog, { detail: 2 })
  fireEvent.click(dialog, { detail: 2 })
  expect(screen.queryByRole('dialog')).not.toBeNull()

  fireEvent.mouseDown(dialog, { detail: 1 })
  fireEvent.click(dialog, { detail: 1 })
  expect(screen.queryByRole('dialog')).toBeNull()
})
