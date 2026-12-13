import { useEffect, useState } from 'react'
import { fetchCharacters, type Character } from './api/characters'
import { CharacterCard } from './components/CharacterCard'

type CatalogState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'success'; characters: Character[] }

function App() {
  const [state, setState] = useState<CatalogState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    // Set on cleanup so that a superseded request cannot update the state.
    let ignore = false

    fetchCharacters()
      .then((characters) => {
        if (!ignore) setState({ status: 'success', characters })
      })
      .catch(() => {
        if (!ignore) setState({ status: 'error' })
      })

    return () => {
      ignore = true
    }
  }, [attempt])

  function handleRetry() {
    setState({ status: 'loading' })
    setAttempt((current) => current + 1)
  }

  return (
    <main className="min-h-screen bg-slate-900 px-4 py-10 text-slate-100">
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-10 text-center text-4xl font-bold">Rick and Morty Catalog</h1>

        {state.status === 'loading' && (
          <div role="status" className="flex flex-col items-center gap-4 py-16">
            <div
              aria-hidden="true"
              className="size-12 animate-spin rounded-full border-4 border-slate-600 border-t-lime-400"
            />
            <p>Loading characters…</p>
          </div>
        )}

        {state.status === 'error' && (
          <div role="alert" className="flex flex-col items-center gap-4 py-16 text-center">
            <p>Could not load characters. Please try again.</p>
            <button
              type="button"
              onClick={handleRetry}
              className="cursor-pointer rounded-lg bg-lime-400 px-5 py-2 font-semibold text-slate-900 hover:bg-lime-300"
            >
              Try again
            </button>
          </div>
        )}

        {state.status === 'success' && (
          <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {state.characters.map((character) => (
              <li key={character.id}>
                <CharacterCard character={character} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  )
}

export default App
