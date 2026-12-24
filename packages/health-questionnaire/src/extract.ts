/**
 * The answers of a formancy submission that are observations, as FHIR R4
 * Observations, or refused whole (0043): SDC 4.0.0's observation-based
 * extraction, of the fields the host says are observations
 * (observations.ts), written here and without FHIRPath.
 *
 * They are taken out of the QuestionnaireResponse `toQuestionnaireResponse`
 * makes of the same form, answers and context, so what refuses the response
 * refuses them, an answer its rules disable is none, and no value is read
 * twice. Each element is filled as the guide says
 * (https://hl7.org/fhir/uv/sdc/STU4/en/extraction.html, read on 24 December
 * 2026): `status` final, the code and the category the definition's, the
 * subject and the performer the response's subject and author, the time it
 * was authored both when it was so and when it was issued, and the response
 * itself what it is derived from. Several answers are an Observation each,
 * and a question with none has none.
 *
 * Only of a completed response. One in progress may hold half a number, and
 * an amended one may ask for an Observation made before to be put right,
 * which only a host that keeps them can say: nothing here updates one, and
 * nothing gives one an identity.
 */
import { code, instant, known, member, reference, Refusals, uri, valueAt, type FhirInstant, type Refusal } from '@formancy/health-core'
import type { FormSchema } from '@formancy/spec'
import { categoryOf, type CheckedObservation } from './observations.js'
import type { Observation, ObservationValue } from './observation-resource.js'
import { CONTEXT } from './refusals.js'
import { UCUM } from './resource.js'
import type { ResponseContext } from './response-context.js'
import type { QuestionnaireResponse, QuestionnaireResponseAnswer, QuestionnaireResponseItem, Reference } from './response-resource.js'
import { answeredOf } from './response.js'

/** An Observation, and the linkId of the item whose answer it is: the field's key. */
export interface ExtractedObservation {
  readonly linkId: string
  readonly observation: Observation
}

export type ObservationsExport =
  { readonly ok: true; readonly observations: readonly ExtractedObservation[] } | { readonly ok: false; readonly refusals: readonly Refusal[] }

/** The resource types R4 allows as `Observation.subject`, and as its `performer` of those that may author a response. */
const SUBJECTS = ['Patient', 'Group', 'Device', 'Location']
const PERFORMERS = ['Practitioner', 'PractitionerRole', 'Organization', 'Patient', 'RelatedPerson']

/** What the host hands over beside the context: the response's own name, where its path starts. */
const DERIVED_FROM = 'derivedFrom'

/** `answer`'s value as an Observation has it: a number with a unit a quantity in it, a choice a concept, a day a dateTime of that day. */
function valueOf(answer: QuestionnaireResponseAnswer, unit: CheckedObservation['unit']): ObservationValue {
  const { valueDecimal, valueInteger, valueCoding, valueDate, ...same } = answer
  const number = valueDecimal ?? valueInteger
  if (number !== undefined && unit !== undefined)
    return { valueQuantity: { value: number, unit: unit.text, system: uri(UCUM, 'Observation.valueQuantity.system'), code: unit.code } }
  if (valueInteger !== undefined) return { valueInteger }
  if (valueCoding !== undefined) return { valueCodeableConcept: { coding: [valueCoding] } }
  if (valueDate !== undefined) return { valueDateTime: valueDate }
  return same
}

/** The moment `authored` names, where it names one: a day alone is no instant, and none is made of it. */
function issuedAt(authored: string): FhirInstant | undefined {
  return authored.includes('T') ? instant(authored, 'Observation.issued') : undefined
}

/** Every answered item of a response, a group's inside it, in the response's order. */
const answeredItems = (items: readonly QuestionnaireResponseItem[] = []): QuestionnaireResponseItem[] =>
  items.flatMap((item) => (item.answer === undefined ? answeredItems(item.item) : [item]))

/** The Observations of `response`'s answers to the items `definitions` names, `derivedFrom` it. */
function observationsOf(
  response: QuestionnaireResponse,
  subject: Reference,
  definitions: ReadonlyMap<string, CheckedObservation>,
  derivedFrom: Reference,
): ExtractedObservation[] {
  const { authored, author } = response
  const status = code('final', 'Observation.status')
  const issued = issuedAt(authored)
  return answeredItems(response.item).flatMap(({ linkId, answer = [] }) => {
    const definition = definitions.get(linkId)
    if (definition === undefined) return []
    return answer.map((each) => ({
      linkId,
      observation: {
        resourceType: 'Observation' as const,
        status,
        ...(definition.category === undefined ? {} : { category: [categoryOf(definition.category)] }),
        code: { coding: definition.code },
        subject,
        effectiveDateTime: authored,
        ...(issued === undefined ? {} : { issued }),
        ...(author === undefined ? {} : { performer: [author] }),
        ...valueOf(each, definition.unit),
        derivedFrom: [derivedFrom],
      },
    }))
  })
}

/** The response's name as the host gives it: `QuestionnaireResponse/<id>`, or a `urn:uuid:` in the Bundle that carries both. */
function derivedFromOf(given: unknown, refusals: Refusals): Reference | undefined {
  if (!known(given, ['reference'], DERIVED_FROM, refusals)) return undefined
  const checked = refusals.take(() => reference(valueAt(given, 'reference') as string, member(DERIVED_FROM, 'reference'), ['QuestionnaireResponse']))
  return checked === undefined ? undefined : { reference: checked }
}

/** `named` held to the types R4 allows where an Observation has it. */
function heldTo(named: Reference | undefined, types: readonly string[], name: string, refusals: Refusals): void {
  if (named !== undefined) refusals.take(() => reference(named.reference, member(member(CONTEXT, name), 'reference'), types))
}

/**
 * The Observations of `answers`, a formancy submission of `form`, in the
 * order its response has them, each of a field `context` says is one, and
 * `derivedFrom` that response, by the name the host gives it; or every
 * reason there are none to be made, each naming where, and never a value.
 */
export function toObservations(form: FormSchema, answers: unknown, context: ResponseContext, derivedFrom: { readonly reference: string }): ObservationsExport {
  const refusals = new Refusals()
  const from = derivedFromOf(derivedFrom, refusals)
  const answered = answeredOf(form, answers, context, refusals)
  if (answered === undefined) return { ok: false, refusals: refusals.list }
  const { response, observations } = answered
  if (observations.size === 0) refusals.add('absent', member(member(CONTEXT, 'questionnaire'), 'observations'))
  if (response.status !== 'completed') refusals.add('unmapped', member(CONTEXT, 'status'))
  if (response.subject === undefined) refusals.add('absent', member(CONTEXT, 'subject'))
  heldTo(response.subject, SUBJECTS, 'subject', refusals)
  heldTo(response.author, PERFORMERS, 'author', refusals)
  if (refusals.count > 0 || response.subject === undefined || from === undefined) return { ok: false, refusals: refusals.list }
  return { ok: true, observations: observationsOf(response, response.subject, observations, from) }
}
