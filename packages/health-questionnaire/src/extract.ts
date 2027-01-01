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
 * and a question with none has none. A group the host names with its
 * components is one Observation with a component for each (0046). What the guide asks and this does not
 * do, 0043 names: a Bundle around them, and an answer the host filled in
 * from an Observation it had, which nothing here can tell from another; and
 * what this says that the guide does not, why a component has no value,
 * 0046.
 *
 * Only of a completed response. One in progress may hold half a number, and
 * an amended one may ask for an Observation made before to be put right,
 * which only a host that keeps them can say: nothing here updates one, and
 * nothing gives one an identity.
 */
import { code, instant, known, member, reference, Refusals, uri, valueAt, type FhirInstant, type Refusal } from '@formancy/health-core'
import type { FormSchema } from '@formancy/spec'
import { categoryOf, type CheckedObservation } from './observations.js'
import type { Concept, Observation, ObservationComponent, ObservationValue } from './observation-resource.js'
import { CONTEXT } from './refusals.js'
import { UCUM } from './resource.js'
import type { ResponseContext, ResponseElements } from './response-context.js'
import type { QuestionnaireResponse, QuestionnaireResponseAnswer, QuestionnaireResponseItem, Reference } from './response-resource.js'
import { answeredOf } from './response.js'

/** An Observation, and the linkId of the item whose answer it is, or whose components: the field's key. */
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

/** `answer`'s value as an Observation has it: a number a quantity in its unit, a choice a concept, a day a dateTime of that day. */
function valueOf(answer: QuestionnaireResponseAnswer, unit: CheckedObservation['unit']): ObservationValue {
  const { valueDecimal, valueInteger, valueCoding, valueDate, ...same } = answer
  const number = valueDecimal ?? valueInteger
  if (number !== undefined) {
    if (unit === undefined) throw new Error('a number without a unit got past its definition')
    return { valueQuantity: { value: number, unit: unit.text, system: uri(UCUM, 'Observation.valueQuantity.system'), code: unit.code } }
  }
  if (valueCoding !== undefined) return { valueCodeableConcept: { coding: [valueCoding] } }
  if (valueDate !== undefined) return { valueDateTime: valueDate }
  return same
}

/** A day in `authored`, by itself or with a time: a year or a month says of no measurement when it was made, and R4's vital signs refuse it (vs-1). */
const DAY = /^\d{4}-\d{2}-\d{2}/

/** The moment `authored` names, where it names one: a day alone is no instant, and none is made of it. */
function issuedAt(authored: string): FhirInstant | undefined {
  return authored.includes('T') ? instant(authored, 'Observation.issued') : undefined
}

/** Every answered item of a response, a group's inside it, in the response's order. */
const answeredItems = (items: readonly QuestionnaireResponseItem[] = []): QuestionnaireResponseItem[] =>
  items.flatMap((item) => (item.answer === undefined ? answeredItems(item.item) : [item]))

/** What an Observation needs of the response it is taken out of, beside its answers: that it is finished, says on which day, and is of and by whom R4 allows. */
function holdToObserved({ status, authored, subject, author }: ResponseElements, refusals: Refusals): void {
  if (status !== 'completed') refusals.add('unmapped', member(CONTEXT, 'status'))
  if (!DAY.test(authored)) refusals.add('unmapped', member(CONTEXT, 'authored'))
  if (subject === undefined) refusals.add('absent', member(CONTEXT, 'subject'))
  heldTo(subject, SUBJECTS, 'subject', refusals)
  heldTo(author, PERFORMERS, 'author', refusals)
}

/** Why a component has no value, by HL7's code for it. */
const absent = (reason: 'unknown' | 'not-asked'): Concept => ({
  coding: [{ system: uri('http://terminology.hl7.org/CodeSystem/data-absent-reason', 'Observation.component'), code: code(reason, 'Observation.component') }],
})

/**
 * The components of the observation `item`, a group's, is, in the order the
 * host names them; or none where a person answered none of them, whatever
 * the form computes of that: `false` of an untouched form is no finding. One
 * without a value says so: R4's profiles ask for each of a panel's, and one
 * left out would read as one the form does not have. It was not answered,
 * `unknown`, or not asked, which a rule or the form itself decided.
 */
function componentsOf(item: QuestionnaireResponseItem, { components }: CheckedObservation, asked: ReadonlySet<string>): ObservationComponent[] {
  const answers = new Map(answeredItems(item.item).map(({ linkId, answer }) => [linkId, answer?.[0]]))
  if (![...components.keys()].some((key) => asked.has(key) && answers.has(key))) return []
  return [...components].map(([key, component]) => {
    const answer = answers.get(key)
    const said = answer === undefined ? { dataAbsentReason: absent(asked.has(key) ? 'unknown' : 'not-asked') } : valueOf(answer, component.unit)
    return { code: { coding: component.code }, ...said }
  })
}

/** What an Observation says was observed: a value, or its components. */
type Said = { readonly value?: ObservationValue; readonly component?: readonly ObservationComponent[] }

/** What each Observation of an item says: one for each answer it has, or one of all its components. */
function saidBy(item: QuestionnaireResponseItem, definition: CheckedObservation, asked: ReadonlySet<string>): Said[] {
  if (definition.components.size === 0) return (item.answer ?? []).map((each) => ({ value: valueOf(each, definition.unit) }))
  const component = componentsOf(item, definition, asked)
  return component.length === 0 ? [] : [{ component }]
}

/** The Observations of `response`'s answers to the items `definitions` names, `derivedFrom` it. */
function observationsOf(
  response: QuestionnaireResponse,
  subject: Reference,
  definitions: ReadonlyMap<string, CheckedObservation>,
  asked: ReadonlySet<string>,
  derivedFrom: Reference,
): ExtractedObservation[] {
  const { authored, author } = response
  const status = code('final', 'Observation.status')
  const issued = issuedAt(authored)
  const made = (definition: CheckedObservation, { value, component }: Said): Observation => ({
    resourceType: 'Observation',
    status,
    ...(definition.category === undefined ? {} : { category: [categoryOf(definition.category)] }),
    code: { coding: definition.code },
    subject,
    effectiveDateTime: authored,
    ...(issued === undefined ? {} : { issued }),
    ...(author === undefined ? {} : { performer: [author] }),
    ...value,
    derivedFrom: [derivedFrom],
    ...(component === undefined ? {} : { component }),
  })
  const observedIn = (items: readonly QuestionnaireResponseItem[] = []): ExtractedObservation[] =>
    items.flatMap((item) => {
      const { linkId } = item
      const definition = definitions.get(linkId)
      const own =
        definition === undefined || definition.component ? [] : saidBy(item, definition, asked).map((said) => ({ linkId, observation: made(definition, said) }))
      return [...own, ...observedIn(item.item)]
    })
  return observedIn(response.item)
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
 * reason there are none to be made, those of the response and those of the
 * observations at once, each naming where, and never a value. A context that
 * names no observation is refused: an empty list would read as "nothing
 * found", where nobody said what to look for.
 */
export function toObservations(form: FormSchema, answers: unknown, context: ResponseContext, derivedFrom: { readonly reference: string }): ObservationsExport {
  const refusals = new Refusals()
  const from = derivedFromOf(derivedFrom, refusals)
  const { response, elements, observations, asked } = answeredOf(form, answers, context, refusals)
  const named = context.questionnaire?.observations
  if (observations?.size === 0 && (named === undefined || Object.keys(named).length === 0))
    refusals.add('absent', member(member(CONTEXT, 'questionnaire'), 'observations'))
  if (elements !== undefined) holdToObserved(elements, refusals)
  if (refusals.count > 0 || response?.subject === undefined || observations === undefined || from === undefined) return { ok: false, refusals: refusals.list }
  return { ok: true, observations: observationsOf(response, response.subject, observations, asked, from) }
}
