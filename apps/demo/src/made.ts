/**
 * What the packages make of what is open, kept while what each is made of
 * stays the same: the four results and the verdict over them, the list of
 * fields with every refusal at its place, and which lines the last change
 * of an answer brought. The one place the page's parts read it from.
 */
import type { Placement } from '@formancy/health-corpus/documents'
import { useMemo, useState } from 'react'
import { newLines } from './changed.js'
import type { Letters, Opened } from './examples.js'
import { answeredOf, answeredOwnOf, byFile, firstOf, letterOf, questionnaireOf, type Outcome, type Sample } from './exports.js'
import type { Facts } from './facts.js'
import type { Placed } from './field-list.js'
import { linesOf } from './lines.js'
import { readOut, type ReadOut } from './read-out.js'
import { fileOf, OF_ONES_OWN, RESULTS, verdictOf, type ResultId, type Results, type Verdict } from './results.js'
import { ownFile } from './own.js'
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
  /** The verdict's refusals, each with what it is about. */
  readonly refused: readonly Placed[]
  /** The Questionnaire read out, where there is one. */
  readonly read: ReadOut | undefined
  readonly rows: readonly Row[]
  /** Whose answers these are: the corpus's referral's own, changed, an example's broken on purpose, or to a form of the visitor's own. */
  readonly answers: 'sample' | 'changed' | 'broken' | 'own'
  /** Whether they are others than it opened with. */
  readonly changed: boolean
  /** The lines of a result the last change of an answer brought. */
  readonly freshOf: (result: ResultId) => ReadonlySet<number>
  readonly isCorpus: (file: string, outcome: Outcome) => boolean
  /** The file a result downloads as. */
  readonly fileOf: (result: ResultId) => string
}

const jsonOf = (outcome: Outcome | undefined): string | undefined => (outcome?.kind === 'made' ? outcome.json : undefined)

/** What `answers` to what is open make: a response, and of a referral the document that carries it. */
const answeredIn = (opened: Opened, answers: unknown): { readonly response: Outcome; readonly document?: Outcome | undefined; readonly missing?: number } =>
  opened.id === 'own' ? answeredOwnOf(opened.sample, answers) : answeredOf(opened.sample, answers)

/** What is made of `opened` with `answers`: no response where the form is refused, since it would be refused for the form again. */
function resultsOf(
  opened: Opened,
  answers: unknown,
  placement: Placement,
  questionnaire = questionnaireOf(opened.sample),
): { readonly results: Results; readonly missing: number } {
  const answered = questionnaire.kind === 'made' ? answeredIn(opened, answers) : undefined
  const letter = opened.id === 'own' ? undefined : letterOf(opened.letter, placement)
  return { results: { questionnaire, response: answered?.response, document: answered?.document, letter }, missing: answered?.missing ?? 0 }
}

const placedOf = (verdict: Verdict, form: Sample['form']): readonly Placed[] =>
  verdict.kind === 'refused' ? verdict.refusals.map((refusal) => ({ refusal, place: placeOf(refusal.path, form, verdict.result) })) : []

/** Where the page goes when `opened` is chosen: the result that is refused, at the first place it is, or the Questionnaire at the first field. */
export function firstPlace(opened: Opened, placement: Placement): { readonly result: ResultId; readonly place: Place } {
  const verdict = verdictOf(resultsOf(opened, opened.sample.answers, placement).results)
  const { form } = opened.sample
  const [first] = placedOf(verdict, form)
  return {
    result: verdict.kind === 'made' ? 'questionnaire' : verdict.result,
    place: first?.place ?? { kind: 'field', key: rowsOf(undefined, form, '')[0]?.key ?? '' },
  }
}

const NONE: ReadonlySet<number> = new Set()

/**
 * The lines of `json` that the change before it brought, while `of`, what
 * is open and since when, is the same: a refusal between two resources is
 * no text to compare with, so the one before it is kept.
 */
function useFresh(json: string | undefined, of: number): ReadonlySet<number> {
  const [held, setHeld] = useState({ json, of, fresh: NONE })
  if (held.of !== of) setHeld({ json, of, fresh: NONE })
  else if (json !== undefined && json !== held.json) {
    const texts = (text: string) => linesOf(text).map((line) => line.text)
    setHeld({ json, of, fresh: held.json === undefined ? NONE : newLines(texts(held.json), texts(json)) })
  }
  return held.fresh
}

export function useMade(
  work: Work,
  { sample, letters, facts }: { sample: Sample; letters: Letters; facts: Facts },
  placement: Placement,
  language: Language,
): Made {
  const { opened, answers, generation } = work
  const { form } = opened.sample
  const questionnaire = useMemo(() => questionnaireOf(opened.sample), [opened])
  const { results, missing } = useMemo(() => resultsOf(opened, answers, placement, questionnaire), [opened, answers, placement, questionnaire])
  const read = useMemo(() => (questionnaire.kind === 'made' ? readOut(questionnaire.json, language) : undefined), [questionnaire, language])
  const rows = useMemo(() => rowsOf(read, form, language), [read, form, language])
  // The answers are changed while they make another response than the example's own do.
  const own = useMemo(() => (questionnaire.kind === 'made' ? jsonOf(answeredIn(opened, opened.sample.answers).response) : undefined), [questionnaire, opened])
  const changed = questionnaire.kind === 'made' && jsonOf(results.response) !== own
  // The build found the first resources the corpus's entries of their
  // names, byte for byte, and listed them: a resource is one while it is
  // the first's bytes.
  const first = useMemo(() => byFile(firstOf(sample, letters.pdf)), [sample, letters])
  const response = useFresh(jsonOf(results.response), generation)
  const document = useFresh(jsonOf(results.document), generation)
  const verdict = useMemo(() => verdictOf(results), [results])
  const refused = useMemo(() => placedOf(verdict, form), [verdict, form])
  const isOwn = opened.id === 'own'
  return {
    results,
    offered: isOwn ? OF_ONES_OWN : RESULTS,
    verdict,
    missing,
    refused,
    read,
    rows,
    answers: isOwn ? 'own' : changed ? 'changed' : opened.id === 'sample' ? 'sample' : 'broken',
    changed,
    freshOf: (result) => (result === 'response' ? response : result === 'document' ? document : NONE),
    fileOf: (result) => (isOwn && (result === 'questionnaire' || result === 'response') ? ownFile(form, result) : fileOf(result, placement)),
    isCorpus: (file, outcome) => !isOwn && facts.corpus.includes(file) && jsonOf(outcome) !== undefined && jsonOf(outcome) === jsonOf(first.get(file)),
  }
}
