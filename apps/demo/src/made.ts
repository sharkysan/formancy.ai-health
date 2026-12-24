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
import { answeredOf, byFile, firstOf, letterOf, questionnaireOf, type Outcome, type Sample } from './exports.js'
import type { Facts } from './facts.js'
import type { Placed } from './field-list.js'
import { linesOf } from './lines.js'
import { readOut, type ReadOut } from './read-out.js'
import { verdictOf, type ResultId, type Results, type Verdict } from './results.js'
import { placeOf, rowsOf, type Row } from './rows.js'
import type { Work } from './work.js'
import type { Language } from './words/index.js'

export interface Made {
  readonly results: Results
  readonly verdict: Verdict
  /** The verdict's refusals, each with what it is about. */
  readonly refused: readonly Placed[]
  /** The Questionnaire read out, where there is one. */
  readonly read: ReadOut | undefined
  readonly rows: readonly Row[]
  /** Whose answers these are: the corpus's referral's own, changed, or an example's broken on purpose. */
  readonly answers: 'sample' | 'changed' | 'broken'
  /** The lines of a result the last change of an answer brought. */
  readonly freshOf: (result: ResultId) => ReadonlySet<number>
  readonly isCorpus: (file: string, outcome: Outcome) => boolean
}

const jsonOf = (outcome: Outcome | undefined): string | undefined => (outcome?.kind === 'made' ? outcome.json : undefined)

/** What is made of `opened` with `answers`: no response where the form is refused, since it would be refused for the form again. */
function resultsOf(opened: Opened, answers: unknown, placement: Placement, questionnaire = questionnaireOf(opened.sample)): Results {
  const answered = questionnaire.kind === 'made' ? answeredOf(opened.sample, answers) : undefined
  return { questionnaire, response: answered?.response, document: answered?.document, letter: letterOf(opened.letter, placement) }
}

const placedOf = (verdict: Verdict, form: Sample['form']): readonly Placed[] =>
  verdict.kind === 'refused' ? verdict.refusals.map((refusal) => ({ refusal, place: placeOf(refusal.path, form) })) : []

/** The verdict on `opened` as it opens, and its refusals placed: where the page goes when it is chosen. */
export function firstVerdict(opened: Opened, placement: Placement): { readonly verdict: Verdict; readonly refused: readonly Placed[] } {
  const verdict = verdictOf(resultsOf(opened, opened.sample.answers, placement))
  return { verdict, refused: placedOf(verdict, opened.sample.form) }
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
  const results = useMemo(() => resultsOf(opened, answers, placement, questionnaire), [opened, answers, placement, questionnaire])
  const read = useMemo(() => (questionnaire.kind === 'made' ? readOut(questionnaire.json, language) : undefined), [questionnaire, language])
  const rows = useMemo(() => rowsOf(read, form, language), [read, form, language])
  // The answers are changed while they make another response than the example's own do.
  const own = useMemo(
    () => (questionnaire.kind === 'made' ? jsonOf(answeredOf(opened.sample, opened.sample.answers).response) : undefined),
    [questionnaire, opened],
  )
  const changed = questionnaire.kind === 'made' && jsonOf(results.response) !== own
  // The build found the first resources the corpus's entries of their
  // names, byte for byte, and listed them: a resource is one while it is
  // the first's bytes.
  const first = useMemo(() => byFile(firstOf(sample, letters.pdf)), [sample, letters])
  const response = useFresh(jsonOf(results.response), generation)
  const document = useFresh(jsonOf(results.document), generation)
  const verdict = verdictOf(results)
  return {
    results,
    verdict,
    refused: placedOf(verdict, form),
    read,
    rows,
    answers: changed ? 'changed' : opened.id === 'sample' ? 'sample' : 'broken',
    freshOf: (result) => (result === 'response' ? response : result === 'document' ? document : NONE),
    isCorpus: (file, outcome) => facts.corpus.includes(file) && jsonOf(outcome) !== undefined && jsonOf(outcome) === jsonOf(first.get(file)),
  }
}
