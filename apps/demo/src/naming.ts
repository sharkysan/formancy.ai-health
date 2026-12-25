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
import { questionnaireOf, type Outcome } from './exports.js'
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
  const answered = (each: Found): boolean => !GROUPS.has(typeOf(each)) && typeOf(each) !== 'static' && !repeated(each)
  const isPart = (each: Found): boolean => each.name === each.key && answered(each) && !LISTS.has(typeOf(each)) && !startsWithAnswer(each)
  const parts = GROUPS.has(typeOf(found)) ? fields.filter((each) => inside(each, found) && isPart(each)) : undefined
  const unfit = repeated(found)
    ? 'repeated'
    : parts === undefined
      ? !answered(found)
        ? 'answerless'
        : startsWithAnswer(found)
          ? 'default'
          : undefined
      : parts.length === 0
        ? 'answerless'
        : undefined
  return { key, number: isNumber(found), parts: parts?.map((each) => ({ key: each.key, number: isNumber(each) })), unfit }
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

const typedIn = ({ code: [coding], unit }: ComponentDefinition): Typed => ({
  code: coding?.code ?? '',
  display: coding?.display ?? '',
  unit: unit?.code ?? '',
  unitText: unit?.text ?? '',
})

/** What the dialog of the field `key`, which is `field`, starts with: what `observations` say of it, and of a group's parts what they were said to be by themselves, in the same code system. */
export function typedOf(observations: Observations | undefined, key: string, { parts = [] }: Nameable): Naming {
  const definition = observations?.[key]
  const system = definition?.code[0]?.system ?? LOINC
  const parted = parts.map(({ key: part }) => {
    const alone = observations?.[part]
    const given = definition?.components?.[part] ?? (alone?.code[0]?.system === system ? alone : undefined)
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
    return typed === undefined || Object.values(typed).every((each) => said(each) === undefined) ? [] : [[key, componentOf(system, typed, number)] as const]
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

/** What of `observations`, said of another version of `form`, is said of a field it has. */
export function keptIn(form: FormSchema, observations: Observations | undefined): Observations | undefined {
  const names = new Set(fieldsOf(form).map(({ name }) => name))
  const kept = Object.entries(observations ?? {}).flatMap(([key, { components, ...definition }]) => {
    if (!names.has(key)) return []
    if (components === undefined) return [[key, definition] as const]
    const parts = Object.entries(components).filter(([part]) => names.has(part))
    return parts.length === 0 ? [] : [[key, { ...definition, components: Object.fromEntries(parts) }] as const]
  })
  return kept.length === 0 ? undefined : Object.fromEntries(kept)
}

const OBSERVED = 'context.observations'

/** Whether a refusal at `path` is of what is said to be an observation, or of the answer such a field starts with. */
const ofNaming = (path: string): boolean => path.startsWith(OBSERVED) || path.endsWith('.default')

/**
 * What the package refuses of `context`, in which the field `key` was named
 * just now: what is about that field and its components, and what naming it
 * brought about elsewhere, which `before`, what was made until then, does not
 * have. What was wrong with another field before is not this one's to put right.
 */
export function judged(form: FormSchema, context: QuestionnaireContext, key: string, before: Outcome | undefined): readonly Refusal[] {
  const made = questionnaireOf({ form, questionnaireContext: context })
  if (made.kind !== 'refused') return []
  const own = new Set([key, ...Object.keys(context.observations?.[key]?.components ?? {})])
  const known = new Set(before?.kind === 'refused' ? before.refusals.map(({ rule, path }) => `${rule} ${path}`) : [])
  return made.refusals.filter(({ rule, path }) => {
    if (!ofNaming(path)) return false
    const place = placeOf(path, form, 'questionnaire')
    return (place.kind === 'field' && own.has(place.key)) || !known.has(`${rule} ${path}`)
  })
}

/** The name of a dialog's input: whose it is, the part's of a group or nobody's, and what is typed in it. */
export type InputName = `${string}/${keyof Typed}` | '/system' | '/category'

/** The input what is refused at `path` was typed in; undefined where it is of none, but of the whole. */
export function inputOf(path: string): InputName | undefined {
  const [, , ...rest] = steps(path)
  const parted = rest[0] === 'components' && typeof rest[1] === 'string'
  const [part, [of, , leaf, ...none]] = parted ? [String(rest[1]), rest.slice(2)] : ['', rest]
  if (none.length > 0) return undefined
  switch (of) {
    case 'category':
      return '/category'
    case 'unit':
      return `${part}/${rest.at(-1) === 'text' ? 'unitText' : 'unit'}`
    case 'code':
      return leaf === 'system' ? '/system' : `${part}/${leaf === 'display' ? 'display' : 'code'}`
    default:
      return undefined
  }
}
