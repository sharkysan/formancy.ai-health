/**
 * What the packages make of the demo's referral, in the page: the one
 * place the page calls them, pure, and run the same way by the build, which
 * holds what it makes of the sample to the validator gate's corpus, byte
 * for byte (src/build/plugin.ts).
 *
 * Every resource is written by health-core's `writeJson` and nothing else:
 * a FhirNumber keeps its digits behind a getter, which `JSON.stringify`
 * would not write. A package refuses with `{ ok: false, refusals }` and
 * never throws; a throw is a package's bug, and the page says nothing was
 * made rather than show half of anything.
 */
import { writeJson, type FhirJson, type Refusal } from '@formancy/health-core'
import { PROFILES, toChOrfDocument, type ChOrfContext } from '@formancy/health-ch'
import { referralDocument, referralDocumentReference, type Placement } from '@formancy/health-corpus/documents'
import {
  toObservations,
  toQuestionnaire,
  toQuestionnaireResponse,
  type QuestionnaireContext,
  type QuestionnaireResponse,
  type ResponseContext,
} from '@formancy/health-questionnaire'
import type { FormSchema } from '@formancy/spec'

/** A form filled in: its answers, and what the synthetic host says of both. */
export interface Filled {
  readonly form: FormSchema
  readonly questionnaireContext: QuestionnaireContext
  readonly responseContext: ResponseContext
  /** As formancy's engine holds them. */
  readonly answers: Readonly<Record<string, unknown>>
  /** The response's name, by which what is made of it refers to it. */
  readonly names: { readonly response: string }
}

/**
 * What the demo starts with, as the build hands it to the page: its
 * referral, as scripts/validator/demo-referral.mjs holds it, whose response
 * context is without the profile it claims, health-ch's constant, added
 * here; and its measurements, demo-vitals.mjs's (0047).
 */
export interface Sample extends Filled {
  /** Without the response, which the answers make. */
  readonly chOrfContext: Omit<ChOrfContext, 'response'>
  readonly vitals: Filled
}

/** What a package made of an input. */
export type Outcome =
  | { readonly kind: 'made'; readonly json: string }
  | { readonly kind: 'refused'; readonly refusals: readonly Refusal[] }
  /** It threw, which no package does but by a bug. */
  | { readonly kind: 'failed' }

/** The file each resource is downloaded as, which is its name in the validator gate's corpus. */
export const FILES = {
  questionnaire: 'questionnaire-demo-referral.json',
  response: 'questionnaireresponse-demo-referral.json',
  document: 'bundle-ch-orf-demo-referral.json',
  letter: { data: 'bundle-document-pdfa-2b-as-data.json', binary: 'bundle-document-pdfa-2b-in-binary.json' },
  vitals: {
    questionnaire: 'questionnaire-demo-vitals.json',
    response: 'questionnaireresponse-demo-vitals.json',
    observation: (linkId: string) => `observation-demo-${linkId}.json`,
  },
} as const

/** The letter's PDF, as it is downloaded. */
export const PDF_FILE = 'referral-letter.pdf'

/** What a package returns: what it made, or its refusals. */
type Export<Made> = ({ readonly ok: true } & Made) | { readonly ok: false; readonly refusals: readonly Refusal[] }

/**
 * `make()`'s result as an outcome -- its resource, as `resource` picks it,
 * written as FHIR JSON, or its refusals -- and the resource itself, for a
 * document that carries it; failed when anything throws.
 */
export function attempt<Made, Resource extends object>(
  make: () => Export<Made>,
  resource: (made: Made) => Resource,
): { readonly outcome: Outcome; readonly resource?: Resource } {
  try {
    const result = make()
    if (!result.ok) return { outcome: { kind: 'refused', refusals: result.refusals } }
    const made = resource(result)
    // The packages' resource types are FHIR JSON by construction; writeJson
    // checks every value of them, and refuses -- here, fails -- what is not.
    return { outcome: { kind: 'made', json: writeJson(made as FhirJson) }, resource: made }
  } catch {
    return { outcome: { kind: 'failed' } }
  }
}

/** The Questionnaire health-questionnaire makes of the form. It does not depend on the answers. */
export function questionnaireOf(sample: Pick<Filled, 'form' | 'questionnaireContext'>): Outcome {
  return attempt(
    () => toQuestionnaire(sample.form, sample.questionnaireContext),
    ({ questionnaire }) => questionnaire,
  ).outcome
}

/** The QuestionnaireResponse health-questionnaire makes of `answers`, claiming CH ORF's response profile, as the CH ORF document carries it, unless `context` says otherwise. */
export function responseOf(
  sample: Filled,
  answers: unknown,
  context: ResponseContext = { ...sample.responseContext, profiles: [PROFILES.questionnaireResponse] },
): { readonly outcome: Outcome; readonly resource?: QuestionnaireResponse } {
  return attempt(
    () => toQuestionnaireResponse(sample.form, answers, context),
    ({ questionnaireResponse }) => questionnaireResponse,
  )
}

/** The CH ORF document health-ch makes of the referral `context` says, carrying `response` under the response's name. */
export function documentOf(sample: Sample, response: QuestionnaireResponse, context: Sample['chOrfContext'] = sample.chOrfContext): Outcome {
  return attempt(
    () => toChOrfDocument({ ...context, response: { fullUrl: sample.names.response, questionnaireResponse: response } }),
    ({ bundle }) => bundle,
  ).outcome
}

/** The Observations made of the answers, the bytes of each by the linkId of the item it is of. */
export type Observed = { readonly kind: 'made'; readonly of: ReadonlyMap<string, readonly string[]> } | Exclude<Outcome, { kind: 'made' }>

/** The Observations health-questionnaire takes out of `answers`, of the fields the host says are some, each derived from the response by its name. */
export function observationsOf(sample: Filled, answers: unknown): Observed {
  try {
    const result = toObservations(sample.form, answers, sample.responseContext, { reference: sample.names.response })
    if (!result.ok) return { kind: 'refused', refusals: result.refusals }
    const of = new Map<string, readonly string[]>()
    for (const { linkId, observation } of result.observations) of.set(linkId, [...(of.get(linkId) ?? []), writeJson(observation)])
    return { kind: 'made', of }
  } catch {
    return { kind: 'failed' }
  }
}

/** What the answers to the measurements make: the response, which claims no country's profile, and its Observations, of which there are none when it is not made. */
export function answeredVitalsOf(sample: Filled, answers: unknown): { readonly response: Outcome; readonly observations: Observed | undefined } {
  const response = responseOf(sample, answers, sample.responseContext).outcome
  return { response, observations: response.kind === 'made' ? observationsOf(sample, answers) : undefined }
}

/** What the answers make: the response, and the CH ORF document that carries it, which is not made when the response is not. */
export interface Answered {
  readonly response: Outcome
  readonly document: Outcome | undefined
}

export function answeredOf(sample: Sample, answers: unknown): Answered {
  const response = responseOf(sample, answers)
  return { response: response.outcome, document: response.resource === undefined ? undefined : documentOf(sample, response.resource) }
}

/**
 * What the answers to a visitor's own form make (0039): the response, which
 * claims no country's profile. Refused for nothing but required
 * answers that are missing, it is made in progress instead, and `missing`
 * says how many, and `lacking` where each belongs: a form just opened has no
 * answers, and is not broken. And of
 * a response completed, the Observations of the fields its visitor said are
 * some (0048); undefined where they said so of none.
 */
export function answeredOwnOf(
  sample: Sample,
  answers: unknown,
): { readonly response: Outcome; readonly observations?: Observed | undefined; readonly missing: number; readonly lacking?: readonly string[] } {
  const response = responseOf(sample, answers, sample.responseContext).outcome
  if (response.kind === 'made' && sample.questionnaireContext.observations !== undefined)
    return { response, observations: observationsOf(sample, answers), missing: 0 }
  if (response.kind !== 'refused' || response.refusals.some(({ rule }) => rule !== 'required')) return { response, missing: 0 }
  return {
    response: responseOf(sample, answers, { ...sample.responseContext, status: 'in-progress' }).outcome,
    missing: response.refusals.length,
    lacking: response.refusals.map(({ path }) => path),
  }
}

/**
 * The letter's document Bundle, as health-corpus's documents make it with
 * health-document, its PDF where `placement` puts it, declared PDF/A-2b and
 * made by the producer a gate here proved (0019). `pdf` is the PDF/A-2b
 * render, or a PDF that is none, whose DocumentReference health-document
 * refuses; health-corpus, which knows only the letters it renders, throws on
 * a refusal, so the DocumentReference is asked for first.
 */
export function letterOf(pdf: Uint8Array, placement: Placement): Outcome {
  const attached = attempt(
    () => referralDocumentReference(pdf, placement, 'PDF/A-2b'),
    ({ documentReference }) => documentReference,
  ).outcome
  if (attached.kind !== 'made') return attached
  return attempt(
    () => referralDocument({ pdf, placement, profile: 'PDF/A-2b' }),
    ({ bundle }) => bundle,
  ).outcome
}

/** What the page shows before anything is changed: of the referral the Questionnaire, what its answers make, and the letter's two documents; and what is made of the measurements. */
export interface First {
  readonly questionnaire: Outcome
  readonly answered: Answered
  readonly letter: Readonly<Record<Placement, Outcome>>
  readonly vitals: { readonly questionnaire: Outcome } & ReturnType<typeof answeredVitalsOf>
}

export function firstOf(sample: Sample, pdf: Uint8Array): First {
  return {
    questionnaire: questionnaireOf(sample),
    answered: answeredOf(sample, sample.answers),
    letter: { data: letterOf(pdf, 'data'), binary: letterOf(pdf, 'binary') },
    vitals: { questionnaire: questionnaireOf(sample.vitals), ...answeredVitalsOf(sample.vitals, sample.vitals.answers) },
  }
}

/**
 * `first` by the file each resource is downloaded as: what the build holds
 * to the corpus's entries of the same names. A document not made is not
 * there.
 */
export function byFile(first: First): ReadonlyMap<string, Outcome> {
  const { questionnaire, response, observations } = first.vitals
  const observed = observations?.kind === 'made' ? [...observations.of] : []
  const made: readonly (readonly [string, Outcome | undefined])[] = [
    [FILES.questionnaire, first.questionnaire],
    [FILES.response, first.answered.response],
    [FILES.document, first.answered.document],
    [FILES.letter.data, first.letter.data],
    [FILES.letter.binary, first.letter.binary],
    [FILES.vitals.questionnaire, questionnaire],
    [FILES.vitals.response, response],
    ...observed.flatMap(([linkId, texts]) => texts.map((json) => [FILES.vitals.observation(linkId), { kind: 'made', json }] as const)),
  ]
  return new Map(made.flatMap(([file, outcome]) => (outcome === undefined ? [] : [[file, outcome] as const])))
}
