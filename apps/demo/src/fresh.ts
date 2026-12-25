/**
 * Which lines the last change of an answer brought, for the page to mark
 * them (0038). Of what is open, each text by what it is known by -- a
 * result, or an Observation by its linkId: a text that is not there for a
 * moment, since what is typed is refused until it is whole, is compared,
 * once it is again, with the one before.
 */
import { useState } from 'react'
import { newLines } from './changed.js'
import { linesOf } from './lines.js'

const NONE: ReadonlySet<number> = new Set()
const NOTHING: ReadonlyMap<string, ReadonlySet<number>> = new Map()

const linesIn = (json: string): readonly string[] => linesOf(json).map(({ text }) => text)

/**
 * The lines of each of `texts` that the change before it brought, while
 * `of`, what is open and since when, is the same; none of a text that has
 * just come to be there.
 */
export function useFresh(texts: ReadonlyMap<string, string>, of: number): (name: string) => ReadonlySet<number> {
  const [held, setHeld] = useState({ texts, of, fresh: NOTHING })
  if (held.of !== of) setHeld({ texts, of, fresh: NOTHING })
  else {
    const changed = [...texts].filter(([name, json]) => held.texts.get(name) !== json)
    if (changed.length > 0) {
      const fresh = changed.map(([name, json]) => {
        const before = held.texts.get(name)
        return [name, before === undefined ? NONE : newLines(linesIn(before), linesIn(json))] as const
      })
      setHeld({ texts: new Map([...held.texts, ...changed]), of, fresh: new Map(fresh) })
    }
  }
  return (name) => held.fresh.get(name) ?? NONE
}
