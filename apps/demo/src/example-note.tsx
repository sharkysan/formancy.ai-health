/**
 * What the example that is open shows, over its fields and over the form
 * (0050): for somebody who knows neither the standard nor the product, whom
 * a list of fields tells nothing. Over the form it says no more than whose
 * form it is or what is wrong in it, since on a phone each line more leaves
 * less of the form in the window. A form of the visitor's own needs none.
 */
import type { OpenedId } from './examples.js'
import type { Words } from './words/index.js'

export function ExampleNote({ example, over, words }: { readonly example: OpenedId; readonly over: 'fields' | 'form'; readonly words: Words }) {
  if (example === 'own') return null
  const { shows, makes, look }: Words['example']['each'][typeof example] = words.example.each[example]
  const said = over === 'form' ? [shows] : [shows, makes, look]
  return said.map((text) =>
    text === undefined ? null : (
      <p key={text} className="note">
        {text}
      </p>
    ),
  )
}
