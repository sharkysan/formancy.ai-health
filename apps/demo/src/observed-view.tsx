/**
 * The Observation the answer to the chosen field is in (0047): what it says
 * at a glance, its JSON at the lines that say it, and the bytes to take
 * along. A field that is none says so, and one nobody answered has none. Of
 * a form of the visitor's own, which fields are some is theirs to say, and
 * here is where they are asked (0048).
 */
import type { QuestionnaireContext } from '@formancy/health-questionnaire'
import { useMemo } from 'react'
import type { Observed, Outcome } from './exports.js'
import { Code } from './item-facts.js'
import { JsonView } from './json-view.js'
import { observationName } from './made.js'
import type { Nameable } from './naming.js'
import { observedIn, readingOf, type Measured, type Reading } from './observed.js'
import type { ReadCode, ReadItem } from './read-out.js'
import { MAKERS } from './results.js'
import type { Place, Row } from './rows.js'
import { Take } from './take.js'
import type { Words } from './words/index.js'

/** What a form of the visitor's own is asked: what can be said of the field chosen, and the way to say it. */
export interface Naming {
  readonly nameable: Nameable | undefined
  readonly onName: (key: string) => void
}

export interface ObservedViewProps {
  /** Undefined while the answers are none to make any of: a required one is missing, or no field is said to be one. */
  readonly observed: Extract<Observed, { kind: 'made' }> | undefined
  /** How many required answers are missing. */
  readonly missing: number
  /** Undefined where nothing of the form is the visitor's to say. */
  readonly naming: Naming | undefined
  /** What the host says is an observation, beside the form. */
  readonly definitions: QuestionnaireContext['observations']
  readonly chosen: Place
  /** The row chosen, whose item says what an Observation of its answer would be of. */
  readonly row: Row | undefined
  /** To the form, where the first required answer that is missing is given, or where the field chosen, or the first of a group's, is; undefined where the form shows none of them now. */
  readonly onAnswer: (() => void) | undefined
  /** To the answers, where the one of a field that is no observation is. */
  readonly onAnswers: () => void
  /** The lines the last change of an answer brought, of an Observation by its name. */
  readonly freshOf: (name: string) => ReadonlySet<number>
  /** The file one downloads as: of the item `linkId`, and which of the `count` its answers make. */
  readonly observationFile: (linkId: string, index: number, count: number) => string
  readonly isCorpus: (file: string, outcome: Outcome) => boolean
  readonly covering: boolean
  readonly words: Words
}

export function ObservedView({ observed, missing, naming, definitions, chosen, row, onAnswer, onAnswers, observationFile, ...shown }: ObservedViewProps) {
  const { words } = shown
  const named = chosen.kind === 'field' ? observedIn(chosen.key, definitions) : undefined
  if (named === undefined) return <Unnamed naming={naming} onAnswers={onAnswers} words={words} />
  if (observed === undefined)
    return <None why={words.observations.unfinished(missing)} to={words.observations.toMissing} item={row?.item} onAnswer={onAnswer} words={words} />
  const texts = observed.of.get(named.linkId) ?? []
  if (texts.length === 0) return <None why={words.observations.unanswered} to={words.observations.answer} item={row?.item} onAnswer={onAnswer} words={words} />
  return texts.map((json, index) => {
    const name = observationName(named.linkId, index)
    return (
      <One
        // Of several, each has the room of one less: drawn anew, its own lines are gone to again.
        key={`${name} ${String(texts.length)}`}
        name={name}
        json={json}
        file={observationFile(named.linkId, index, texts.length)}
        which={texts.length === 1 ? undefined : `${String(index + 1)}/${String(texts.length)}`}
        component={named.component}
        chosen={chosen}
        yours={naming !== undefined}
        {...shown}
      />
    )
  })
}

interface NoneProps extends Pick<ObservedViewProps, 'onAnswer' | 'words'> {
  readonly why: string
  /** The name of the way on. */
  readonly to: string
  readonly item: ReadItem | undefined
}

/** Of a field that is one and has none yet: why, the way to where it is answered, and what it would be of, read from its item. */
function None({ why, to, item, onAnswer, words }: NoneProps) {
  return (
    <>
      <div className="with">
        <p>{why}</p>
        {onAnswer === undefined ? null : (
          <button type="button" className="quiet" onClick={onAnswer}>
            {to}
          </button>
        )}
      </div>
      <dl className="facts">
        <dt>{words.readOut.code}</dt>
        {item?.codes.map((code) => (
          <dd key={`${code.system}|${code.code}`}>
            <Code of={code} />
          </dd>
        ))}
        {item?.unit === undefined ? null : (
          <>
            <dt>{words.readOut.unit}</dt>
            <dd>{item.unit}</dd>
          </>
        )}
      </dl>
    </>
  )
}

/** Of a field nothing says is one: that there is none, the way to its answer, and, where it is the visitor's to say, to say it is. */
function Unnamed({ naming, onAnswers, words }: Pick<ObservedViewProps, 'naming' | 'onAnswers' | 'words'>) {
  const { observations } = words
  const { nameable, onName } = naming ?? {}
  const why = nameable === undefined ? observations.none : nameable.unfit === undefined ? observations.unnamed : observations.cannot[nameable.unfit]
  return (
    <div className="with">
      <p>
        {why}{' '}
        <button type="button" className="link" onClick={onAnswers}>
          {observations.toAnswers}
        </button>
      </p>
      {nameable === undefined || nameable.unfit !== undefined || onName === undefined ? null : (
        <button type="button" className="primary" onClick={() => onName(nameable.key)}>
          {words.naming.start}
        </button>
      )}
    </div>
  )
}

interface OneProps extends Omit<ObservedViewProps, 'observed' | 'missing' | 'naming' | 'definitions' | 'row' | 'onAnswer' | 'onAnswers' | 'observationFile'> {
  readonly json: string
  readonly name: string
  readonly file: string
  /** Which of several it is, where the field's answers make more than one. */
  readonly which: string | undefined
  readonly component: number | undefined
  /** Whether its code and its unit are the visitor's. */
  readonly yours: boolean
}

function One({ json, name, file, which, component, chosen, yours, freshOf, isCorpus, covering, words }: OneProps) {
  const reading = useMemo(() => readingOf(json), [json])
  const fresh = freshOf(name)
  const { heading } = words.observations
  return (
    <>
      {reading === undefined ? null : <Facts reading={reading} words={words} />}
      <JsonView
        json={json}
        name={words.resources.asJson(which === undefined ? heading : `${heading} ${which}`)}
        focus={component === undefined ? reading?.at : `component[${String(component)}]`}
        asked={chosen}
        fresh={fresh}
        up={covering}
        words={words}
      />
      {/* Under it, so that on a phone the lines a change brought are in view with what they say. */}
      <p className="made">
        {words.observations[yours ? 'madeOfYours' : 'madeBy'](MAKERS.observations)}
        {isCorpus(file, { kind: 'made', json }) ? ` ${words.resources.corpus(file)}` : ''}
      </p>
      <Take file={file} json={json} fresh={fresh} words={words} />
    </>
  )
}

function Facts({ reading: { code, measured, parted }, words }: { readonly reading: Reading; readonly words: Words }) {
  return (
    <dl className="facts">
      <dt>{words.readOut.code}</dt>
      <dd>
        <Code of={code} />
      </dd>
      {measured.map((each) => (
        <Value key={each.code.code} name={parted ? each.code : undefined} of={each} words={words} />
      ))}
    </dl>
  )
}

/** A value under its name: the one there is, or each of a panel's, by the word its code system has for it. */
function Value({ name, of: { value, unasked }, words }: { readonly name: ReadCode | undefined; readonly of: Measured; readonly words: Words }) {
  const { observations, readOut } = words
  return (
    <>
      {name === undefined ? <dt>{observations.value}</dt> : <dt lang="en">{name.display ?? name.code}</dt>}
      <dd>
        {typeof value === 'boolean' ? (value ? readOut.yes : readOut.no) : (value ?? observations[unasked ? 'unasked' : 'missing'])}
        {name?.display === undefined ? null : (
          <>
            {' '}
            (<code>{name.code}</code>)
          </>
        )}
      </dd>
    </>
  )
}
