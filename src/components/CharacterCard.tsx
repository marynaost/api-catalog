import type { Character } from '../api/characters'

interface CharacterCardProps {
  character: Character
}

export function CharacterCard({ character }: CharacterCardProps) {
  return (
    <article className="overflow-hidden rounded-xl bg-white shadow-lg transition-[background-color] duration-300 dark:bg-slate-800">
      <img
        src={character.image}
        alt={character.name}
        width={300}
        height={300}
        className="aspect-square w-full object-cover"
      />
      <h2 className="p-4 text-center text-lg font-semibold">{character.name}</h2>
    </article>
  )
}
