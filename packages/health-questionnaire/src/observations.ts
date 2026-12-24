/**
 * Which fields of a form are observations, as the host says (0043): the
 * code of what was observed, its category and, for a number, its unit.
 *
 * formancy's form holds none of it, and nothing here guesses: a label is
 * text, and a weight in pounds reads like one in kilograms. So the host
 * names each field by its key, in the context it exports the form with, and
 * the Questionnaire carries what it said the way SDC 4.0.0's
 * observation-based extraction reads it
 * (https://hl7.org/fhir/uv/sdc/STU4/en/extraction.html, read on 24 December
 * 2026): `item.code`, the mark that the item is to be extracted, the
 * category, and R4's `questionnaire-unit`. The same words are what
 * extract.ts takes an answer out by, so the two cannot disagree.
 *
 * What an observation cannot be made of is refused, at the definition:
 *
 * - a number without its unit, whole or not: a height of 178 is no
 *   measurement, though R4's Observation has a value for it. A count says
 *   so, by UCUM's 1 or a unit in braces;
 * - a unit on what is no number;
 * - a field with a default: a submission does not say whether anybody
 *   answered it, and what nobody said is no observation;
 * - a group or a page, whose value is its fields': SDC relates those as
 *   members or components, which nothing here writes yet;
 * - a field in a repeater: its Observations would not say which row they are
 *   of;
 * - a static text, which has no answer, and a field the form does not have.
 *
 * The codes are the host's, under its own licences: none is bundled, and
 * whether LOINC or UCUM has a code is checked by nothing here.
 */
import { code, codeOf, known, member, needed, optional, readItems, text, uri, valueAt, type FhirCode, type Refusals } from '@formancy/health-core'
import type { ItemType } from './item-types.js'
import type { Place } from './places.js'
import { EXTENSION, OBSERVATION_CATEGORY, UCUM, type Extension } from './resource.js'
import type { ResponseCoding } from './response-resource.js'

/** R4's observation categories, the codes of its own code system. */
export const CATEGORIES = ['social-history', 'vital-signs', 'imaging', 'laboratory', 'procedure', 'survey', 'exam', 'therapy', 'activity'] as const

export interface ObservationDefinition {
  /** What was observed: a coding, or several that mean the same, each by its system and code, and its display where its system asks for one, as LOINC does. */
  readonly code: readonly { readonly system: string; readonly code: string; readonly display?: string }[]
  /** Which kind of observation it is: one of R4's categories. */
  readonly category?: (typeof CATEGORIES)[number]
  /** What a number is counted in, which every number needs: UCUM's code -- `1` for a count -- and the unit as a person reads it. The question asks for the number in this unit and no other. */
  readonly unit?: { readonly code: string; readonly text: string }
}

/** A definition, checked: every value of the type it is written as, and where the host gave it. */
export interface CheckedObservation {
  readonly at: string
  readonly code: readonly ResponseCoding[]
  readonly category: FhirCode | undefined
  readonly unit: { readonly code: FhirCode; readonly text: string } | undefined
}

/** The item types an answer of which is a value R4's Observation has. */
const OBSERVED: ReadonlySet<ItemType> = new Set(['boolean', 'decimal', 'integer', 'date', 'dateTime', 'time', 'string', 'text', 'choice'])

/** Those of them that are numbers, which are counted in something. */
const NUMBERS: ReadonlySet<ItemType> = new Set(['decimal', 'integer'])

function codingAt(given: unknown, at: string, refusals: Refusals): ResponseCoding | undefined {
  if (!known(given, ['system', 'code', 'display'], at, refusals)) return undefined
  const system = needed(given, 'system', member(at, 'system'), refusals, uri)
  const checked = needed(given, 'code', member(at, 'code'), refusals, code)
  const display = optional(given, 'display', member(at, 'display'), refusals, text)
  if (system === undefined || checked === undefined) return undefined
  return { system, code: checked, ...(display === undefined ? {} : { display }) }
}

function definitionAt(given: unknown, at: string, refusals: Refusals): CheckedObservation | undefined {
  const before = refusals.count
  if (!known(given, ['code', 'category', 'unit'], at, refusals)) return undefined
  const codings: unknown = valueAt(given, 'code')
  const coded = Array.isArray(codings) && codings.length > 0
  if (!coded) refusals.add('absent', member(at, 'code'))
  const read = coded ? readItems(codings, member(at, 'code'), (name, path) => codingAt(valueAt(codings, name), path, refusals)) : []
  const category = optional(given, 'category', member(at, 'category'), refusals, codeOf(CATEGORIES))
  const unitAt = member(at, 'unit')
  const counted: unknown = valueAt(given, 'unit')
  let unit: CheckedObservation['unit']
  if (counted !== undefined && known(counted, ['code', 'text'], unitAt, refusals)) {
    const units = needed(counted, 'code', member(unitAt, 'code'), refusals, code)
    const words = needed(counted, 'text', member(unitAt, 'text'), refusals, text)
    if (units !== undefined && words !== undefined) unit = { code: units, text: words }
  }
  if (refusals.count > before) return undefined
  return { at, code: read.filter((coding) => coding !== undefined), category, unit }
}

/**
 * The definitions `given` at `at`, by field key, each checked as the host's
 * words are; which fields they name is the form's to say (`holdToFields`).
 * What names none -- an empty object, a list, a Map -- is refused as absent,
 * as an empty list of profiles is, and not read as none given.
 */
export function checkObservations(given: unknown, at: string, refusals: Refusals): ReadonlyMap<string, CheckedObservation> {
  const checked = new Map<string, CheckedObservation>()
  if (given === undefined) return checked
  const named = typeof given === 'object' && given !== null && !Array.isArray(given) ? Object.entries(given) : []
  if (named.length === 0) refusals.add('absent', at)
  for (const [key, definition] of named) {
    const each = definitionAt(definition, member(at, key), refusals)
    if (each !== undefined) checked.set(key, each)
  }
  return checked
}

/** Each definition held to the field it names: refused where the form has none of that key, or an Observation cannot be made of it. */
export function holdToFields(
  observations: ReadonlyMap<string, CheckedObservation>,
  places: readonly Place[],
  typeOf: (place: Place) => ItemType | undefined,
  refusals: Refusals,
): void {
  const byKey = new Map(places.map((place) => [place.field.key, place]))
  for (const [key, { at, unit }] of observations) {
    const place = byKey.get(key)
    const type = place === undefined ? undefined : typeOf(place)
    if (place === undefined) refusals.add('unmapped', at)
    // A type the form's own mapping refuses is refused there, and says why.
    else if (type === undefined) continue
    else if (!OBSERVED.has(type) || place.within.some(({ field }) => field.type === 'repeater')) refusals.add('unmapped', at)
    else if (NUMBERS.has(type) && unit === undefined) refusals.add('absent', member(at, 'unit'))
    else if (!NUMBERS.has(type) && unit !== undefined) refusals.add('unmapped', member(at, 'unit'))
    if (place?.field.default !== undefined) refusals.add('unmapped', member(place.path, 'default'))
  }
}

/** What an observation's item says beside what its field does: how SDC's extraction reads it off the Questionnaire. */
export function observedExtensions({ category, unit }: CheckedObservation): Extension[] {
  return [
    ...(unit === undefined
      ? []
      : [{ url: EXTENSION.unit, valueCoding: { system: uri(UCUM, 'Questionnaire.item.extension'), code: unit.code, display: unit.text } }]),
    { url: EXTENSION.observationExtract, valueBoolean: true },
    ...(category === undefined ? [] : [{ url: EXTENSION.observationCategory, valueCodeableConcept: categoryOf(category) }]),
  ]
}

/** R4's category `category` as a concept, on an item and on an Observation alike. */
export function categoryOf(category: FhirCode): { readonly coding: readonly ResponseCoding[] } {
  return { coding: [{ system: uri(OBSERVATION_CATEGORY, 'Observation.category'), code: category }] }
}
