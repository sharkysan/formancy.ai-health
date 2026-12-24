/**
 * What the packages made, beside the list or the form: one result at a
 * time, at the lines of the field chosen; or its refusals, each in the
 * page's words and then the package's, with the place in the form it is
 * about; and the bytes to copy or to keep (0038).
 */
import type { Refusal } from '@formancy/health-core'
import type { Placement } from '@formancy/health-corpus/documents'
import type { FormSchema } from '@formancy/spec'
import { useEffect, useMemo, type ReactNode, type Ref } from 'react'
import { Copy } from './copy.js'
import { Download } from './download.js'
import type { FieldTarget } from './engine.js'
import { PDF_FILE, type Outcome } from './exports.js'
import { whyOf } from './field-list.js'
import { Icon } from './icons.js'
import { ItemFacts, Said, Untranslated } from './item-facts.js'
import { JsonView } from './json-view.js'
import { itemOf, linesOf, nearest } from './lines.js'
import { MAKERS, RESULTS, type ResultId, type Results } from './results.js'
import { placeOf, samePlace, type Place, type Row } from './rows.js'
import type { Words } from './words/index.js'

export interface DetailProps {
  readonly results: Results
  /** Those that can be made of what is open. */
  readonly offered: readonly ResultId[]
  readonly result: ResultId
  /** The file the result shown downloads as. */
  readonly file: string
  readonly onResult: (result: ResultId) => void
  /** What is chosen in the list, and its row where it is a field's. */
  readonly chosen: Place
  readonly row: Row | undefined
  /** The field the form drew for the row, where there is one to lead to. */
  readonly target: FieldTarget | undefined
  readonly onField: () => void
  /** To what is said beside a form of the visitor's own, where that is what is chosen. */
  readonly onDetails: (() => void) | undefined
  readonly onStep: (by: 1 | -1) => void
  readonly onClose: () => void
  /** The lines the last change of an answer brought, of the result shown. */
  readonly fresh: ReadonlySet<number>
  /** The form as it is read, for the place a refusal is about. */
  readonly form: FormSchema
  readonly letter: { readonly pdf: Uint8Array; readonly report: string; readonly placement: Placement; readonly onPlacement: (placement: Placement) => void }
  readonly isCorpus: (file: string, outcome: Outcome) => boolean
  readonly headingRef: Ref<HTMLHeadingElement>
  /** Whether it stands over the rest of the page, in a window too narrow for both. */
  readonly covering: boolean
  /** Whether the field chosen was gone to from here, by a control that keeps the keyboard: then it is said. */
  readonly stepped: boolean
  readonly words: Words
}

export function Detail(props: DetailProps) {
  const { results, offered, result, onResult, onClose, covering, words } = props
  const outcome = results[result]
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
    <section className="detail" aria-label={words[result].heading}>
      <Head {...props} />
      <div className="tabs" role="group" aria-label={words.results.label}>
        {offered.map((each) => (
          <button key={each} type="button" aria-pressed={each === result} onClick={() => onResult(each)}>
            {words.results.tabs[each]}
          </button>
        ))}
      </div>
      {result === 'letter' ? <Letter {...props.letter} words={words} /> : null}
      <Body {...props} outcome={outcome} />
      {outcome?.kind === 'made' ? <Take {...props} json={outcome.json} /> : null}
    </section>
  )
}

/** The field chosen, the way to it in the form, and to its neighbours. */
function Head({ row, chosen, target, onField, onDetails, onStep, onClose, headingRef, stepped, words }: DetailProps) {
  const label = row?.label
  const name = row === undefined ? (chosen.kind === 'field' ? chosen.key : words.places[chosen.kind]) : (label?.text ?? row.key)
  return (
    <header>
      <div className="name">
        <h2 tabIndex={-1} ref={headingRef}>
          {label === undefined ? name : <Said wording={label} />}
        </h2>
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
      </div>
      {/* The control pressed keeps the keyboard, so a screen reader would not hear which field it brought. */}
      <span className="heard" role="status">
        {stepped ? name : ''}
      </span>
      <Tool name="previous" label={words.results.previous} onPress={() => onStep(-1)} />
      <Tool name="next" label={words.results.next} onPress={() => onStep(1)} />
      <Tool name="close" label={words.results.close} onPress={onClose} />
    </header>
  )
}

function Tool({ name, label, onPress }: { readonly name: 'previous' | 'next' | 'close'; readonly label: string; readonly onPress: () => void }) {
  return (
    <button type="button" className={`tool ${name}`} aria-label={label} title={label} onClick={onPress}>
      <Icon name={name} />
    </button>
  )
}

function Body(props: DetailProps & { readonly outcome: Outcome | undefined }) {
  const { outcome, result, results, words } = props
  if (outcome === undefined) {
    // Not asked for: since what it is made of was refused, or since that failed.
    const failed = RESULTS.some((each) => results[each]?.kind === 'failed')
    return <p className="unmade">{!failed && (result === 'response' || result === 'document') ? words[result].notMade : words.resources.failed}</p>
  }
  switch (outcome.kind) {
    case 'failed':
      return <p className="unmade">{words.resources.failed}</p>
    case 'refused':
      return <Refused {...props} refusals={outcome.refusals} />
    case 'made':
      return <Made {...props} json={outcome.json} outcome={outcome} />
  }
}

function Made({
  json,
  outcome,
  result,
  chosen,
  row,
  fresh,
  file,
  isCorpus,
  covering,
  words,
}: DetailProps & { readonly json: string; readonly outcome: Outcome }) {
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
          <ItemFacts item={row.item} words={words.readOut} />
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
    </>
  )
}

/** The refusals listed at once: a language no text of a long form is in refuses it a thousand times over, and the list beside this leads to each. */
const LISTED = 50

/** The refusals, those at the place chosen first; and, of the form, the place of the first of them. */
function Refused({ result, refusals, chosen, form, covering, words }: DetailProps & { readonly refusals: readonly Refusal[] }) {
  const isHere = ({ path }: Refusal) => samePlace(placeOf(path, form, result), chosen)
  const ordered = [...refusals.filter(isHere), ...refusals.filter((each) => !isHere(each))]
  const listed = ordered.slice(0, LISTED)
  const path = listed[0]?.path ?? ''
  const json = useMemo(() => JSON.stringify(form), [form])
  const at = useMemo(() => (path.startsWith('form.') ? nearest(linesOf(json), path.slice('form.'.length)) : undefined), [json, path])
  return (
    <>
      <p className="made">{words.resources.refusedBy(MAKERS[result])}</p>
      <ul className="refusals">
        {listed.map((refusal, index) => (
          // A package lists its refusals in the order it found them, and a refusal has no identity of its own but its place in that list.
          <li key={index}>
            <p>
              <Icon name="refused" />
              <strong>{whyOf(refusal, words)}</strong>
            </p>
            {/* The package's own words, unchanged: in English, its rule and its message, which names a path and never a value (health-core's `Refusal`). */}
            <p lang="en">
              <code>{refusal.rule}</code> {refusal.message}
            </p>
          </li>
        ))}
        {ordered.length === listed.length ? null : (
          <li>
            <p>{words.results.more(ordered.length - listed.length)}</p>
          </li>
        )}
      </ul>
      {at === undefined || at === '' ? null : (
        <JsonView key="form" json={json} name={words.results.placeInForm} focus={at} asked={chosen} up={covering} words={words} />
      )}
    </>
  )
}

const PLACEMENTS: readonly Placement[] = ['data', 'binary']

/** The letter the page carries, and where its bytes go in the document made of it. */
function Letter({ pdf, report, placement, onPlacement, words }: DetailProps['letter'] & { readonly words: Words }): ReactNode {
  return (
    <div className="letter">
      <p>{words.letter.intro(report)}</p>
      <Download file={PDF_FILE} bytes={pdf} type="application/pdf">
        {words.resources.download(PDF_FILE)}
      </Download>
      <fieldset>
        <legend>{words.letter.placement}</legend>
        {PLACEMENTS.map((each) => (
          <label key={each}>
            <input type="radio" name="placement" value={each} checked={placement === each} onChange={() => onPlacement(each)} />
            {words.letter[each]}
          </label>
        ))}
      </fieldset>
    </div>
  )
}

/** What a person takes along: the bytes shown, as a file or on the clipboard, and how many of its lines the last change brought. */
function Take({ file, fresh, json, words }: DetailProps & { readonly json: string }) {
  return (
    <div className="take">
      {fresh.size === 0 ? null : <p className="brought">{words.results.fresh(fresh.size)}</p>}
      <Download file={file} bytes={json} type="application/fhir+json">
        {words.resources.download(file)}
      </Download>
      <Copy text={json} words={words.results} />
    </div>
  )
}
