/**
 * The form to fill in, drawn by formancy's React renderer in Blueprint, on
 * Blueprint's paper, as a person filling it sees it; what the page does
 * with what is typed stands over it. The field the keyboard is in is the
 * one the result beside it shows (0038).
 */
import type { FormEngine } from '@formancy/core'
import { FormancyForm, FormancyProvider } from '@formancy/react'
import type { FocusEvent } from 'react'
import { FORMANCY_WORDS } from './engine.js'
import { ErrorBoundary } from './error-boundary.js'
import type { Words } from './words/index.js'

interface FillProps {
  /** None where formancy's engine does not run the form. */
  readonly engine: FormEngine | undefined
  /** A new number for a new engine, so the form is drawn afresh from it. */
  readonly generation: number
  /** The field the keyboard came to, by its key. */
  readonly onField: (key: string) => void
  /** The submit control was used and the form was complete. */
  readonly onComplete: () => void
  readonly words: Words
}

/** What the field `key` is answered with: the first control in what formancy's renderer drew of it, where it drew it. */
export function controlFor(key: string): HTMLElement | undefined {
  const drawn = [...document.querySelectorAll('.paper [data-formancy-field-path]')].find((element) => keyAt(element) === key)
  return drawn?.querySelector<HTMLElement>('input, select, textarea, button') ?? undefined
}

/** The key of the field `element` is drawn for, by the path formancy's renderer marks each field with: its last name. */
function keyAt(element: Element): string | undefined {
  const path = element.closest<HTMLElement>('[data-formancy-field-path]')?.dataset.formancyFieldPath
  return path?.split(/[.[\]]+/).findLast((step) => step !== '' && !/^\d+$/.test(step))
}

export function Fill({ engine, generation, onField, onComplete, words }: FillProps) {
  const onFocus = (event: FocusEvent) => {
    const key = keyAt(event.target)
    if (key !== undefined) onField(key)
  }
  const undrawn = <p className="note undrawn">{words.form.undrawn}</p>
  return (
    <>
      <p className="banner">{words.banner}</p>
      {/*
        No ErrorSummary: it takes the keyboard to the top of the form when a
        required field emptied loses focus, and the page's verdict and the
        refusal beside the form already say what is missing. A failed submit
        moves focus to the first invalid field, as formancy's submit does.
      */}
      {engine === undefined ? (
        undrawn
      ) : (
        // Another form is another try: what stopped one is not the next one's.
        <ErrorBoundary key={generation} fallback={undrawn}>
          <div className="paper" data-formancy-theme="blueprint" onFocus={onFocus}>
            <FormancyProvider engine={engine} words={FORMANCY_WORDS}>
              <FormancyForm onSubmit={(outcome) => (outcome.ok ? onComplete() : undefined)} />
            </FormancyProvider>
          </div>
        </ErrorBoundary>
      )}
    </>
  )
}
