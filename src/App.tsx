import { useEffect, useState } from 'react'
import {
  fetchCharacters,
  type Character,
  type CharactersPage,
  type CharactersQuery,
} from './api/characters'
import { CharacterCard } from './components/CharacterCard'
import { CharacterDialog } from './components/CharacterDialog'
import { ThemeToggle } from './components/ThemeToggle'

const SEARCH_DELAY_MS = 600
const NON_LATIN_LETTER = /(?!\p{Script=Latin})\p{L}/u
const BUTTON_CLASS =
  'cursor-pointer rounded-lg bg-slate-900 px-5 py-2 font-semibold text-white transition-colors duration-300 hover:bg-slate-700 aria-disabled:cursor-not-allowed aria-disabled:opacity-40 dark:bg-lime-400 dark:text-slate-900 dark:hover:bg-lime-300'

type CatalogState =
  | { status: 'loading'; totalPages: number }
  | { status: 'error' }
  | ({ status: 'success' } & CharactersPage)

function App() {
  const [state, setState] = useState<CatalogState>({ status: 'loading', totalPages: 0 })
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState<CharactersQuery>({ name: '', page: 1 })
  const [selected, setSelected] = useState<Character | null>(null)

  useEffect(() => {
    const name = search.trim().replace(/\s+/g, ' ')
    if (name === query.name) return

    const timer = setTimeout(() => loadCharacters({ name, page: 1 }), SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [search, query.name])

  useEffect(() => {
    // Set on cleanup so that a superseded request cannot update the state.
    let ignore = false

    fetchCharacters(query)
      .then((result) => {
        if (!ignore) setState({ status: 'success', ...result })
      })
      .catch(() => {
        if (!ignore) setState({ status: 'error' })
      })

    return () => {
      ignore = true
    }
  }, [query])

  // Always pass a new object: it starts a request even if the values are the same.
  function loadCharacters(nextQuery: CharactersQuery, totalPages = 0) {
    setState({ status: 'loading', totalPages })
    setQuery(nextQuery)
  }

  const totalPages = state.status === 'error' ? 0 : state.totalPages
  const canGoBack = state.status === 'success' && query.page > 1
  const canGoForward = state.status === 'success' && query.page < totalPages

  function changePage(page: number) {
    // Otherwise scroll anchoring opens the new page at its bottom on low screens.
    window.scrollTo(0, 0)
    loadCharacters({ ...query, page }, totalPages)
  }

  return (
    <main className="relative min-h-screen px-4 py-10">
      <ThemeToggle />
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-10 text-center text-4xl font-bold">Rick and Morty Catalog</h1>

        <input
          type="search"
          aria-label="Search characters by name"
          placeholder="Search by name"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="mx-auto mb-10 block w-full max-w-md rounded-lg border border-stone-500 bg-white px-4 py-2 transition-[background-color,border-color] duration-300 placeholder:text-current/60 dark:border-slate-600 dark:bg-slate-800"
        />

        {state.status === 'loading' && (
          <div role="status" className="flex flex-col items-center gap-4 py-16">
            <div
              aria-hidden="true"
              className="size-12 animate-spin rounded-full border-4 border-stone-400 border-t-slate-900 transition-[border-color] duration-300 dark:border-slate-600 dark:border-t-lime-400"
            />
            <p>Loading characters…</p>
          </div>
        )}

        {state.status === 'error' && (
          <div role="alert" className="flex flex-col items-center gap-4 py-16 text-center">
            <p>Could not load characters. Please try again.</p>
            <button
              type="button"
              onClick={() => loadCharacters({ ...query })}
              className={BUTTON_CLASS}
            >
              Try again
            </button>
          </div>
        )}

        {state.status === 'success' && state.characters.length === 0 && (
          <div role="status" className="py-16 text-center">
            <p className="break-words">No characters found for “{query.name}”.</p>
            {NON_LATIN_LETTER.test(query.name) && (
              <p className="mt-2">Please type the name in English, for example “Rick”.</p>
            )}
          </div>
        )}

        {state.status === 'success' && state.characters.length > 0 && (
          <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {state.characters.map((character) => (
              <li key={character.id}>
                <CharacterCard character={character} onOpen={() => setSelected(character)} />
              </li>
            ))}
          </ul>
        )}

        {/* Stays mounted while a page loads, and uses aria-disabled instead of disabled,
            so that the pressed button keeps the keyboard focus. */}
        {totalPages > 1 && (
          <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-4">
            <button
              type="button"
              aria-disabled={!canGoBack}
              onClick={() => canGoBack && changePage(query.page - 1)}
              className={BUTTON_CLASS}
            >
              Previous
            </button>
            <span>
              Page {query.page} of {totalPages}
            </span>
            <button
              type="button"
              aria-disabled={!canGoForward}
              onClick={() => canGoForward && changePage(query.page + 1)}
              className={BUTTON_CLASS}
            >
              Next
            </button>
          </nav>
        )}
      </div>

      {selected && <CharacterDialog character={selected} onClose={() => setSelected(null)} />}
    </main>
  )
}

export default App
