/**
 * What the page does when a person goes from one of its parts to another,
 * and where that leaves the keyboard (0038): between the list, the form and
 * the comparison, to a place refused, to a field in the form, to the result
 * and back, and to what was just opened.
 */
import type { Placement } from '@formancy/health-corpus/documents'
import type { QuestionnaireContext } from '@formancy/health-questionnaire'
import type { FormSchema } from '@formancy/spec'
import { useEffect, useRef, useState } from 'react'
import type { View } from './bar.js'
import { placeOfRow } from './compare-list.js'
import type { Comparing } from './comparing.js'
import { targetOf, type FieldTarget } from './engine.js'
import type { Opened, OpenedId } from './examples.js'
import { controlFor } from './fill.js'
import { firstPlace, type Made } from './made.js'
import { observedIn } from './observed.js'
import type { ResultId, Shown } from './results.js'
import { eachOnce, placeId, samePlace, type Place } from './rows.js'
import { TO_RESULT } from './verdict-line.js'
import type { Work } from './work.js'

/** Runs what is asked for once the page has been drawn again: the control the keyboard goes to may only stand then. */
function useAfterDrawing(): (then: () => void) => void {
  const [asked, setAsked] = useState<{ readonly then: () => void }>()
  useEffect(() => {
    asked?.then()
  }, [asked])
  return (then) => setAsked({ then })
}

/** The control scrolled to the middle of the window, then focused without the scroll a focus makes of its own, which left its label out of view (0013). */
function toControl(id: string): void {
  const control = document.getElementById(id)
  control?.scrollIntoView({ block: 'center' })
  control?.focus({ preventScroll: true })
}

/** The result to show beside the form, one a change of an answer remakes: the document or the Observations where one of them is shown, or the Observations where a field is said to be one, and else the response. */
const remade = (shown: Shown, observing: boolean): ResultId =>
  shown === 'document' || shown === 'observations' ? shown : observing ? 'observations' : 'response'

/** What of the results is shown, and what is chosen in the list. */
interface Showing {
  readonly view: View
  readonly result: Shown
  readonly chosen: Place
  /** Whether the field chosen was gone to by the result's own controls, which keep the keyboard. */
  readonly stepped: boolean
  /** What is looked for in the list. */
  readonly find: string
  /** Whether the answers are shown since the form was submitted from a field that is no observation, and nobody asked for them. */
  readonly submitted: boolean
}

const field = (key: string | undefined): Place => ({ kind: 'field', key: key ?? '' })

/** What the page does when a person goes from one of its parts to another, and where that leaves the keyboard. */
interface Ways extends Showing {
  /** The field the form drew for the row chosen, where there is one to lead to. */
  readonly target: FieldTarget | undefined
  readonly show: (change: Partial<Showing>) => void
  readonly toBefore: (form: FormSchema) => void
  readonly toView: (view: View) => void
  readonly toNextPlace: () => void
  readonly toField: () => void
  readonly toResult: () => void
  /** To the form, at the first of `keys` it draws a control for, or at the form (0048): not every field has a control of the id its engine gives it, which `toField` goes by. */
  readonly toAnswer: (keys: readonly string[]) => void
  /** To the answers, from an Observation there is not. */
  readonly toAnswers: () => void
  /** To what a refusal is about, from where it stands. */
  readonly toPlace: (place: Place) => void
  /** The field somebody is in, in the form. */
  readonly toTyped: (key: string) => void
  /** The form submitted: to the result the answer last given is in. */
  readonly toSubmitted: () => void
  readonly toExample: (id: OpenedId) => void
  readonly toOwn: (form: FormSchema) => void
  readonly toDescribed: (context: QuestionnaireContext) => void
  /** To what a field was just said to be, in the result it was said in (0048). */
  readonly toNamed: (context: QuestionnaireContext) => void
  readonly reset: () => void
  readonly step: (by: 1 | -1) => void
  readonly close: () => void
}

interface WaysOver {
  readonly work: Work
  readonly made: Made
  readonly placement: Placement
  /** What is compared, worked out when it is asked for. */
  readonly comparing: () => Comparing
  /** What is open, compared with another version than the one it is. */
  readonly compareWith: (before: Opened) => Comparing
  /** Whether the window has no room for the result beside the list, so that it covers the page while it is looked at. */
  readonly narrow: boolean
  readonly onCovered: (covered: boolean) => void
  readonly refs: { readonly answers: React.RefObject<HTMLElement | null>; readonly heading: React.RefObject<HTMLElement | null> }
}

/** The places the list of `view` has, in its order: those of the fields and what no field is about, or those that differ. */
function placesIn(view: View, { refused, rows }: Made, comparing: () => Comparing): readonly Place[] {
  if (view !== 'compare') return [...eachOnce(refused.map(({ place }) => place)).filter(({ kind }) => kind !== 'field'), ...rows.map(({ key }) => field(key))]
  const compared = comparing()
  return compared.kind === 'compared' ? compared.comparison.rows.map(placeOfRow) : []
}

export function useWays({ work, made, placement, comparing, compareWith, narrow, onCovered, refs }: WaysOver): Ways {
  const { engine } = work
  const { rows, refused, verdict } = made
  const [showing, setShowing] = useState<Showing>(() => ({
    view: 'fields',
    result: 'questionnaire',
    chosen: field(rows[0]?.key),
    stepped: false,
    find: '',
    submitted: false,
  }))
  const show = (change: Partial<Showing>) => setShowing((was) => ({ ...was, stepped: false, submitted: false, ...change }))
  const after = useAfterDrawing()
  const cameFrom = useRef<HTMLElement | null>(null)
  const { view, result, chosen } = showing
  const targetAt = (place: Place) => (place.kind === 'field' && engine !== undefined ? targetOf(engine, place.key) : undefined)
  const target = targetAt(chosen)
  const { observations } = work.opened.sample.questionnaireContext
  /** To the heading of what is chosen, from a control that goes as it is pressed: the keyboard would go with it. */
  const toHeading = () => after(() => refs.heading.current?.focus())
  const toResult = () => {
    // The control pressed, where the browser gave it the keyboard: Safari does not, and leaves it on what holds the control.
    const from = document.activeElement
    cameFrom.current = from instanceof HTMLElement && from.tabIndex >= 0 ? from : null
    onCovered(narrow)
    toHeading()
  }
  /** To what was just opened: at the first place it is refused, or at its first field. */
  const goTo = (next: Opened) => {
    const first = firstPlace(next, placement)
    show({ view: 'fields', result: first.result, chosen: first.place, find: '' })
    return first
  }
  return {
    ...showing,
    target,
    show,
    toBefore: (form) => {
      const compared = compareWith(work.openBefore(form))
      const [first] = compared.kind === 'compared' ? compared.comparison.rows.map(placeOfRow) : []
      show({ chosen: first ?? { kind: 'form' } })
      // To the first difference; where there is none, the dialog has given the keyboard back to what opened it.
      after(() => (first === undefined ? undefined : document.getElementById(placeId(first))?.focus()))
    },
    toView: (next) => {
      // Beside the form, what a change of an answer makes; what the list reads is the Questionnaire.
      const places = placesIn(next, made, comparing)
      // A field the version before had, or one that is the same in both, is in no other list.
      const kept = places.some((place) => samePlace(place, chosen)) ? chosen : (places[0] ?? chosen)
      show({ view: next, result: next === 'fill' ? remade('response', observations !== undefined) : 'questionnaire', chosen: kept })
    },
    toNextPlace: () => {
      const places = eachOnce(refused.map(({ place }) => place))
      const next = places[(places.findIndex((place) => samePlace(place, chosen)) + 1) % places.length]
      if (next === undefined || verdict.kind !== 'refused') return
      // In the form where the form draws the field; else at its row, where the refusal stands.
      const control = view === 'fill' ? targetAt(next) : undefined
      const drawn = control?.shown === true
      show({ chosen: next, result: verdict.result, view: drawn ? 'fill' : 'fields', find: '' })
      after(() => (drawn ? toControl(control.id) : document.getElementById(placeId(next))?.focus()))
    },
    toField: () => {
      if (target === undefined) return
      show({ view: 'fill', result: remade(result, observations !== undefined) })
      onCovered(false)
      after(() => toControl(target.id))
    },
    toResult,
    toAnswer: (keys) => {
      show({ view: 'fill' })
      onCovered(false)
      after(() => {
        const control =
          keys.map(controlFor).find((each) => each !== undefined) ?? document.querySelector<HTMLElement>('.paper input, .paper select, .paper textarea')
        control?.scrollIntoView({ block: 'center' })
        control?.focus({ preventScroll: true })
      })
    },
    toAnswers: () => {
      show({ result: 'response' })
      toHeading()
    },
    toPlace: (place) => {
      show({ chosen: place })
      toHeading()
    },
    toTyped: (key) => {
      // A number corrected after the form was submitted is a measurement again, and its Observation beside it.
      const back = showing.submitted && observedIn(key, observations) !== undefined
      show({ chosen: field(key), ...(back ? { result: 'observations' } : { submitted: showing.submitted }) })
    },
    toSubmitted: () => {
      const measured = chosen.kind === 'field' && observedIn(chosen.key, observations) !== undefined
      show(measured ? { result: 'observations' } : { result: 'response', submitted: observations !== undefined })
      toResult()
    },
    toExample: (id) => goTo(work.choose(id)),
    toOwn: (form) => {
      const { place } = goTo(work.openOwn(form))
      // What opened it is gone, and the keyboard goes to where the form is read.
      after(() => document.getElementById(placeId(place))?.focus())
    },
    toDescribed: (context) => {
      const next = work.describe(context)
      // Put right, what is said beside the form has no row any more, and nothing is to be read there.
      const place = chosen.kind === 'details' ? firstPlace(next, placement).place : chosen
      show({ chosen: place })
      // The dialog gives the keyboard back to what opened it, which may have gone with that row.
      after(() => {
        if (document.activeElement === document.body) (document.getElementById(placeId(place)) ?? refs.heading.current)?.focus()
      })
    },
    toNamed: (context) => {
      work.describe(context)
      // No other field is chosen, and no other result shown: the list and the pane say now what was said. The control that led to
      // the dialog may have gone with what it stood in, and the keyboard with it.
      show({})
      after(() => {
        if (document.activeElement === document.body) refs.heading.current?.focus()
      })
    },
    reset: () => {
      work.reset()
      // The control goes when the answers are the example's again, and the keyboard with it to the line that now says so.
      after(() => refs.answers.current?.focus())
    },
    step: (by) => {
      const places = placesIn(view, made, comparing)
      const next = places[places.findIndex((place) => samePlace(place, chosen)) + by]
      if (next !== undefined) show({ chosen: next, stepped: true, find: '' })
    },
    close: () => {
      onCovered(false)
      show({})
      // In the list, to the row now chosen, which the steps may have moved on; over the form, to the control that brought the
      // result up, or the way to it where the browser gave that no keyboard.
      after(() => (view !== 'fill' ? document.getElementById(placeId(chosen)) : (cameFrom.current ?? document.getElementById(TO_RESULT)))?.focus())
    },
  }
}
