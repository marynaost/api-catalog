import { act, cleanup, configure, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

// The search waits for a typing pause, so the default 1 second is too tight.
configure({ asyncUtilTimeout: 3000 })

const ERROR_MESSAGE = 'Could not load characters. Please try again.'

const characters = Array.from({ length: 20 }, (_, index) => ({
  id: index + 1,
  name: `Character ${index + 1}`,
  image: `https://example.com/${index + 1}.jpeg`,
}))

const fetchMock = vi.fn<typeof fetch>()
const scrollToMock = vi.fn()

function successResponse(results = characters, pages = 1) {
  return Response.json({ info: { pages }, results })
}

function notFoundResponse() {
  return Response.json({ error: 'There is nothing here' }, { status: 404 })
}

function character(id: number, name: string) {
  return { id, name, image: `https://example.com/${id}.jpeg` }
}

function typeSearch(value: string) {
  fireEvent.change(screen.getByRole('searchbox'), { target: { value } })
}

function button(name: string) {
  return screen.getByRole<HTMLButtonElement>('button', { name })
}

function isDisabled(name: string) {
  return button(name).getAttribute('aria-disabled') === 'true'
}

function requestedParams() {
  return fetchMock.mock.calls.map(([input]) =>
    Object.fromEntries(new URL(String(input)).searchParams),
  )
}

// Like the real fetch: stays pending until its signal aborts.
function pendingFetch(_input: RequestInfo | URL, init?: RequestInit) {
  return new Promise<Response>((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
  })
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  // jsdom does not implement scrolling.
  vi.stubGlobal('scrollTo', scrollToMock)
})

afterEach(() => {
  cleanup()
  fetchMock.mockReset()
  scrollToMock.mockReset()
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

  it('shows the 20 characters of the first page with names and images', async () => {
    fetchMock.mockResolvedValue(successResponse())
    render(<App />)

    const images = await screen.findAllByRole<HTMLImageElement>('img')
    const names = screen.getAllByRole('heading', { level: 2 })

    expect(images.map((image) => image.src)).toEqual(characters.map(({ image }) => image))
    expect(images.map((image) => image.alt)).toEqual(characters.map(({ name }) => name))
    expect(names.map((name) => name.textContent)).toEqual(characters.map(({ name }) => name))
    expect(requestedParams()).toEqual([{ page: '1' }])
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

    expect(await screen.findAllByRole('img')).toHaveLength(20)
  })

  it('loads the characters after a retry', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    fetchMock.mockResolvedValueOnce(successResponse())
    render(<App />)

    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }))

    expect(screen.getByRole('status')).toBeDefined()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(await screen.findAllByRole('img')).toHaveLength(20)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})

describe('search', () => {
  it('sends one request with the typed name and shows the matches', async () => {
    fetchMock.mockResolvedValueOnce(successResponse())
    fetchMock.mockResolvedValueOnce(successResponse([character(1, 'Rick Sanchez')]))
    render(<App />)
    await screen.findByAltText('Character 1')

    for (const value of ['R', 'Ri', 'Ric', 'Rick', ' Rick ']) typeSearch(value)

    expect(await screen.findByAltText('Rick Sanchez')).toBeDefined()
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(requestedParams()).toEqual([{ page: '1' }, { page: '1', name: 'Rick' }])
  })

  it.each([
    ['zzzzqq', false],
    ['Рік', true],
  ])('shows a not-found message for %s', async (name, hasEnglishHint) => {
    fetchMock.mockResolvedValueOnce(successResponse())
    fetchMock.mockResolvedValueOnce(notFoundResponse())
    render(<App />)
    typeSearch(name)

    expect(await screen.findByText(`No characters found for “${name}”.`)).toBeDefined()
    expect(screen.queryByText(/type the name in English/) !== null).toBe(hasEnglishHint)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryAllByRole('img')).toHaveLength(0)
    expect(screen.queryByRole('navigation')).toBeNull()
  })

  it('repeats the same search after an error', async () => {
    fetchMock.mockResolvedValueOnce(successResponse())
    fetchMock.mockResolvedValueOnce(new Response('{}', { status: 500 }))
    fetchMock.mockResolvedValueOnce(successResponse([character(1, 'Rick Sanchez')]))
    render(<App />)
    typeSearch('Rick')

    expect((await screen.findByRole('alert')).textContent).toContain(ERROR_MESSAGE)
    fireEvent.click(button('Try again'))

    expect(await screen.findByAltText('Rick Sanchez')).toBeDefined()
    expect(requestedParams().slice(1)).toEqual([
      { page: '1', name: 'Rick' },
      { page: '1', name: 'Rick' },
    ])
  })

  it('ignores a late response to the previous search', async () => {
    let resolveOldSearch!: (response: Response) => void
    fetchMock.mockResolvedValueOnce(successResponse())
    fetchMock.mockReturnValueOnce(new Promise((resolve) => (resolveOldSearch = resolve)))
    fetchMock.mockResolvedValueOnce(successResponse([character(2, 'Morty Smith')]))
    render(<App />)
    await screen.findByAltText('Character 1')

    typeSearch('Rick')
    await screen.findByText('Loading characters…')
    typeSearch('Morty')
    await screen.findByAltText('Morty Smith')
    await act(async () => {
      resolveOldSearch(successResponse([character(1, 'Rick Sanchez')]))
      // Let the whole promise chain of the old request finish.
      await new Promise((resolve) => setTimeout(resolve, 0))
    })

    expect(screen.getByAltText('Morty Smith')).toBeDefined()
    expect(screen.queryByAltText('Rick Sanchez')).toBeNull()
  })

  it('treats repeated spaces in the name as one', async () => {
    fetchMock.mockResolvedValueOnce(successResponse())
    fetchMock.mockResolvedValueOnce(successResponse([character(1, 'Rick Sanchez')]))
    render(<App />)
    typeSearch('Rick  Sanchez')

    await screen.findByAltText('Rick Sanchez')
    expect(requestedParams().at(-1)).toEqual({ page: '1', name: 'Rick Sanchez' })
  })

  it('returns to the whole catalog when the field is cleared', async () => {
    fetchMock.mockImplementation(async (input) =>
      String(input).includes('name=') ? notFoundResponse() : successResponse(),
    )
    render(<App />)
    typeSearch('zzzzqq')
    await screen.findByText(/No characters found/)
    typeSearch('')

    expect(await screen.findAllByRole('img')).toHaveLength(20)
    expect(requestedParams().at(-1)).toEqual({ page: '1' })
  })
})

describe('pagination', () => {
  it('opens the next and previous pages of a search', async () => {
    fetchMock.mockImplementation(async () => successResponse(characters, 2))
    render(<App />)
    await screen.findByText('Page 1 of 2')
    typeSearch('Rick')
    await screen.findByText('Loading characters…')

    await screen.findAllByRole('img')
    expect(screen.getByText('Page 1 of 2')).toBeDefined()
    expect(isDisabled('Previous')).toBe(true)
    expect(isDisabled('Next')).toBe(false)
    fireEvent.click(button('Next'))

    await screen.findAllByRole('img')
    expect(screen.getByText('Page 2 of 2')).toBeDefined()
    expect(isDisabled('Previous')).toBe(false)
    expect(isDisabled('Next')).toBe(true)
    fireEvent.click(button('Previous'))

    await screen.findAllByRole('img')
    expect(screen.getByText('Page 1 of 2')).toBeDefined()
    expect(requestedParams().slice(1)).toEqual([
      { page: '1', name: 'Rick' },
      { page: '2', name: 'Rick' },
      { page: '1', name: 'Rick' },
    ])
  })

  it('keeps the keyboard focus on the button while pages change', async () => {
    fetchMock.mockImplementation(async () => successResponse(characters, 3))
    render(<App />)
    await screen.findAllByRole('img')
    const next = button('Next')
    next.focus()

    fireEvent.click(next)
    expect(screen.getByText('Loading characters…')).toBeDefined()
    expect(document.activeElement).toBe(next)
    // A click while the page is loading must not skip a page.
    fireEvent.click(next)

    await screen.findAllByRole('img')
    expect(document.activeElement).toBe(next)
    fireEvent.click(next)

    // Next is unavailable on the last page, but it must not lose the focus.
    await screen.findAllByRole('img')
    expect(document.activeElement).toBe(next)
    fireEvent.click(next)
    expect(requestedParams()).toEqual([{ page: '1' }, { page: '2' }, { page: '3' }])
  })

  it('scrolls to the top when the page changes', async () => {
    fetchMock.mockImplementation(async () => successResponse(characters, 2))
    render(<App />)
    await screen.findAllByRole('img')
    expect(scrollToMock).not.toHaveBeenCalled()

    fireEvent.click(button('Next'))
    expect(scrollToMock).toHaveBeenCalledExactlyOnceWith(0, 0)
    await screen.findAllByRole('img')
  })

  it('starts a new search from the first page', async () => {
    fetchMock.mockImplementation(async () => successResponse(characters, 3))
    render(<App />)
    await screen.findByText('Page 1 of 3')
    fireEvent.click(button('Next'))
    await screen.findByText('Page 2 of 3')
    typeSearch('Rick')

    await screen.findByText('Page 1 of 3')
    expect(requestedParams().at(-1)).toEqual({ page: '1', name: 'Rick' })
  })

  it('is hidden when there is only one page', async () => {
    fetchMock.mockResolvedValue(successResponse())
    render(<App />)
    await screen.findAllByRole('img')

    expect(screen.queryByRole('navigation')).toBeNull()
  })
})
