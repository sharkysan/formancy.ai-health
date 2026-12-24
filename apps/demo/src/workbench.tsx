/**
 * The page's work: what is open, what the packages make of it (made.ts),
 * and the three places that show it -- the verdict over everything, the
 * list of fields or the form, and the result beside them, at the lines of
 * the field chosen (0038).
 */
import type { Placement } from '@formancy/health-corpus/documents'
import type { QuestionnaireContext } from '@formancy/health-questionnaire'
import type { FormSchema } from '@formancy/spec'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Asked, useAsking } from './asking.js'
import { Bar, type View } from './bar.js'
import { Detail } from './detail.js'
import { targetOf, type FieldTarget } from './engine.js'
import type { Letters, Opened, OpenedId } from './examples.js'
import type { Sample } from './exports.js'
import type { Facts } from './facts.js'
import { FieldList } from './field-list.js'
import { Fill } from './fill.js'
import { firstPlace, useMade, type Made } from './made.js'
import { useNarrow } from './narrow.js'
import type { ResultId } from './results.js'
import { eachOnce, placeId, samePlace, type Place } from './rows.js'
import { TO_RESULT, VerdictLine } from './verdict-line.js'
import { titleOf, useWork, type Work } from './work.js'
import type { Language, Words } from './words/index.js'

export interface WorkbenchProps {
  readonly sample: Sample
  readonly letters: Letters
  readonly facts: Facts
  readonly language: Language
  readonly onLanguage: (language: Language) => void
  /** Whether the result covers the rest of the page, which then takes no keyboard. */
  readonly covered: boolean
  readonly onCovered: (covered: boolean) => void
  readonly words: Words
  /** What the page says about itself, under its work. */
  readonly children: ReactNode
}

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

/** What of the results is shown, and what is chosen in the list. */
interface Showing {
  readonly view: View
  readonly result: ResultId
  readonly chosen: Place
  /** Whether the field chosen was gone to by the result's own controls, which keep the keyboard. */
  readonly stepped: boolean
  /** What is looked for in the list. */
  readonly find: string
}

const field = (key: string | undefined): Place => ({ kind: 'field', key: key ?? '' })

/** What the page does when a person goes from one of its parts to another, and where that leaves the keyboard. */
interface Ways extends Showing {
  /** The field the form drew for the row chosen, where there is one to lead to. */
  readonly target: FieldTarget | undefined
  readonly show: (change: Partial<Showing>) => void
  readonly toNextPlace: () => void
  readonly toField: () => void
  readonly toResult: () => void
  readonly toExample: (id: OpenedId) => void
  readonly toOwn: (form: FormSchema) => void
  readonly toDescribed: (context: QuestionnaireContext) => void
  readonly reset: () => void
  readonly step: (by: 1 | -1) => void
  readonly close: () => void
}

interface WaysOver {
  readonly work: Work
  readonly made: Made
  readonly placement: Placement
  /** Whether the window has no room for the result beside the list, so that it covers the page while it is looked at. */
  readonly narrow: boolean
  readonly onCovered: (covered: boolean) => void
  readonly refs: { readonly answers: React.RefObject<HTMLElement | null>; readonly heading: React.RefObject<HTMLElement | null> }
}

function useWays({ work, made, placement, narrow, onCovered, refs }: WaysOver): Ways {
  const { engine } = work
  const { rows, refused, verdict } = made
  const [showing, setShowing] = useState<Showing>(() => ({ view: 'fields', result: 'questionnaire', chosen: field(rows[0]?.key), stepped: false, find: '' }))
  const show = (change: Partial<Showing>) => setShowing((was) => ({ ...was, stepped: false, ...change }))
  const after = useAfterDrawing()
  const cameFrom = useRef<HTMLElement | null>(null)
  const { view, result, chosen } = showing
  const targetAt = (place: Place) => (place.kind === 'field' && engine !== undefined ? targetOf(engine, place.key) : undefined)
  const target = targetAt(chosen)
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
      show({ view: 'fill', result: result === 'document' ? 'document' : 'response' })
      onCovered(false)
      after(() => toControl(target.id))
    },
    toResult: () => {
      // The control pressed, where the browser gave it the keyboard: Safari does not, and leaves it on what holds the control.
      const from = document.activeElement
      cameFrom.current = from instanceof HTMLElement && from.tabIndex >= 0 ? from : null
      onCovered(narrow)
      after(() => refs.heading.current?.focus())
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
    reset: () => {
      work.reset()
      // The control goes when the answers are the example's again, and the keyboard with it to the line that now says so.
      after(() => refs.answers.current?.focus())
    },
    step: (by) => {
      const places = [...eachOnce(refused.map(({ place }) => place)).filter(({ kind }) => kind !== 'field'), ...rows.map(({ key }) => field(key))]
      const next = places[places.findIndex((place) => samePlace(place, chosen)) + by]
      if (next !== undefined) show({ chosen: next, stepped: true, find: '' })
    },
    close: () => {
      onCovered(false)
      show({})
      // In the list, to the row now chosen, which the steps may have moved on; over the form, to the control that brought the
      // result up, or the way to it where the browser gave that no keyboard.
      after(() => (view === 'fields' ? document.getElementById(placeId(chosen)) : (cameFrom.current ?? document.getElementById(TO_RESULT)))?.focus())
    },
  }
}

export function Workbench({ sample, letters, facts, language, onLanguage, covered, onCovered, words, children }: WorkbenchProps) {
  const work = useWork(sample, letters, language)
  const [placement, setPlacement] = useState<Placement>('data')
  const made = useMade(work, { sample, letters, facts }, placement, language)
  const answersLine = useRef<HTMLParagraphElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const narrow = useNarrow()
  const ways = useWays({ work, made, placement, narrow, onCovered, refs: { answers: answersLine, heading } })
  useEffect(() => {
    if (!narrow) onCovered(false)
  }, [narrow, onCovered])
  const { view, result, chosen, show } = ways
  const { opened } = work
  const asking = useAsking(ways.toOwn)
  const onDetails = opened.id === 'own' ? asking.details : undefined
  return (
    <>
      <Asked asking={asking} context={opened.sample.questionnaireContext} onContext={ways.toDescribed} words={words} />
      <Bar
        example={opened.id}
        own={work.own === undefined ? undefined : titleOf(work.own) || words.form.heading}
        onOpen={asking.form}
        onExample={(id) => {
          asking.moveOn()
          ways.toExample(id)
        }}
        view={view}
        // What a change of an answer makes is the response; what the list reads is the Questionnaire.
        onView={(next) => show({ view: next, result: next === 'fill' ? 'response' : 'questionnaire' })}
        language={language}
        onLanguage={onLanguage}
        covered={covered}
        words={words}
      />
      <main id="demo" tabIndex={-1}>
        <div className="work">
          <VerdictLine
            verdict={made.verdict}
            answers={made.answers}
            changed={made.changed}
            missing={made.missing}
            onDetails={onDetails}
            answersRef={answersLine}
            onNextPlace={ways.toNextPlace}
            onReset={ways.reset}
            onShow={narrow && view === 'fill' ? ways.toResult : undefined}
            covered={covered}
            words={words}
          />
          <div className="bench">
            {/* No stop for Tab of its own, as Firefox would make a part that goes by inside its frame: the rows and the fields in it are. */}
            <section className="pane" tabIndex={-1} aria-label={view === 'fields' ? words.list.heading : words.form.heading} inert={covered}>
              {view === 'fields' ? (
                <>
                  <FieldList
                    {...made}
                    title={titleOf(opened) || words.form.heading}
                    find={ways.find}
                    onFind={(find) => show({ find })}
                    chosen={chosen}
                    onChoose={(place) => show({ chosen: place })}
                    onPress={(place) => {
                      show({ chosen: place })
                      if (narrow) ways.toResult()
                    }}
                    example={opened.id}
                    words={words}
                  />
                  <div className="about-page">
                    <p>{words.lead}</p>
                    <p className="banner">{words.banner}</p>
                  </div>
                </>
              ) : (
                <Fill
                  engine={work.engine}
                  generation={work.generation}
                  onField={(key) => show({ chosen: field(key) })}
                  onComplete={() => {
                    show({ result: 'response' })
                    ways.toResult()
                  }}
                  words={words}
                />
              )}
            </section>
            <Detail
              results={made.results}
              offered={made.offered}
              result={result}
              file={made.fileOf(result)}
              onResult={(next) => show({ result: next })}
              chosen={chosen}
              row={chosen.kind === 'field' ? made.rows.find(({ key }) => key === chosen.key) : undefined}
              target={ways.target}
              onField={ways.toField}
              onDetails={onDetails}
              onStep={ways.step}
              onClose={ways.close}
              fresh={made.freshOf(result)}
              form={opened.sample.form}
              letter={{ pdf: opened.letter, report: facts.report, placement, onPlacement: setPlacement }}
              isCorpus={made.isCorpus}
              headingRef={heading}
              covering={covered}
              stepped={ways.stepped}
              words={words}
            />
          </div>
        </div>
        {children}
      </main>
    </>
  )
}
