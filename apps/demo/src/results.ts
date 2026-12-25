/**
 * What the packages made of what is open, as the page shows it: up to
 * four results, each with its maker and its file, and one verdict over them,
 * which stands at the top of the page (0038).
 */
import type { Refusal } from '@formancy/health-core'
import type { Placement } from '@formancy/health-corpus/documents'
import { FILES, type Observed, type Outcome } from './exports.js'

/** The results, in the order they are made: the response answers the Questionnaire, the Observations are taken out of the response, and the document carries it. */
export const RESULTS = ['questionnaire', 'response', 'observations', 'document', 'letter'] as const
export type ResultId = (typeof RESULTS)[number]

/** What the page shows beside the list: one of the results, or the program that makes the first of them (0041). */
export type Shown = ResultId | 'program'

/** What is made of the referral: nothing says that an answer of it is an observation. */
export const OF_REFERRAL = ['questionnaire', 'response', 'document', 'letter'] as const satisfies readonly ResultId[]

/** What is made of the measurements (0047): nobody is referred with them. */
export const OF_VITALS = ['questionnaire', 'response', 'observations'] as const satisfies readonly ResultId[]

/** What can be made of a form of the visitor's own, its Observations once they say which fields are some (0048): a CH ORF document needs a referral, and a letter is one somebody wrote. */
export const OF_ONES_OWN = ['questionnaire', 'response', 'observations'] as const satisfies readonly ResultId[]

/** Each result as its package left it; undefined where it was not asked for, since what it is made of was refused. */
export type Results = Readonly<{ [Each in ResultId]: (Each extends 'observations' ? Observed : Outcome) | undefined }>

/** The package that makes each. */
export const MAKERS: Readonly<Record<ResultId, string>> = {
  questionnaire: '@formancy/health-questionnaire',
  response: '@formancy/health-questionnaire',
  observations: '@formancy/health-questionnaire',
  document: '@formancy/health-ch',
  letter: '@formancy/health-document',
}

/** A result that is one resource, and one file; the Observations are one each. */
export type Single = Exclude<ResultId, 'observations'>

/** The file a result of the referral downloads as, its name in the corpus. */
export const fileOf = (id: Single, placement: Placement): string => (id === 'letter' ? FILES.letter[placement] : FILES[id])

/**
 * The one thing to say of the results: that all are made; or, of the first
 * that is not, that its package refused it, with every refusal, or failed.
 * A result not asked for is not said on its own: the one before it is why.
 */
export type Verdict =
  | { readonly kind: 'made' }
  | { readonly kind: 'refused'; readonly result: ResultId; readonly refusals: readonly Refusal[] }
  | { readonly kind: 'failed'; readonly result: ResultId }

export function verdictOf(results: Results): Verdict {
  for (const result of RESULTS) {
    const outcome = results[result]
    if (outcome?.kind === 'refused') return { kind: 'refused', result, refusals: outcome.refusals }
    if (outcome?.kind === 'failed') return { kind: 'failed', result }
  }
  return { kind: 'made' }
}
