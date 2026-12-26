/**
 * What a visitor says of the fields of their own form that are observations
 * (0048): the code of each, its unit and its category, which in a vendor's
 * application the call hands over (health-questionnaire's `observations`),
 * and no form holds. Which fields the page asks it of, the definition made of
 * what was typed, and what of it stands for another version of the form.
 * Whether a definition is right is the package's to say, and asked of it.
 */
import type { Refusal } from '@formancy/health-core'
import type { ComponentDefinition, ObservationDefinition, QuestionnaireContext } from '@formancy/health-questionnaire'
import { LIST_VALUED_FIELD_TYPES, type FormSchema } from '@formancy/spec'
import { questionnaireOf } from './exports.js'
import { observedIn } from './observed.js'
import { fieldsOf, memberOf, placeOf, steps, type Found } from './rows.js'

/** LOINC's uri, the code system the dialog starts with. */
export const LOINC = 'http://loinc.org'

type Observations = NonNullable<QuestionnaireContext['observations']>

/** Why no Observation can be made of a field: it has no answer one could hold, it is asked once for each row, or it starts with an answer nobody gave. */
export type Unfit = 'answerless' | 'repeated' | 'default'

/** A field that is answered, and whether by a number, which is counted in something. */
export interface Part {
  readonly key: string
  readonly number: boolean
}

export interface Nameable extends Part {
  /** Of a group, the fields in it that can be its components, in the form's order; undefined of a field that is answered itself. */
  readonly parts: readonly Part[] | undefined
  /** Those in it that are answered and can be none, by key: each row's, one of several answers, or one that starts with an answer. */
  readonly left: readonly string[]
  readonly unfit: Unfit | undefined
}

const GROUPS: ReadonlySet<unknown> = new Set(['group', 'page'])
const LISTS: ReadonlySet<unknown> = new Set(LIST_VALUED_FIELD_TYPES)

const typeOf = ({ field }: Found): unknown => memberOf(field, 'type')
const inside = ({ path }: Found, group: Found): boolean => path.startsWith(`${group.path}.fields[`)
const startsWithAnswer = ({ field }: Found): boolean => memberOf(field, 'default') !== undefined
const isNumber = (found: Found): boolean => typeOf(found) === 'number'

/**
 * What can be said of the field `key` of `form`; undefined where the form
 * has none of that name, or it is another's too. The package decides what an
 * observation is made of, and refuses the rest at the definition; that this
 * says the same of every field type is naming.test.ts's to hold.
 */
export function nameableOf(form: FormSchema, key: string): Nameable | undefined {
  const fields = fieldsOf(form)
  const found = fields.find((each) => each.name === key && each.key === key)
  if (found === undefined) return undefined
  const repeaters = fields.filter((each) => typeOf(each) === 'repeater')
  const repeated = (each: Found): boolean => repeaters.some((repeater) => each === repeater || inside(each, repeater))
  const asked = (each: Found): boolean => !GROUPS.has(typeOf(each)) && typeOf(each) !== 'static' && typeOf(each) !== 'repeater'
  const answered = (each: Found): boolean => asked(each) && !repeated(each)
  const isPart = (each: Found): boolean => answered(each) && !LISTS.has(typeOf(each)) && !startsWithAnswer(each)
  const within = GROUPS.has(typeOf(found)) ? fields.filter((each) => inside(each, found) && each.name === each.key) : undefined
  const parts = within?.filter(isPart)
  const unfit = (): Unfit | undefined => {
    if (repeated(found)) return 'repeated'
    if (parts === undefined ? !answered(found) : parts.length === 0) return 'answerless'
    return parts === undefined && startsWithAnswer(found) ? 'default' : undefined
  }
  return {
    key,
    number: isNumber(found),
    parts: parts?.map((each) => ({ key: each.key, number: isNumber(each) })),
    left: (within ?? []).filter((each) => asked(each) && !isPart(each)).map((each) => each.key),
    unfit: unfit(),
  }
}

/** What `observations` say of `key`: its own member, and nothing every object has, since a field may be keyed `constructor`. */
export const saidOf = (observations: Observations | undefined, key: string): ObservationDefinition | undefined =>
  memberOf(observations, key) as ObservationDefinition | undefined

/**
 * The field the dialog is opened of, to say something of `key`: the one its
 * answer is said to be in; or a group around it that is one and could have it
 * as a component, the innermost, where each of them is asked for; or itself.
 */
export function askedAt(form: FormSchema, key: string, observations: Observations | undefined): string {
  const named = observedIn(key, observations)?.linkId
  if (named !== undefined) return named
  // In the form's order a group stands before what it holds: the last of them is the innermost.
  const around = fieldsOf(form).filter(
    (each) => saidOf(observations, each.key) !== undefined && nameableOf(form, each.key)?.parts?.some((part) => part.key === key),
  )
  return around.at(-1)?.key ?? key
}

/** What is typed of one thing observed, each as it is typed, and empty where nothing is. */
export interface Typed {
  readonly code: string
  readonly display: string
  readonly unit: string
  readonly unitText: string
}

export const BLANK: Typed = { code: '', display: '', unit: '', unitText: '' }

/** What the dialog holds: what is said of the field, and of each of a group's parts by its key; the code system is one for all of them. */
export interface Naming {
  readonly system: string
  readonly category: string
  readonly own: Typed
  readonly parts: Readonly<Record<string, Typed>>
}

/** What was typed, its ends trimmed; undefined where nothing was, which is then missing and not of the wrong form. */
const said = (typed: string): string | undefined => (typed.trim() === '' ? undefined : typed.trim())

/** `definition` as it was typed: a unit that reads as its code was typed once, and a new code would else keep the old one's word. */
const typedIn = ({ code: [coding], unit }: ComponentDefinition): Typed => ({
  code: coding?.code ?? '',
  display: coding?.display ?? '',
  unit: unit?.code ?? '',
  unitText: unit === undefined || unit.text === unit.code ? '' : unit.text,
})

/** What the dialog of the field `key`, which is `field`, starts with: what `observations` say of it, and of a group nothing is said of yet, what its parts were said to be by themselves, in the same code system. */
export function typedOf(observations: Observations | undefined, key: string, { parts = [] }: Nameable): Naming {
  const definition = saidOf(observations, key)
  const system = definition?.code[0]?.system ?? LOINC
  const parted = parts.map(({ key: part }) => {
    const alone = saidOf(observations, part)
    const given = definition === undefined ? (alone?.code[0]?.system === system ? alone : undefined) : saidOf(definition.components, part)
    return [part, given === undefined ? BLANK : typedIn(given)] as const
  })
  return { system, category: definition?.category ?? '', own: definition === undefined ? BLANK : typedIn(definition), parts: Object.fromEntries(parted) }
}

/** `typed` as the call says it. What is missing is left missing, for the package to refuse at its place. */
function componentOf(system: string, { code, display, unit, unitText }: Typed, number: boolean): ComponentDefinition {
  const [name, units, text] = [said(display), said(unit), said(unitText)]
  const counted = number && (units !== undefined || text !== undefined)
  return {
    code: [{ system: said(system), code: said(code), ...(name === undefined ? {} : { display: name }) }],
    ...(counted ? { unit: { code: units, text: text ?? units } } : {}),
  } as ComponentDefinition
}

/** What `naming` says of `field`, as the call says it: of a group, a component for each part of which anything is said. */
export function definitionOf({ system, category, own, parts }: Naming, field: Nameable): ObservationDefinition {
  const components = field.parts?.flatMap(({ key, number }) => {
    const typed = parts[key]
    return typed === undefined || [typed.code, typed.display, typed.unit, typed.unitText].every((each) => said(each) === undefined)
      ? []
      : [[key, componentOf(system, typed, number)] as const]
  })
  return {
    ...componentOf(system, own, field.number),
    ...(said(category) === undefined ? {} : { category: category as NonNullable<ObservationDefinition['category']> }),
    ...(components === undefined ? {} : { components: Object.fromEntries(components) }),
  }
}

/** `context` with `definition` said of the field `key`, or nothing; what was said of its components by themselves goes, since an answer is in one Observation. */
export function namedWith(context: QuestionnaireContext, key: string, definition: ObservationDefinition | undefined): QuestionnaireContext {
  const { observations, ...others } = context
  const parts = Object.keys(definition?.components ?? {})
  const named = Object.entries({ ...observations, [key]: definition }).flatMap(([each, of]) =>
    of === undefined || parts.includes(each) ? [] : [[each, of] as const],
  )
  return named.length === 0 ? others : { ...others, observations: Object.fromEntries(named) }
}

/**
 * What of `observations`, said of another version of `form`, is said of a
 * field it has. A group whose components are all gone keeps its code, and the
 * package asks for one of its fields: left out, its code would be typed again.
 * What was said of a group is not said of a question that has its key now.
 */
export function keptIn(form: FormSchema, observations: Observations | undefined): Observations | undefined {
  const names = new Set(fieldsOf(form).map(({ name }) => name))
  const kept = Object.entries(observations ?? {}).flatMap(([key, { components, ...definition }]) => {
    if (!names.has(key)) return []
    if (components === undefined) return [[key, definition] as const]
    if (nameableOf(form, key)?.parts === undefined) return []
    const parts = Object.entries(components).filter(([part]) => names.has(part))
    return [[key, { ...definition, components: Object.fromEntries(parts) }] as const]
  })
  return kept.length === 0 ? undefined : Object.fromEntries(kept)
}

/** Every field `observations` say something of, by key: a group, and each of its components after it. */
export const saidIn = (observations: Observations | undefined): readonly string[] =>
  Object.entries(observations ?? {}).flatMap(([key, { components = {} }]) => [key, ...Object.keys(components)])

/** The fields something was said of in `before` and nothing is in `now`. */
export function goneFrom(before: Observations | undefined, now: Observations | undefined): readonly string[] {
  const said = new Set(saidIn(now))
  return saidIn(before).filter((key) => !said.has(key))
}

/** The least a Questionnaire is asked for with: of a version or a language that is refused the package goes no further, and says nothing of an observation. */
const LEAST: QuestionnaireContext = { base: 'https://forms.example.org/fhir', status: 'draft' }

/** The field of `observations` that what is refused at `path` is about: the one named, whichever of its components it is; undefined of what is none of theirs. */
function namedAt(form: FormSchema, path: string, observations: Observations | undefined): string | undefined {
  const place = placeOf(path, form, 'questionnaire')
  return place.kind === 'field' ? observedIn(place.key, observations)?.linkId : undefined
}

/** What the package refuses of `form` for what `observations` say, and for nothing else: of the form itself only the answer such a field starts with. */
function refusedOf(form: FormSchema, observations: Observations | undefined): readonly Refusal[] {
  const made = questionnaireOf({ form, questionnaireContext: observations === undefined ? LEAST : { ...LEAST, observations } })
  if (made.kind !== 'refused') return []
  return made.refusals.filter(
    ({ path }) => path.startsWith('context.observations') || (path.endsWith('.default') && namedAt(form, path, observations) !== undefined),
  )
}

/**
 * `context` without what is said of a field of `form` the package makes no
 * observation of: an earlier version is opened to be compared, and has nowhere
 * for anybody to put it right. Asked again without what was refused, since one
 * thing wrong may keep the package from the next; each time of less.
 */
export function fittingIn(form: FormSchema, context: QuestionnaireContext): QuestionnaireContext {
  const { observations } = context
  const refused = refusedOf(form, observations).flatMap(({ path }) => namedAt(form, path, observations) ?? [])
  return refused.length === 0
    ? context
    : fittingIn(
        form,
        refused.reduce((fitting, key) => namedWith(fitting, key, undefined), context),
      )
}

/**
 * What the package refuses of what `context` says of the field `key`, named
 * just now: beside what is said of other fields and right by itself, so that
 * all of it is this one's, wherever it stands. What is wrong with another field
 * is not this one's to put right, and would keep the package from this one. Of
 * a form refused for something of its own it says nothing yet: that comes first.
 */
export function judged(form: FormSchema, context: QuestionnaireContext, key: string): readonly Refusal[] {
  const others = fittingIn(form, namedWith(context, key, undefined))
  return refusedOf(form, namedWith(others, key, saidOf(context.observations, key)).observations)
}

/** The name of a dialog's input: whose it is, the part's of a group or nobody's, and what is typed in it. */
export type InputName = `${string}/${keyof Typed}` | '/system' | '/category'

/**
 * The input of the dialog of `field` that what is refused at `path` was typed
 * in: its code where the whole of what is said does not fit, and of a group
 * without a component, the code of the first that could be one. Undefined of
 * what is about no field here.
 */
export function inputOf(path: string, field: Nameable): InputName | undefined {
  const [, key, ...rest] = steps(path)
  if (key !== field.key) return undefined
  const parted = rest[0] === 'components' && typeof rest[1] === 'string'
  const [part, [of, , leaf]] = parted ? [String(rest[1]), rest.slice(2)] : ['', rest]
  switch (of) {
    case 'category':
      return '/category'
    case 'components': {
      const [first] = field.parts ?? []
      return first === undefined ? undefined : `${first.key}/code`
    }
    case 'unit':
      return `${part}/${rest.at(-1) === 'text' ? 'unitText' : 'unit'}`
    default:
      return leaf === 'system' ? '/system' : `${part}/${leaf === 'display' ? 'display' : 'code'}`
  }
}
