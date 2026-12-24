/**
 * Bytes put on the clipboard, when a person asks: the browser's own, on
 * this machine, and nothing is sent. Said once it is done, to a screen
 * reader too; a browser that refuses says so, and the file beside it is the
 * other way (0038).
 */
import { useEffect, useState } from 'react'
import { Icon } from './icons.js'
import type { Words } from './words/index.js'

/** How long the page says that it copied. */
const SAID_FOR = 2_000

export function Copy({ text, label, words }: { readonly text: string; readonly label: string; readonly words: Words['results'] }) {
  const [state, setState] = useState<'idle' | 'copied' | 'refused'>('idle')
  useEffect(() => {
    if (state !== 'copied') return
    const timer = setTimeout(() => setState('idle'), SAID_FOR)
    return () => clearTimeout(timer)
  }, [state])
  // Other bytes than the ones copied: what was said of those is not said of these.
  useEffect(() => setState('idle'), [text])
  const copy = () => {
    // A browser that has no clipboard here, or whose person refused it, rejects or throws.
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(text))
      .then(
        () => setState('copied'),
        () => setState('refused'),
      )
  }
  return (
    <>
      <span className="said" role="status">
        {state === 'copied' ? words.copied : state === 'refused' ? words.notCopied : ''}
      </span>
      <button type="button" className="primary" onClick={copy}>
        {state === 'copied' ? <Icon name="made" /> : null}
        {label}
      </button>
    </>
  )
}
