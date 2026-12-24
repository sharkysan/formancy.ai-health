/** The page's icons, drawn: sixteen pixels a side, one stroke, in the colour of the text beside them, which says what they mean. */
const PATHS = {
  back: 'M9.5 3.5 5 8l4.5 4.5',
  made: 'm3.5 8.5 3 3 6-7',
  refused: 'M8 2.2a5.8 5.8 0 1 0 0 11.6A5.8 5.8 0 0 0 8 2.2ZM8 5v3.6M8 11v.2',
  previous: 'M8 13V3M4 7l4-4 4 4',
  next: 'M8 3v10M4 9l4 4 4-4',
  close: 'm4 4 8 8M12 4l-8 8',
  file: 'M4 2.5h5l3 3v8H4zM9 2.5v3h3',
} as const

export function Icon({ name }: { readonly name: keyof typeof PATHS }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
