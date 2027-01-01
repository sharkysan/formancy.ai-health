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
 * - a group or a page named by itself, whose value is its fields'. Named
 *   with `components`, fields inside it, it is one Observation without a
 *   value of its own, as a blood pressure is (0046). SDC's other relation,
 *   an Observation whose members are Observations, nothing here writes yet;
 * - a component outside its group, or with another named group between, whose
 *   component it would be to SDC; one that takes several answers, where R4's
 *   component has one value; two of one code; and components nobody is asked
 *   for, all computed or hidden, which would be a finding of nobody examined;
 * - an observation inside a named group that has a category, without its own:
 *   SDC hands the group's down to it;
 * - a field in a repeater: its Observations would not say which row they are
 *   of;
 * - a static text, which has no answer, and a field the form does not have.
 *
 * The codes are the host's, under its own licences: none is bundled, and
 * whether LOINC or UCUM has a code is checked by nothing here.
 */
import { code, codeOf, item, known, member, needed, optional, readItems, text, uri, valueAt, type FhirCode, type Refusals } from '@formancy/health-core'
import { repeats, type ItemType } from './item-types.js'
import type { Place } from './places.js'
import { isPlain } from './plain.js'
import { EXTENSION, OBSERVATION_CATEGORY, UCUM, type Extension } from './resource.js'
import type { ResponseCoding } from './response-resource.js'

/** R4's observation categories, the codes of its own code system. */
export const CATEGORIES = ['social-history', 'vital-signs', 'imaging', 'laboratory', 'procedure', 'survey', 'exam', 'therapy', 'activity'] as const

/** What an answer is of: of an observation that has it as its value, or of one of an observation's components. */
export interface ComponentDefinition {
  /** What was observed: a coding, or several that mean the same, each by its system and code, and its display where its system asks for one, as LOINC does. */
  readonly code: readonly { readonly system: string; readonly code: string; readonly display?: string }[]
  /** What a number is counted in, which every number needs: UCUM's code -- `1` for a count -- and the unit as a person reads it. The question asks for the number in this unit and no other. */
  readonly unit?: { readonly code: string; readonly text: string }
}

export interface ObservationDefinition extends ComponentDefinition {
  /** Which kind of observation it is, its components with it: one of R4's categories. */
  readonly category?: (typeof CATEGORIES)[number]
  /** For a group that is one observation: which of the fields inside it are its components, by key, in the order its Observation has them (0046). */
  readonly components?: Readonly<Record<string, ComponentDefinition>>
}

/** A definition, checked: every value of the type it is written as, and where the host gave it. */
export interface CheckedObservation {
  readonly at: string
  /** Whether it is a component of its group's observation, and none of its own. */
  readonly component: boolean
  /** Its own components, by key; none where the observation is its field's answer. */
  readonly components: ReadonlyMap<string, CheckedObservation>
  readonly code: readonly ResponseCoding[]
  readonly category: FhirCode | undefined
  readonly unit: { readonly code: FhirCode; readonly text: string } | undefined
}

/** The item types an answer of which is a value R4's Observation has. */
const OBSERVED: ReadonlySet<ItemType> = new Set(['boolean', 'decimal', 'integer', 'date', 'dateTime', 'time', 'string', 'text', 'choice'])

/** SDC's words for a child item "extracted as a component of the parent observation", and for one "extracted as a separate Observation" with "no relationship asserted between parent and child" (its code system observation-extract-relationship, 4.0.0). */
const AS_COMPONENT = 'component'
const INDEPENDENT = 'independent'

/** Those of them that are numbers, which are counted in something. */
const NUMBERS: ReadonlySet<ItemType> = new Set(['decimal', 'integer'])

/** `given` at `at` read for `names`, plain data and no others (health-core's `known`): a class's getter would be left out without a word. */
function read(given: unknown, names: readonly string[], at: string, refusals: Refusals): given is object {
  const object = typeof given === 'object' && given !== null && !Array.isArray(given)
  if (object && !isData(given)) {
    refusals.add('not-data', at)
    return false
  }
  return known(given, names, at, refusals)
}

/** Whether every member of `given` is one its entries hold: none of a class's, none hidden, none named by a symbol. */
const isData = (given: object): boolean => isPlain(given) && Reflect.ownKeys(given).length === Object.keys(given).length

function codingAt(given: unknown, at: string, refusals: Refusals): ResponseCoding | undefined {
  if (!read(given, ['system', 'code', 'display'], at, refusals)) return undefined
  const system = needed(given, 'system', member(at, 'system'), refusals, uri)
  const checked = needed(given, 'code', member(at, 'code'), refusals, code)
  const display = optional(given, 'display', member(at, 'display'), refusals, text)
  if (system === undefined || checked === undefined) return undefined
  return { system, code: checked, ...(display === undefined ? {} : { display }) }
}

/** What `given` at `at` names, each key with its definition; or nothing, refused: an empty object or a list as absent, a Map as no data. */
function namedIn(given: unknown, at: string, refusals: Refusals): [string, unknown][] {
  const object = typeof given === 'object' && given !== null && !Array.isArray(given) ? given : {}
  const named = isData(object) ? Object.entries(object) : []
  if (named.length === 0) refusals.add(isData(object) ? 'absent' : 'not-data', at)
  return named
}

/** What a component's definition may say, and what an observation's may say beside. */
const COMPONENT = ['code', 'unit']
const OBSERVATION = [...COMPONENT, 'category', 'components']

/** The definition at `at`, checked, a component's or an observation's with its components in it. */
function definitionAt(
  given: unknown,
  at: string,
  component: boolean,
  refusals: Refusals,
  keys: ReadonlySet<string>,
  unnamed: string[],
): CheckedObservation | undefined {
  const before = refusals.count
  if (!read(given, component ? COMPONENT : OBSERVATION, at, refusals)) return undefined
  const codings: unknown = valueAt(given, 'code')
  const coded = Array.isArray(codings) && codings.length > 0
  if (!coded) refusals.add('absent', member(at, 'code'))
  const codes = coded ? readItems(codings, member(at, 'code'), (name, path) => codingAt(valueAt(codings, name), path, refusals)) : []
  const category = component ? undefined : optional(given, 'category', member(at, 'category'), refusals, codeOf(CATEGORIES))
  const unitAt = member(at, 'unit')
  const counted: unknown = valueAt(given, 'unit')
  let unit: CheckedObservation['unit']
  if (counted !== undefined && read(counted, ['code', 'text'], unitAt, refusals)) {
    const units = needed(counted, 'code', member(unitAt, 'code'), refusals, code)
    const words = needed(counted, 'text', member(unitAt, 'text'), refusals, text)
    if (units !== undefined && words !== undefined) unit = { code: units, text: words }
  }
  const parts: unknown = component ? undefined : valueAt(given, 'components')
  const named =
    parts === undefined
      ? { checked: new Map<string, CheckedObservation>(), unnamed: false }
      : definitionsAt(parts, member(at, 'components'), true, refusals, keys, unnamed)
  const components = named.checked
  holdApart(components, refusals)
  if (refusals.count > before) return undefined
  return { at, component, components, code: codes.filter((coding) => coding !== undefined), category, unit }
}

/** Components of one observation held apart by their codes: by one code, no reader could tell two of them from each other. */
function holdApart(components: ReadonlyMap<string, CheckedObservation>, refusals: Refusals): void {
  const seen = new Set<string>()
  for (const { at, code: codings } of components.values())
    for (const [index, coding] of codings.entries()) {
      const name = `${coding.system}|${coding.code}`
      if (seen.has(name)) refusals.add('unmapped', item(member(at, 'code'), index))
      seen.add(name)
    }
}

/**
 * The field keys `form` gives, walked without trusting it to be a form: a
 * key the form does not have is a name the host chose, and a path of an
 * observation is not FHIR JSON (0051).
 */
export function keysOf(form: unknown): ReadonlySet<string> {
  const keys = new Set<string>()
  const seen = new Set<unknown>()
  const stack: unknown[] = []
  if (typeof form === 'object' && form !== null) stack.push((form as { readonly model?: { readonly fields?: unknown } }).model?.fields)
  while (stack.length > 0) {
    const fields = stack.pop()
    if (!Array.isArray(fields) || seen.has(fields)) continue
    seen.add(fields)
    for (const field of fields) {
      if (typeof field !== 'object' || field === null || seen.has(field)) continue
      seen.add(field)
      const key = (field as { readonly key?: unknown }).key
      if (typeof key === 'string') keys.add(key)
      stack.push((field as { readonly fields?: unknown }).fields)
    }
  }
  return keys
}

/** What `definitionsAt` found: the definitions of keys the form has, and whether a name it does not have stood among them. */
interface Named {
  readonly checked: Map<string, CheckedObservation>
  readonly unnamed: boolean
}

/** The definitions `given` names at `at`, by key, each checked. A key `keys` does not hold is left unread: its name is not a path's. */
function definitionsAt(given: unknown, at: string, component: boolean, refusals: Refusals, keys: ReadonlySet<string>, unnamed: string[]): Named {
  const checked = new Map<string, CheckedObservation>()
  let found = false
  for (const [key, definition] of namedIn(given, at, refusals)) {
    if (!keys.has(key)) {
      found = true
      continue
    }
    const each = definitionAt(definition, member(at, key), component, refusals, keys, unnamed)
    if (each !== undefined) checked.set(key, each)
  }
  if (found) unnamed.push(at)
  return { checked, unnamed: found }
}

/**
 * The definitions `given` at `at`, by field key, the components' among
 * them, each checked as the host's words are; which fields they name is
 * `keys`, read off the form. What names none is refused, and not read as
 * none given; a key the form does not have is left for `holdToFields`,
 * which refuses it at the object that holds it, without the name, beside
 * the form's other refusals; and a field named twice would be two things,
 * in both its places.
 */
export function checkObservations(
  given: unknown,
  at: string,
  refusals: Refusals,
  keys: ReadonlySet<string>,
): { readonly observations: ReadonlyMap<string, CheckedObservation>; readonly unnamed: readonly string[] } {
  const checked = new Map<string, CheckedObservation>()
  const unnamed: string[] = []
  if (given === undefined) return { observations: checked, unnamed }
  const add = (key: string, each: CheckedObservation) => {
    const twice = checked.get(key)
    checked.set(key, each)
    if (twice === undefined) return
    refusals.add('unmapped', twice.at)
    refusals.add('unmapped', each.at)
  }
  const named = definitionsAt(given, at, false, refusals, keys, unnamed)
  for (const [key, each] of named.checked) {
    add(key, each)
    for (const [part, component] of each.components) add(part, component)
  }
  return { observations: checked, unnamed }
}

/** What a form says of its fields that a definition is held to: the item each becomes, and whether a person answers it. */
export interface Asked {
  readonly typeOf: (place: Place) => ItemType | undefined
  readonly asks: (place: Place) => boolean
}

const isGroup = (place: Place, type: ItemType): boolean => type === 'group' && place.field.type !== 'repeater'

/** What the definition `observation` says of a value, held to the field at `place`, of `type`, that has it: its unit, and that the field starts with none. */
function holdValue(place: Place, type: ItemType, { at, unit }: CheckedObservation, refusals: Refusals): void {
  if (NUMBERS.has(type) && unit === undefined) refusals.add('absent', member(at, 'unit'))
  if (!NUMBERS.has(type) && unit !== undefined) refusals.add('unmapped', member(at, 'unit'))
  if (place.field.default !== undefined) refusals.add('unmapped', member(place.path, 'default'))
}

/**
 * Each definition held to the field it names, with every reason it cannot be
 * what it says: the form has none of that key, or no Observation, or no
 * component of its group's, can be made of it.
 */
export function holdToFields(
  observations: ReadonlyMap<string, CheckedObservation>,
  places: readonly Place[],
  { typeOf, asks }: Asked,
  refusals: Refusals,
  unnamed: readonly string[] = [],
): void {
  const byKey = new Map(places.map((place) => [place.field.key, place]))
  /** The named groups `place` is inside, the nearest first. */
  const around = ({ within }: Place) => [...within].reverse().filter(({ field }) => observations.has(field.key))
  const hold = (key: string, observation: CheckedObservation, group?: Place): void => {
    const { at, components, category } = observation
    const place = byKey.get(key)
    if (place === undefined) return refusals.add('unmapped', at)
    const type = typeOf(place)
    // A type the form's own mapping refuses is refused there, and says why.
    if (type === undefined) return
    const parted = components.size > 0 || unnamed.includes(member(at, 'components'))
    const grouped = isGroup(place, type)
    const placed = group === undefined || (around(place)[0] === group && !repeats(place.field))
    if (!placed || !(OBSERVED.has(type) || (grouped && parted)) || place.within.some(({ field }) => field.type === 'repeater'))
      return refusals.add('unmapped', at)
    if (components.size > 0 && !grouped) refusals.add('unmapped', member(at, 'components'))
    holdValue(place, type, observation, refusals)
    const handedDown = around(place).some(({ field }) => observations.get(field.key)?.category !== undefined)
    if (group === undefined && category === undefined && handedDown) refusals.add('absent', member(at, 'category'))
    if (!grouped) return
    for (const [part, component] of components) hold(part, component, place)
    const parts = [...components.keys()].map((part) => byKey.get(part))
    if (components.size > 0 && parts.every((part) => part !== undefined && !asks(part))) refusals.add('unmapped', member(at, 'components'))
  }
  for (const [key, observation] of observations) if (!observation.component) hold(key, observation)
}

/** A key the form does not have, refused at the object that holds it, without the name (0051). */
export function holdUnnamed(unnamed: readonly string[], refusals: Refusals): void {
  for (const at of unnamed) refusals.add('unmapped', at)
}

/**
 * What an observation's item says beside what its field does: how SDC's
 * extraction reads it off the Questionnaire. `inside` is whether it stands
 * in a group that is an observation itself, where its own true would leave
 * open whether it is a part of that one.
 */
export function observedExtensions({ category, unit, component }: CheckedObservation, inside: boolean): Extension[] {
  const relation = component ? AS_COMPONENT : inside ? INDEPENDENT : undefined
  return [
    ...(unit === undefined
      ? []
      : [{ url: EXTENSION.unit, valueCoding: { system: uri(UCUM, 'Questionnaire.item.extension'), code: unit.code, display: unit.text } }]),
    relation === undefined
      ? { url: EXTENSION.observationExtract, valueBoolean: true }
      : { url: EXTENSION.observationExtract, valueCode: code(relation, 'Questionnaire.item.extension') },
    ...(category === undefined ? [] : [{ url: EXTENSION.observationCategory, valueCodeableConcept: categoryOf(category) }]),
  ]
}

/** R4's category `category` as a concept, on an item and on an Observation alike. */
export function categoryOf(category: FhirCode): { readonly coding: readonly ResponseCoding[] } {
  return { coding: [{ system: uri(OBSERVATION_CATEGORY, 'Observation.category'), code: category }] }
}
