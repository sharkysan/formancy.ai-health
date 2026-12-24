/**
 * The one line at the head of the page that says whether everything is
 * made, and the way to what is refused; and beside it whose answers these
 * are, with the way back to the example's own (0038). It is the only status
 * that says an outcome: its words change when the outcome does, not on every
 * keystroke, so a screen reader says each once.
 */
import type { Ref } from 'react'
import { Icon } from './icons.js'
import type { Verdict } from './results.js'
import type { Words } from './words/index.js'

/** The id of the way to the result, for the keyboard to be put on. */
export const TO_RESULT = 'to-result'

interface VerdictLineProps {
  readonly verdict: Verdict
  /** What the page says of the answers: the corpus's own, changed, or of an example broken on purpose. */
  readonly answers: 'sample' | 'changed' | 'broken'
  readonly answersRef: Ref<HTMLParagraphElement>
  readonly onNextPlace: () => void
  readonly onReset: () => void
  /** To the result, where the window is too narrow to hold it beside the form; a row of the list leads there itself. */
  readonly onShow: (() => void) | undefined
  readonly covered: boolean
  readonly words: Words
}

export function VerdictLine({ verdict, answers, answersRef, onNextPlace, onReset, onShow, covered, words }: VerdictLineProps) {
  const said =
    verdict.kind === 'made'
      ? words.verdict.made
      : verdict.kind === 'failed'
        ? words.resources.failed
        : words.verdict.refused[verdict.result](verdict.refusals.length)
  return (
    <div className="head" inert={covered}>
      {/* Two parts, so that a narrow window keeps the outcome in view while the page goes by, and not the sentence beside it. */}
      <div className={verdict.kind === 'made' ? 'verdict' : 'verdict bad'}>
        <p className="outcome" role="status">
          <Icon name={verdict.kind === 'made' ? 'made' : 'refused'} />
          <span>{said}</span>
        </p>
        {verdict.kind === 'refused' ? (
          <button type="button" className="link" onClick={onNextPlace}>
            {verdict.refusals.length === 1 ? words.verdict.toPlace : words.verdict.toNextPlace}
          </button>
        ) : null}
        {onShow === undefined ? null : (
          <button type="button" id={TO_RESULT} className="quiet show" onClick={onShow}>
            {words.results.show}
          </button>
        )}
      </div>
      <div className="whose">
        {/* Derived from the bytes the answers make, never typed: the same bytes as the example's are the example. */}
        <p className="answers" tabIndex={-1} ref={answersRef}>
          {words.form[answers]}
        </p>
        {/* Only while there is something to go back to: a control nobody can act on says nothing. */}
        {answers === 'changed' ? (
          <button type="button" className="link" onClick={onReset}>
            {words.form.reset}
          </button>
        ) : null}
      </div>
    </div>
  )
}
