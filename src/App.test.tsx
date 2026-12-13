import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

const ERROR_MESSAGE = 'Could not load characters. Please try again.'

const characters = Array.from({ length: 20 }, (_, index) => ({
  id: index + 1,
  name: `Character ${index + 1}`,
  image: `https://example.com/${index + 1}.jpeg`,
}))

const fetchMock = vi.fn<typeof fetch>()

function successResponse() {
  return Response.json({ info: {}, results: characters })
}

// Like the real fetch: stays pending until its signal aborts.
function pendingFetch(_input: RequestInfo | URL, init?: RequestInit) {
  return new Promise<Response>((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
  })
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  cleanup()
  fetchMock.mockReset()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('App', () => {
  it('shows the title and the loading indicator while data is loading', () => {
    fetchMock.mockImplementation(pendingFetch)
    render(<App />)

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Rick and Morty Catalog')
    expect(screen.getByRole('status').textContent).toBe('Loading characters…')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('shows the first 12 characters with names and images', async () => {
    fetchMock.mockResolvedValue(successResponse())
    render(<App />)

    const images = await screen.findAllByRole<HTMLImageElement>('img')
    const names = screen.getAllByRole('heading', { level: 2 })
    const expected = characters.slice(0, 12)

    expect(images.map((image) => image.src)).toEqual(expected.map(({ image }) => image))
    expect(images.map((image) => image.alt)).toEqual(expected.map(({ name }) => name))
    expect(names.map((name) => name.textContent)).toEqual(expected.map(({ name }) => name))
    expect(screen.queryByRole('status')).toBeNull()
  })

  it.each([
    ['the network fails', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['the API returns HTTP 500', () => Promise.resolve(new Response('{}', { status: 500 }))],
  ])('shows an error message when %s', async (_case, respond) => {
    fetchMock.mockImplementation(respond)
    render(<App />)

    expect((await screen.findByRole('alert')).textContent).toContain(ERROR_MESSAGE)
    expect(screen.queryAllByRole('img')).toHaveLength(0)
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('shows an error message when the request times out', async () => {
    const timeout = new AbortController()
    const timeoutSpy = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(timeout.signal)
    fetchMock.mockImplementation(pendingFetch)
    render(<App />)

    expect(screen.queryByRole('alert')).toBeNull()
    timeout.abort(new DOMException('Timed out', 'TimeoutError'))

    expect((await screen.findByRole('alert')).textContent).toContain(ERROR_MESSAGE)
    expect(timeoutSpy).toHaveBeenCalledWith(10_000)
  })

  it('loads the characters in browsers without AbortSignal.any', async () => {
    vi.spyOn(AbortSignal, 'any').mockImplementation(() => {
      throw new TypeError('AbortSignal.any is not a function')
    })
    fetchMock.mockResolvedValue(successResponse())
    render(<App />)

    expect(await screen.findAllByRole('img')).toHaveLength(12)
  })

  it('loads the characters after a retry', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    fetchMock.mockResolvedValueOnce(successResponse())
    render(<App />)

    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }))

    expect(screen.getByRole('status')).toBeDefined()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(await screen.findAllByRole('img')).toHaveLength(12)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
