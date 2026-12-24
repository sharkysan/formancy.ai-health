/**
 * The pane beside the list, which what is chosen stands in: its name, the
 * ways to its neighbours, and, where the window has no room beside, over the
 * page until it is closed (0038). What it holds is the result's
 * (detail.tsx) or a comparison's (compare-detail.tsx).
 */
import { useEffect, type ReactNode, type Ref } from 'react'
import { Icon } from './icons.js'
import type { Words } from './words/index.js'

/** What the pane is told by the page whatever it holds. */
export interface PaneProps {
  readonly onStep: (by: 1 | -1) => void
  readonly onClose: () => void
  readonly headingRef: Ref<HTMLHeadingElement>
  /** Whether it stands over the rest of the page, in a window too narrow for both. */
  readonly covering: boolean
  /** Whether what is chosen was gone to from here, by a control that keeps the keyboard: then it is said. */
  readonly stepped: boolean
  readonly words: Words
}

interface ChosenProps extends PaneProps {
  /** What the pane is of, for the region's name. */
  readonly label: string
  /** The name of what is chosen, as text and as it is drawn. */
  readonly name: string
  readonly heading: ReactNode
  /** Beside the name: its linkId, and where it leads. */
  readonly beside: ReactNode
  readonly children: ReactNode
}

export function Pane({ label, name, heading, beside, onStep, onClose, headingRef, covering, stepped, words, children }: ChosenProps) {
  // Heard from anywhere: a press on plain text puts the keyboard on what
  // holds the result, and not in it.
  useEffect(() => {
    if (!covering) return
    const onKeyDown = (event: KeyboardEvent) => {
      // One dialog over the other: Escape is the upper one's first.
      if (event.key === 'Escape' && document.querySelector('dialog[open]') === null) onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [covering, onClose])
  return (
    <section className="detail" aria-label={label}>
      <header>
        <div className="name">
          <h2 tabIndex={-1} ref={headingRef}>
            {heading}
          </h2>
          {beside}
        </div>
        {/* The control pressed keeps the keyboard, so a screen reader would not hear which field it brought. */}
        <span className="heard" role="status">
          {stepped ? name : ''}
        </span>
        <Tool name="previous" label={words.results.previous} onPress={() => onStep(-1)} />
        <Tool name="next" label={words.results.next} onPress={() => onStep(1)} />
        <Tool name="close" label={words.results.close} onPress={onClose} />
      </header>
      {children}
    </section>
  )
}

function Tool({ name, label, onPress }: { readonly name: 'previous' | 'next' | 'close'; readonly label: string; readonly onPress: () => void }) {
  return (
    <button type="button" className={`tool ${name}`} aria-label={label} title={label} onClick={onPress}>
      <Icon name={name} />
    </button>
  )
}
