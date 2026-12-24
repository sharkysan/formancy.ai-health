/**
 * Many lines, of which the page draws as many as a person scrolls through,
 * around the one gone to, and more when they are asked for (0040). A
 * Questionnaire of a long list in many languages has a hundred thousand
 * lines, and a browser that draws them all stands still for minutes.
 */
import { Fragment, useState, type ReactNode, type RefObject } from 'react'
import type { Words } from './words/index.js'

/** The lines drawn at first, and with each asking more. */
export const DRAWN = 1_500

interface Stretch {
  readonly from: number
  readonly to: number
  readonly count: number
}

/** The stretch around `first`, a fourth of it before; from the start where there is none to go to. */
function around(first: number, count: number): Stretch {
  const from = Math.max(0, first - DRAWN / 4)
  return { from, to: Math.min(count, from + DRAWN), count }
}

interface DrawnProps<Line> {
  readonly lines: readonly Line[]
  /** The index of the line gone to, which is drawn; below zero where none is. */
  readonly first: number
  /** What the lines stand in, which takes the keyboard from a control that goes. */
  readonly region: RefObject<HTMLElement | null>
  readonly words: Words
  readonly children: (line: Line) => ReactNode
}

export function Drawn<Line>({ lines, first, region, words, children }: DrawnProps<Line>) {
  const count = lines.length
  const [held, setHeld] = useState(() => around(first, count))
  let now = held
  if (first >= 0 && (first < held.from || first >= held.to)) now = around(first, count)
  // Others are there now, by a fold opened or another resource: as many are drawn as were.
  else if (held.count !== count) now = { from: Math.min(held.from, count), to: Math.min(count, Math.max(held.to, held.from + DRAWN)), count }
  if (now !== held) setHeld(now)
  const more = (to: Stretch) => {
    setHeld(to)
    region.current?.focus({ preventScroll: true })
  }
  return (
    <>
      {now.from === 0 ? null : <More onPress={() => more({ ...now, from: Math.max(0, now.from - DRAWN) })}>{words.results.earlier(now.from)}</More>}
      {lines.slice(now.from, now.to).map((line, index) => (
        <Fragment key={now.from + index}>{children(line)}</Fragment>
      ))}
      {now.to === count ? null : <More onPress={() => more({ ...now, to: Math.min(count, now.to + DRAWN) })}>{words.results.later(count - now.to)}</More>}
    </>
  )
}

function More({ onPress, children }: { readonly onPress: () => void; readonly children: ReactNode }) {
  return (
    <span className="line">
      <button type="button" className="unfold" onClick={onPress}>
        {children}
      </button>
      {'\n'}
    </span>
  )
}
