/**
 * The Observation the answer to the chosen field is in (0047): what it says
 * at a glance, its JSON at the lines that say it, and the bytes to take
 * along. A field that is none says so, and one nobody answered has none.
 */
import type { QuestionnaireContext } from '@formancy/health-questionnaire'
import { useMemo } from 'react'
import { FILES, type Observed, type Outcome } from './exports.js'
import { Code } from './item-facts.js'
import { JsonView } from './json-view.js'
import { observationName } from './made.js'
import { observedIn, readingOf, type Reading } from './observed.js'
import type { ReadCode } from './read-out.js'
import { MAKERS } from './results.js'
import type { Place } from './rows.js'
import { Take } from './take.js'
import type { Words } from './words/index.js'

export interface ObservedViewProps {
  readonly observed: Extract<Observed, { kind: 'made' }>
  /** What the host says is an observation, beside the form. */
  readonly definitions: QuestionnaireContext['observations']
  readonly chosen: Place
  /** To the answers, where the one of a field that is no observation is. */
  readonly onAnswers: () => void
  /** The lines the last change of an answer brought, of an Observation by its name. */
  readonly freshOf: (name: string) => ReadonlySet<number>
  readonly isCorpus: (file: string, outcome: Outcome) => boolean
  readonly covering: boolean
  readonly words: Words
}

export function ObservedView({ observed, definitions, chosen, onAnswers, ...shown }: ObservedViewProps) {
  const { words } = shown
  const named = chosen.kind === 'field' ? observedIn(chosen.key, definitions) : undefined
  if (named === undefined)
    return (
      <p className="made">
        {words.observations.none}{' '}
        <button type="button" className="link" onClick={onAnswers}>
          {words.observations.toAnswers}
        </button>
      </p>
    )
  const texts = observed.of.get(named.linkId) ?? []
  if (texts.length === 0) return <p className="made">{words.observations.unanswered}</p>
  return texts.map((json, index) => {
    const name = observationName(named.linkId, index)
    return <One key={name} name={name} json={json} file={FILES.vitals.observation(named.linkId)} component={named.component} chosen={chosen} {...shown} />
  })
}

interface OneProps extends Omit<ObservedViewProps, 'observed' | 'definitions' | 'onAnswers'> {
  readonly json: string
  readonly name: string
  readonly file: string
  readonly component: number | undefined
}

function One({ json, name, file, component, chosen, freshOf, isCorpus, covering, words }: OneProps) {
  const reading = useMemo(() => readingOf(json), [json])
  const fresh = freshOf(name)
  return (
    <>
      {reading === undefined ? null : <Facts reading={reading} words={words} />}
      <JsonView
        json={json}
        name={words.resources.asJson(words.observations.heading)}
        focus={component === undefined ? reading?.at : `component[${String(component)}]`}
        asked={chosen}
        fresh={fresh}
        up={covering}
        words={words}
      />
      {/* Under it, so that on a phone the lines a change brought are in view with what they say. */}
      <p className="made">
        {words.observations.madeBy(MAKERS.observations)}
        {isCorpus(file, { kind: 'made', json }) ? ` ${words.resources.corpus(file)}` : ''}
      </p>
      <Take file={file} json={json} fresh={fresh} words={words} />
    </>
  )
}

function Facts({ reading: { code, measured }, words }: { readonly reading: Reading; readonly words: Words }) {
  return (
    <dl className="facts">
      <dt>{words.readOut.code}</dt>
      <dd>
        <Code of={code} />
      </dd>
      {measured.map((each) => (
        <Value key={each.code.code} name={measured.length === 1 ? undefined : each.code} value={each.value} words={words} />
      ))}
    </dl>
  )
}

/** A value under its name: the one there is, or each of a panel's, by the word its code system has for it. */
function Value({ name, value, words }: { readonly name: ReadCode | undefined; readonly value: string | undefined; readonly words: Words }) {
  return (
    <>
      {name === undefined ? <dt>{words.observations.value}</dt> : <dt lang="en">{name.display ?? name.code}</dt>}
      <dd>
        {value ?? words.observations.missing}
        {name === undefined ? null : (
          <>
            {' '}
            (<code>{name.code}</code>)
          </>
        )}
      </dd>
    </>
  )
}
