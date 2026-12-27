/**
 * What the packages made, beside the list or the form: one result at a
 * time, at the lines of the field chosen; or its refusals, each by what it
 * means and what to do about it, with the package's own words folded under
 * them and the place in the form it is about; and the bytes to copy or to
 * keep (0038, 0050).
 */
import type { Refusal } from '@formancy/health-core'
import type { Placement } from '@formancy/health-corpus/documents'
import type { QuestionnaireContext } from '@formancy/health-questionnaire'
import type { FormSchema } from '@formancy/spec'
import { useMemo, type ReactNode } from 'react'
import { Download } from './download.js'
import type { FieldTarget } from './engine.js'
import type { Letters } from './examples.js'
import { PDF_FILE, type Observed, type Outcome } from './exports.js'
import { Icon } from './icons.js'
import { ItemFacts, Said, Untranslated } from './item-facts.js'
import { JsonView } from './json-view.js'
import { itemOf, linesOf, nearest } from './lines.js'
import { ObservedView, type ObservedViewProps } from './observed-view.js'
import { observedIn } from './observed.js'
import { Pane, type PaneProps } from './pane.js'
import { ProgramView, type ProgramViewProps } from './program-view.js'
import { MAKERS, RESULTS, type ResultId, type Results, type Shown, type Single } from './results.js'
import { placeOf, samePlace, type Place, type Row } from './rows.js'
import { Take } from './take.js'
import { Technical } from './technical.js'
import { meaningOf } from './why.js'
import type { Words } from './words/index.js'

export interface DetailProps extends PaneProps, Pick<ObservedViewProps, 'missing' | 'naming' | 'observationFile'>, Pick<ProgramViewProps, 'taken' | 'typed'> {
  readonly results: Results
  /** Those that can be made of what is open. */
  readonly offered: readonly ResultId[]
  readonly result: Shown
  /** The file a result downloads as. */
  readonly fileOf: (result: Single) => string
  readonly onResult: (result: Shown) => void
  /** What is chosen in the list, and its row where it is a field's. */
  readonly chosen: Place
  readonly row: Row | undefined
  /** The field the form drew for the row, where there is one to lead to. */
  readonly target: FieldTarget | undefined
  readonly onField: () => void
  /** To the form, where what an Observation waits for is answered; undefined where the form does not show it now. */
  readonly onAnswer: (() => void) | undefined
  /** To the answers, where the Observation of what is chosen would be. */
  readonly onAnswers: () => void
  /** What a refusal is about, by its name, and the way there. */
  readonly nameOf: (place: Place) => string
  readonly onPlace: (place: Place) => void
  /** To what is said beside a form of the visitor's own, where that is what is chosen. */
  readonly onDetails: (() => void) | undefined
  /** The lines the last change of an answer brought, of a result or of an Observation. */
  readonly freshOf: (name: string) => ReadonlySet<number>
  /** The form as it is read, for the place a refusal is about. */
  readonly form: FormSchema
  /** What is said beside the form, which the program that makes its Questionnaire says too. */
  readonly context: QuestionnaireContext
  /** The letter's PDF, and which of its renders that is. */
  readonly letter: {
    readonly is: keyof Letters
    readonly pdf: Uint8Array
    readonly report: string
    readonly placement: Placement
    readonly onPlacement: (placement: Placement) => void
  }
  readonly isCorpus: (file: string, outcome: Outcome) => boolean
}

/** What is said of one result: the pane's properties, of a result and not of the program. */
type ResultProps = DetailProps & { readonly result: ResultId }

export function Detail(props: DetailProps) {
  const { offered, result, onResult, chosen, row, form, context, taken, typed, words } = props
  const label = row?.label
  const name = row === undefined ? (chosen.kind === 'field' ? chosen.key : words.places[chosen.kind]) : (label?.text ?? row.key)
  return (
    <Pane
      {...props}
      label={words[result].heading}
      name={name}
      heading={label === undefined ? name : <Said wording={label} />}
      beside={<Beside {...props} name={name} />}
    >
      <div className="tabs" role="group" aria-label={words.results.label}>
        {[...offered, 'program' as const].map((each) => (
          <button key={each} type="button" aria-pressed={each === result} onClick={() => onResult(each)}>
            {each === 'program' ? words.program.tab : words.results.tabs[each]}
          </button>
        ))}
      </div>
      {result === 'program' ? <ProgramView form={form} context={context} taken={taken} typed={typed} words={words} /> : <Result {...props} result={result} />}
    </Pane>
  )
}

/** One result, and what a person takes along of it. */
function Result(props: ResultProps) {
  const { results, result, letter, words } = props
  return (
    <>
      {result === 'letter' ? <Letter {...letter} made={results.letter?.kind === 'made'} words={words} /> : null}
      <Body {...props} outcome={results[result]} />
    </>
  )
}

/** Beside the field's name: its linkId, the way to it in the form, and to what the visitor said of it or, where that is chosen, beside the form. */
function Beside({ row, chosen, target, onField, onDetails, naming, context, name, words }: DetailProps & { readonly name: string }) {
  const named = naming !== undefined && chosen.kind === 'field' ? observedIn(chosen.key, context.observations) : undefined
  return (
    <>
      {row?.name === undefined ? null : <code>{row.name}</code>}
      {chosen.kind !== 'details' || onDetails === undefined ? null : (
        <button type="button" className="link" onClick={onDetails}>
          {words.details.change}
        </button>
      )}
      {target === undefined ? null : target.shown ? (
        <button type="button" className="link" aria-label={words.readOut.toFieldOf(name)} onClick={onField}>
          {words.readOut.toField}
        </button>
      ) : (
        <span className="not-shown">{words.readOut.notShown}</span>
      )}
      {named === undefined ? null : (
        <button type="button" className="link" onClick={() => naming?.onName(named.linkId)}>
          {words.naming.change}
        </button>
      )}
    </>
  )
}

function Body(props: ResultProps & { readonly outcome: Outcome | Observed | undefined }) {
  const { outcome, result, results, words, context } = props
  if (result === 'observations' && context.observations !== undefined && results.response?.kind === 'refused')
    // Why there is no response is why there is no Observation: it is said here, where somebody typing looks.
    return (
      <>
        <Refused {...props} result="response" refusals={results.response.refusals} />
        <p className="made">{words.observations.notMade}</p>
      </>
    )
  if (result === 'observations' && results.questionnaire?.kind === 'made' && (outcome === undefined || 'of' in outcome))
    return <ObservedView {...props} observed={outcome} definitions={context.observations} />
  if (outcome === undefined) {
    // Not asked for: since what it is made of was refused, or since that failed.
    const failed = RESULTS.some((each) => results[each]?.kind === 'failed')
    // Of the Observations of a form that is refused, what is said of its response: there is none to take them out of.
    const notMade = result === 'document' ? words.document.notMade : words.response.notMade
    return <p className="unmade">{!failed && result !== 'letter' && result !== 'questionnaire' ? notMade : words.resources.failed}</p>
  }
  switch (outcome.kind) {
    case 'failed':
      return <p className="unmade">{words.resources.failed}</p>
    case 'refused':
      return <Refused {...props} refusals={outcome.refusals} />
    case 'made':
      return 'of' in outcome ? null : <Made {...props} result={result as Single} json={outcome.json} outcome={outcome} />
  }
}

function Made({
  json,
  outcome,
  result,
  chosen,
  row,
  freshOf,
  fileOf,
  isCorpus,
  covering,
  context,
  words,
}: ResultProps & { readonly result: Single; readonly json: string; readonly outcome: Outcome }) {
  const [file, fresh] = [fileOf(result), freshOf(result)]
  const focus = useMemo(() => (chosen.kind === 'field' ? itemOf(linesOf(json), chosen.key) : undefined), [json, chosen])
  const label = row?.label
  return (
    <>
      <p className="made">
        {words.resources.madeBy(MAKERS[result])}
        {isCorpus(file, outcome) ? ` ${words.resources.corpus(file)}` : ''}
      </p>
      {result === 'questionnaire' && row?.item !== undefined ? (
        <>
          {label?.untranslated === true ? (
            <p className="made">
              <Untranslated wording={label} words={words.readOut} />
            </p>
          ) : null}
          <ItemFacts item={row.item} observing={context.observations !== undefined} words={words.readOut} />
        </>
      ) : null}
      <JsonView
        key={file}
        json={json}
        name={words.resources.asJson(words[result].heading)}
        focus={focus}
        asked={chosen}
        fresh={fresh}
        up={covering}
        words={words}
      />
      <Take file={file} json={json} fresh={fresh} words={words} />
    </>
  )
}

/** The refusals listed at once: a language no text of a long form is in refuses it a thousand times over, and the list beside this leads to each. */
const LISTED = 50

/** The refusals, those at the place chosen first; and, of the form, the place of the first of them. */
function Refused({ result, refusals, chosen, form, context, nameOf, onPlace, covering, words }: ResultProps & { readonly refusals: readonly Refusal[] }) {
  const isHere = ({ path }: Refusal) => samePlace(placeOf(path, form, result), chosen)
  const isNamed = ({ path }: Refusal) => {
    const place = placeOf(path, form, result)
    return place.kind === 'field' && observedIn(place.key, context.observations) !== undefined
  }
  const ordered = [...refusals.filter(isHere), ...refusals.filter((each) => !isHere(each))]
  const listed = ordered.slice(0, LISTED)
  const path = listed[0]?.path ?? ''
  const json = useMemo(() => JSON.stringify(form), [form])
  const at = useMemo(() => (path.startsWith('form.') ? nearest(linesOf(json), path.slice('form.'.length)) : undefined), [json, path])
  return (
    <>
      <div className="refused">
        <ul className="refusals">
          {listed.map((refusal, index) => {
            const { why, todo } = meaningOf(refusal, isNamed(refusal), words)
            return (
              // A package lists its refusals in the order it found them, and a refusal has no identity of its own but its place in that list.
              <li key={index}>
                <p>
                  <Icon name="refused" />
                  <span>
                    {/* Under the name of the field chosen, one of another field would be read as this one's. */}
                    {isHere(refusal) ? null : <Elsewhere place={placeOf(refusal.path, form, result)} nameOf={nameOf} onPlace={onPlace} />}
                    <strong>{why}</strong>
                  </span>
                </p>
                {todo === undefined || listed.findIndex((each) => meaningOf(each, isNamed(each), words).todo === todo) < index ? null : <p>{todo}</p>}
              </li>
            )
          })}
          {ordered.length === listed.length ? null : (
            <li>
              <p>{words.results.more(ordered.length - listed.length)}</p>
            </li>
          )}
        </ul>
        <Technical maker={MAKERS[result]} refusals={listed} words={words} />
      </div>
      {at === undefined || at === '' ? null : (
        <>
          <p className="made">{words.results.placeInForm}</p>
          <JsonView key="form" json={json} name={words.results.placeInForm} focus={at} asked={chosen} up={covering} words={words} />
        </>
      )}
    </>
  )
}

/** What a refusal is about, where that is not what is chosen: its name, and the way to it. */
function Elsewhere({ place, nameOf, onPlace }: { readonly place: Place } & Pick<DetailProps, 'nameOf' | 'onPlace'>) {
  return (
    <>
      <button type="button" className="link" onClick={() => onPlace(place)}>
        {nameOf(place)}
      </button>
      {': '}
    </>
  )
}

const PLACEMENTS: readonly Placement[] = ['data', 'binary']

/** The letter the page carries, and where its bytes go in the document made of it: where none is, the choice would look like what is wrong. */
function Letter({
  is,
  pdf,
  report,
  placement,
  onPlacement,
  made,
  words,
}: DetailProps['letter'] & { readonly made: boolean; readonly words: Words }): ReactNode {
  return (
    <div className="with">
      <p>{words.letter.is[is](report)}</p>
      <Download file={PDF_FILE} bytes={pdf} type="application/pdf">
        {words.resources.download(PDF_FILE)}
      </Download>
      {made ? (
        <fieldset>
          <legend>{words.letter.placement}</legend>
          {PLACEMENTS.map((each) => (
            <label key={each}>
              <input type="radio" name="placement" value={each} checked={placement === each} onChange={() => onPlacement(each)} />
              {words.letter[each]}
            </label>
          ))}
        </fieldset>
      ) : null}
    </div>
  )
}
