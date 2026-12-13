const CHARACTERS_URL = 'https://rickandmortyapi.com/api/character'
const REQUEST_TIMEOUT_MS = 10_000

export interface Character {
  id: number
  name: string
  image: string
  status?: string | null
  species?: string | null
  type?: string | null
  gender?: string | null
  origin?: { name?: string | null } | null
  location?: { name?: string | null } | null
  /** Episode URLs, for example https://rickandmortyapi.com/api/episode/28. */
  episode?: string[] | null
}

export interface CharactersQuery {
  name: string
  page: number
}

export interface CharactersPage {
  characters: Character[]
  totalPages: number
}

interface CharactersResponse {
  info: { pages: number }
  results: Character[]
}

export async function fetchCharacters({ name, page }: CharactersQuery): Promise<CharactersPage> {
  const params = new URLSearchParams({ page: String(page) })
  if (name) params.set('name', name)

  const response = await fetch(`${CHARACTERS_URL}?${params}`, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })

  // The API answers 404 when no character matches the name.
  if (name && response.status === 404) {
    return { characters: [], totalPages: 0 }
  }

  if (!response.ok) {
    throw new Error(`Characters request failed with status ${response.status}`)
  }

  const data: CharactersResponse = await response.json()
  return { characters: data.results, totalPages: data.info.pages }
}
