/**
 * What the packages make of what is open, kept while what each is made of
 * stays the same: the results and the verdict over them, the list of
 * fields with every refusal at its place, and which lines the last change
 * of an answer brought. The one place the page's parts read it from.
 */
import type { Placement } from '@formancy/health-corpus/documents'
import { useMemo } from 'react'
import { isOnPurpose, type Letters, type Opened, type OpenedId } from './examples.js'
import { answeredOf, answeredOwnOf, answeredVitalsOf, byFile, FILES, firstOf, letterOf, type Observed, type Outcome, type Sample } from './exports.js'
import type { Facts } from './facts.js'
import type { Placed } from './field-list.js'
import { useFresh } from './fresh.js'
import { readOut, type ReadOut } from './read-out.js'
import { fileOf, OF_ONES_OWN, OF_REFERRAL, OF_VITALS, verdictOf, type ResultId, type Results, type Single, type Verdict } from './results.js'
import { observedIn } from './observed.js'
import { ownFile, ownObservationFile } from './own.js'
import { placeOf, rowsOf, type Place, type Row } from './rows.js'
import type { Work } from './work.js'
import type { Language } from './words/index.js'

export interface Made {
  readonly results: Results
  /** Which of them can be made of what is open. */
  readonly offered: readonly ResultId[]
  readonly verdict: Verdict
  /** How many required answers a form of the visitor's own still lacks: its response is in progress while any does. */
  readonly missing: number
  /** The fields those are of, by key, in the form's order. */
  readonly lacking: readonly string[]
  /** How many Observations are made; undefined where nothing says that an answer is one. */
  readonly observed: number | undefined
  /** The verdict's refusals, each with what it is about. */
  readonly refused: readonly Placed[]
  /** The Questionnaire read out, where there is one. */
  readonly read: ReadOut | undefined
  readonly rows: readonly Row[]
  /** Whose answers these are: the corpus's own, the referral's or the measurements' changed, an example's broken on purpose, or to a form of the visitor's own. */
  readonly answers: 'sample' | 'changed' | 'remeasured' | 'broken' | 'own'
  /** Whether they are others than it opened with. */
  readonly changed: boolean
  /** The lines the last change of an answer brought, of a result by its id, or of an Observation by its name. */
  readonly freshOf: (name: string) => ReadonlySet<number>
  readonly isCorpus: (file: string, outcome: Outcome) => boolean
  /** The file a result downloads as. */
  readonly fileOf: (result: Single) => string
  /** The file an Observation downloads as: of the item `linkId`, and which of the `count` its answers make. */
  readonly observationFile: (linkId: string, index: number, count: number) => string
}

const jsonOf = (outcome: Outcome | undefined): string | undefined => (outcome?.kind === 'made' ? outcome.json : undefined)

/** What `answers` to what is open make: a response, of a referral the document that carries it, and of the measurements or a form of the visitor's own its Observations. */
function answeredIn(
  { id, sample }: Opened,
  answers: unknown,
): {
  readonly response: Outcome
  readonly document?: Outcome | undefined
  readonly observations?: Observed | undefined
  readonly missing?: number
  readonly lacking?: readonly string[]
} {
  return id === 'own' ? answeredOwnOf(sample, answers) : id === 'vitals' ? answeredVitalsOf(sample, answers) : answeredOf(sample, answers)
}

/** What is made of what is open. */
const offeredOf = (id: OpenedId): readonly ResultId[] => (id === 'own' ? OF_ONES_OWN : id === 'vitals' ? OF_VITALS : OF_REFERRAL)

/** What is made of `opened` with `answers`: no response where the form is refused, since it would be refused for the form again. */
function resultsOf(
  opened: Opened,
  answers: unknown,
  placement: Placement,
): { readonly results: Results; readonly missing: number; readonly lacking: readonly string[] } {
  const { questionnaire } = opened
  const answered = questionnaire.kind === 'made' ? answeredIn(opened, answers) : undefined
  const letter = offeredOf(opened.id).includes('letter') ? letterOf(opened.letter, placement) : undefined
  const { response, observations, document, missing = 0, lacking = [] } = answered ?? {}
  const places = lacking.map((path) => placeOf(path, opened.sample.form, 'response'))
  return {
    results: { questionnaire, response, observations, document, letter },
    missing,
    lacking: places.flatMap((place) => (place.kind === 'field' ? [place.key] : [])),
  }
}

function placedOf(verdict: Verdict, { form, questionnaireContext: { observations } }: Pick<Sample, 'form' | 'questionnaireContext'>): readonly Placed[] {
  if (verdict.kind !== 'refused') return []
  return verdict.refusals.map((refusal) => {
    const place = placeOf(refusal.path, form, verdict.result)
    return { refusal, place, named: place.kind === 'field' && observedIn(place.key, observations) !== undefined }
  })
}

/** Where the page goes when `opened` is chosen: the result that is refused, at the first place it is; or what is made, at the first field: of the measurements the Observations, which they are there for (0050), of any other the Questionnaire. */
export function firstPlace(opened: Opened, placement: Placement): { readonly result: ResultId; readonly place: Place } {
  const verdict = verdictOf(resultsOf(opened, opened.sample.answers, placement).results)
  const { form } = opened.sample
  const [first] = placedOf(verdict, opened.sample)
  return {
    result: verdict.kind !== 'made' ? verdict.result : opened.id === 'vitals' ? 'observations' : 'questionnaire',
    place: first?.place ?? { kind: 'field', key: rowsOf(undefined, form, '')[0]?.key ?? '' },
  }
}

/** What an Observation is known by among the texts of what is open: its item's linkId, and which of its answers it is. */
export const observationName = (linkId: string, index: number): string => `${linkId} ${String(index)}`

/** Every text an answer may change, by what it is known by. */
function textsOf({ response, document, observations }: Results): ReadonlyMap<string, string> {
  const texts = new Map<string, string>()
  if (response?.kind === 'made') texts.set('response', response.json)
  if (document?.kind === 'made') texts.set('document', document.json)
  if (observations?.kind === 'made')
    for (const [linkId, each] of observations.of) each.forEach((json, index) => texts.set(observationName(linkId, index), json))
  return texts
}

/** What the page says of the answers to `id`: its first ones, or changed. */
function whose(id: OpenedId, changed: boolean): Made['answers'] {
  if (id === 'own') return 'own'
  if (!changed) return isOnPurpose(id) ? 'broken' : 'sample'
  return id === 'vitals' ? 'remeasured' : 'changed'
}

/** The file a result of what is open downloads as: its name in the corpus, or one of the visitor's own form's. */
function fileIn({ id, sample }: Opened, result: Single, placement: Placement): string {
  if (result === 'questionnaire' || result === 'response') {
    if (id === 'own') return ownFile(sample.form, result)
    if (id === 'vitals') return FILES.vitals[result]
  }
  return fileOf(result, placement)
}

export function useMade(
  work: Work,
  { sample, letters, facts }: { sample: Sample; letters: Letters; facts: Facts },
  placement: Placement,
  language: Language,
): Made {
  const { opened, answers, generation } = work
  const { questionnaire } = opened
  const { form } = opened.sample
  const { results, missing, lacking } = useMemo(() => resultsOf(opened, answers, placement), [opened, answers, placement])
  const read = useMemo(() => (questionnaire.kind === 'made' ? readOut(questionnaire.json, language) : undefined), [questionnaire, language])
  const rows = useMemo(() => rowsOf(read, form, language), [read, form, language])
  // The answers are changed while they make another response than the example's own do.
  const own = useMemo(() => (questionnaire.kind === 'made' ? jsonOf(answeredIn(opened, opened.sample.answers).response) : undefined), [questionnaire, opened])
  const changed = questionnaire.kind === 'made' && jsonOf(results.response) !== own
  // The build found the first resources the corpus's entries of their
  // names, byte for byte, and listed them: a resource is one while it is
  // the first's bytes.
  const first = useMemo(() => byFile(firstOf(sample, letters.pdf)), [sample, letters])
  const texts = useMemo(() => textsOf(results), [results])
  const freshOf = useFresh(texts, generation)
  const verdict = useMemo(() => verdictOf(results), [results])
  const refused = useMemo(() => placedOf(verdict, opened.sample), [verdict, opened])
  const { id } = opened
  const isOwn = id === 'own'
  return {
    results,
    offered: offeredOf(id),
    verdict,
    missing,
    lacking,
    observed: results.observations?.kind === 'made' ? [...results.observations.of.values()].flat().length : undefined,
    refused,
    read,
    rows,
    answers: whose(id, changed),
    changed,
    freshOf,
    fileOf: (result) => fileIn(opened, result, placement),
    observationFile: (linkId, index, count) => (isOwn ? ownObservationFile(form, linkId, index, count) : FILES.vitals.observation(linkId)),
    isCorpus: (file, outcome) => !isOwn && facts.corpus.includes(file) && jsonOf(outcome) !== undefined && jsonOf(outcome) === jsonOf(first.get(file)),
  }
}
