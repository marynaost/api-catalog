const CHARACTERS_URL = 'https://rickandmortyapi.com/api/character'
const CHARACTERS_LIMIT = 12
const REQUEST_TIMEOUT_MS = 10_000

export interface Character {
  id: number
  name: string
  image: string
}

interface CharactersResponse {
  results: Character[]
}

export async function fetchCharacters(): Promise<Character[]> {
  const response = await fetch(CHARACTERS_URL, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })

  if (!response.ok) {
    throw new Error(`Characters request failed with status ${response.status}`)
  }

  const data: CharactersResponse = await response.json()
  return data.results.slice(0, CHARACTERS_LIMIT)
}
