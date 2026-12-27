/**
 * The packages' own words of what they refuse, unchanged: in English, each
 * its rule and its message, which names a path and never a value
 * (health-core's `Refusal`). A developer looks for them, and nobody else
 * can use them, so they stand folded under the page's (0050).
 */
import type { Refusal } from '@formancy/health-core'
import type { Words } from './words/index.js'

interface TechnicalProps {
  readonly maker: string
  readonly refusals: readonly Refusal[]
  readonly words: Words
}

export function Technical({ maker, refusals, words }: TechnicalProps) {
  return (
    <details className="technical">
      <summary>{words.resources.technical(refusals.length)}</summary>
      <p>{words.resources.refusedBy(maker)}</p>
      <ul lang="en">
        {refusals.map(({ rule, message }, index) => (
          // A package lists its refusals in the order it found them, and a refusal has no identity of its own but its place in that list.
          <li key={index}>
            <code>{rule}</code> {message}
          </li>
        ))}
      </ul>
    </details>
  )
}
