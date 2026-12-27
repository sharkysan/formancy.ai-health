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
  /** Why the one place refused is, in the page's words; undefined where there are several, or none. */
  readonly why: string | undefined
  /** What the page says of the answers: the corpus's own, the referral's or the measurements' changed, of an example broken on purpose, or of a form of the visitor's own. */
  readonly answers: 'sample' | 'changed' | 'remeasured' | 'broken' | 'own'
  /** How many Observations are made; undefined where none are asked for, or not yet. */
  readonly observed: number | undefined
  /** Whether there are first answers to go back to. */
  readonly changed: boolean
  /** The required answers a form of the visitor's own still lacks. */
  readonly missing: number
  /** To what is said beside a form of the visitor's own; undefined where nothing is the visitor's to say. */
  readonly onDetails: (() => void) | undefined
  readonly answersRef: Ref<HTMLParagraphElement>
  readonly onNextPlace: () => void
  readonly onReset: () => void
  /** To the result, where the window is too narrow to hold it beside the form; a row of the list leads there itself. */
  readonly onShow: (() => void) | undefined
  readonly covered: boolean
  readonly words: Words
}

export function VerdictLine({
  verdict,
  why,
  answers,
  observed,
  changed,
  missing,
  answersRef,
  onNextPlace,
  onReset,
  onShow,
  onDetails,
  covered,
  words,
}: VerdictLineProps) {
  const { own } = words.verdict
  const said =
    verdict.kind === 'made'
      ? missing > 0
        ? own.missing(missing)
        : observed !== undefined && observed > 0
          ? words.verdict.observed(observed)
          : answers === 'own'
            ? own.made
            : words.verdict.made
      : verdict.kind === 'failed'
        ? words.resources.failed
        : why === undefined
          ? words.verdict.refused[verdict.result].several(verdict.refusals.length)
          : words.verdict.refused[verdict.result].one(why)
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
        {onDetails === undefined ? null : (
          <button type="button" className="link" onClick={onDetails}>
            {words.details.change}
          </button>
        )}
        {changed ? (
          <button type="button" className="link" onClick={onReset}>
            {words.form.reset}
          </button>
        ) : null}
      </div>
    </div>
  )
}
