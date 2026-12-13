import type { Character } from '../api/characters'

interface CharacterCardProps {
  character: Character
  onOpen: () => void
}

export function CharacterCard({ character, onOpen }: CharacterCardProps) {
  return (
    <article className="group relative overflow-hidden rounded-xl bg-white shadow-lg transition-[background-color] duration-300 dark:bg-slate-800">
      <div className="overflow-hidden">
        <img
          src={character.image}
          alt={character.name}
          width={300}
          height={300}
          className="aspect-square w-full object-cover transition-[scale] duration-300 group-hover:scale-105"
        />
      </div>
      <h2 className="p-4 text-center text-lg font-semibold">
        {/* The ::after layer makes the whole card clickable. */}
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={onOpen}
          className="cursor-pointer outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:outline-3 focus-visible:after:-outline-offset-3 focus-visible:after:outline-slate-900 dark:focus-visible:after:outline-lime-400"
        >
          {character.name}
        </button>
      </h2>
    </article>
  )
}
