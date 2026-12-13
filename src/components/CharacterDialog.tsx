import { useEffect, useId, useRef, type MouseEvent } from 'react'
import type { Character } from '../api/characters'

interface CharacterDialogProps {
  character: Character
  onClose: () => void
}

function getDetails(character: Character) {
  const episodes = character.episode?.map((url) => /\d+$/.exec(url)?.[0]).filter(Boolean)
  const details = [
    { label: 'Status', value: character.status },
    { label: 'Species', value: character.species },
    { label: 'Type', value: character.type },
    { label: 'Gender', value: character.gender },
    { label: 'Origin', value: character.origin?.name },
    { label: 'Location', value: character.location?.name },
    { label: 'Episodes', value: episodes?.join(', ') },
  ]
  return details.filter(({ value }) => value?.trim() && value.toLowerCase() !== 'unknown')
}

export function CharacterDialog({ character, onClose }: CharacterDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const pressedBackdrop = useRef(false)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  // The content covers the whole dialog, so only the backdrop has the dialog itself as the target.
  // The second press of a double click on the card also lands there, and must not close the dialog.
  function handleMouseDown(event: MouseEvent) {
    pressedBackdrop.current = event.target === dialogRef.current && event.detail < 2
  }

  // A text selection that ends on the backdrop is also a click on it, but must not close the dialog.
  function handleClick(event: MouseEvent) {
    if (pressedBackdrop.current && event.target === dialogRef.current) close()
  }

  // Ignores the second click of a double click on the card, if it lands on the button.
  function handleCloseClick(event: MouseEvent) {
    if (event.detail < 2) close()
  }

  // Unmounting alone would not return the focus to the card, so close the dialog first.
  function close() {
    dialogRef.current?.close()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onMouseDown={handleMouseDown}
      onClick={handleClick}
      className="m-auto max-h-none w-[calc(100%-2rem)] max-w-none overflow-hidden rounded-xl bg-white text-slate-900 shadow-2xl backdrop:bg-black/60 lg:w-1/2 dark:bg-slate-800 dark:text-slate-100"
    >
      {/* Comes first and takes the focus, so that the arrow keys scroll it at once. */}
      <div
        role="group"
        aria-labelledby={titleId}
        tabIndex={0}
        className="flex max-h-[90dvh] flex-col gap-6 overflow-y-auto rounded-xl p-6 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-slate-900 sm:flex-row sm:items-start dark:focus-visible:outline-lime-400"
      >
        <img
          src={character.image}
          alt={character.name}
          width={300}
          height={300}
          className="mx-auto aspect-square w-48 shrink-0 rounded-lg object-cover sm:mx-0 sm:w-2/5 sm:max-w-75"
        />
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="mb-4 text-2xl font-bold break-words sm:pr-10">
            {character.name}
          </h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
            {getDetails(character).map(({ label, value }) => (
              <div key={label} className="col-span-2 grid grid-cols-subgrid">
                <dt className="font-semibold">{label}</dt>
                <dd className="min-w-0 break-words">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <button
        type="button"
        aria-label="Close"
        onClick={handleCloseClick}
        className="absolute top-4 right-4 z-10 size-10 cursor-pointer rounded-full bg-stone-200 p-2 transition-[background-color] duration-300 hover:bg-stone-300 dark:bg-slate-700 dark:hover:bg-slate-600"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          className="size-6"
        >
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </dialog>
  )
}
