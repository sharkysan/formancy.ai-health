/**
 * The page's list of fields, a row each: what the Questionnaire says of its
 * items while there is one, read out of the bytes shown beside the list and
 * never of the form (0013); and the form's own fields where the package
 * refused to make one, since then nothing else can say which field a
 * refusal is about (0038). And where a refusal belongs among them.
 */
import { item } from '@formancy/health-core'
import type { FormSchema } from '@formancy/spec'
import type { ReadItem, ReadOut, Wording } from './read-out.js'
import type { ResultId } from './results.js'

export interface Row {
  /** What the row is known by, once in the list: the item's linkId, which is its field's key (0006), or where a field with none, or with another's, stands. */
  readonly key: string
  /** The key as the form gives it; undefined where a broken form gives none. */
  readonly name: string | undefined
  /** How deep it stands: 0 for one of the form's own. */
  readonly depth: number
  readonly label: Wording | undefined
  /** R4's code for the item's type; the form's word for the field's where there is no item. */
  readonly type: string
  readonly required: boolean
  /** The item it is the row of, where there is a Questionnaire. */
  readonly item: ReadItem | undefined
}

const ofItems = (items: readonly ReadItem[], depth: number): Row[] =>
  items.flatMap((each) => [
    { key: each.linkId, name: each.linkId, depth, label: each.text, type: each.type, required: each.required, item: each },
    ...ofItems(each.items, depth + 1),
  ])

/**
 * A field as the page finds it in a form, which may be broken in any way a
 * visitor's own file can be (0039): nothing of it is taken for given.
 */
export interface Found {
  /** What it is known by: its key, or its path where it has none, or one another field has. */
  readonly key: string
  readonly name: string | undefined
  /** Where it stands in the form: `model.fields[2]`. */
  readonly path: string
  readonly depth: number
  readonly field: unknown
}

/** The member `name` of `value`, where it is an object that has one of its own. */
export const memberOf = (value: unknown, name: string): unknown =>
  typeof value === 'object' && value !== null && Object.hasOwn(value, name) ? (value as Readonly<Record<string, unknown>>)[name] : undefined

/** What fieldsOf found in each form, kept while the form is: every refusal is placed by it, and there may be thousands. */
const FOUND = new WeakMap<object, readonly Found[]>()

/** Every field of `form`, in its order, a group before what it holds. */
export function fieldsOf(form: FormSchema): readonly Found[] {
  const kept = typeof form === 'object' && form !== null ? FOUND.get(form) : undefined
  if (kept !== undefined) return kept
  const found: Found[] = []
  const taken = new Set<string>()
  const walk = (fields: unknown, at: string, depth: number): void => {
    if (!Array.isArray(fields)) return
    for (const [index, field] of fields.entries()) {
      const path = item(at, index)
      const given = memberOf(field, 'key')
      const name = typeof given === 'string' ? given : undefined
      const key = name === undefined || taken.has(name) ? path : name
      taken.add(key)
      found.push({ key, name, path, depth, field })
      walk(memberOf(field, 'fields'), `${path}.fields`, depth + 1)
    }
  }
  walk(memberOf(memberOf(form, 'model'), 'fields'), 'model.fields', 0)
  if (typeof form === 'object' && form !== null) FOUND.set(form, found)
  return found
}

/** A form's text in `language`: its catalogue's, or its default language's, said to stand in; or the text itself, which names no language. */
function wordingOf(form: FormSchema, text: unknown, language: string): Wording | undefined {
  if (typeof text === 'string') return { text, lang: undefined, untranslated: true }
  const id = memberOf(text, '$t')
  if (typeof id !== 'string') return undefined
  const i18n = memberOf(form, 'i18n')
  const said = (lang: unknown): string | undefined => {
    const words = typeof lang === 'string' ? memberOf(memberOf(memberOf(i18n, 'messages'), lang), id) : undefined
    return typeof words === 'string' ? words : undefined
  }
  const inPage = said(language)
  if (inPage !== undefined) return { text: inPage, lang: language, untranslated: false }
  const first = memberOf(i18n, 'defaultLocale')
  const instead = said(first)
  return instead === undefined ? undefined : { text: instead, lang: first as string, untranslated: true }
}

const ofFields = (form: FormSchema, language: string): readonly Row[] =>
  fieldsOf(form).map(({ key, name, depth, field }) => {
    const type = memberOf(field, 'type')
    return {
      key,
      name,
      depth,
      label: wordingOf(form, memberOf(field, 'label'), language),
      type: typeof type === 'string' ? type : '',
      required: memberOf(field, 'required') === true,
      item: undefined,
    }
  })

/** The rows of `read`, the Questionnaire read out, or of `form` where there is none or it cannot be read out. */
export function rowsOf(read: ReadOut | undefined, form: FormSchema, language: string): readonly Row[] {
  return read?.ok === true ? ofItems(read.items, 0) : ofFields(form, language)
}

/** What a refusal is about: a field by its row's key, or what no row is: the form as a whole, what is said of it beside it, what the host says of the referral, or the letter. */
export type Place = { readonly kind: 'field'; readonly key: string } | { readonly kind: 'form' | 'details' | 'context' | 'letter' }

/** What a place is known by, on the page too: the id of the control that chooses it. */
export const placeId = (place: Place): string => (place.kind === 'field' ? `field-${place.key}` : `place-${place.kind}`)

export const samePlace = (a: Place, b: Place): boolean => placeId(a) === placeId(b)

/** `places` in their order, each once: two refusals of one field are one place to go to. */
export const eachOnce = (places: readonly Place[]): readonly Place[] => [...new Map(places.map((place) => [placeId(place), place])).values()]

/** The names and indices of a refusal's path, as health-core writes one, past its root. */
export const steps = (path: string): readonly (string | number)[] =>
  [...path.matchAll(/\[(\d+)\]|\[("(?:[^"\\]|\\.)*")\]|([^.[\]]+)/g)]
    .map(([, index, quoted, name]) => (index !== undefined ? Number(index) : quoted !== undefined ? (JSON.parse(quoted) as string) : (name ?? '')))
    .slice(1)

/** The key of the innermost of `fields` that `path`, past the form's root, passes through: down each `fields` and the index in it. */
function fieldAt(fields: readonly Found[], path: readonly (string | number)[]): string | undefined {
  if (path[0] !== 'model') return undefined
  let at = 'model'
  let key: string | undefined
  for (let step = 1; path[step] === 'fields' && typeof path[step + 1] === 'number'; step += 2) {
    at = item(`${at}.fields`, path[step + 1] as number)
    const found = byPath(fields).get(at)
    if (found === undefined) break
    key = found.key
  }
  return key
}

const BY_PATH = new WeakMap<readonly Found[], ReadonlyMap<string, Found>>()

function byPath(fields: readonly Found[]): ReadonlyMap<string, Found> {
  const kept = BY_PATH.get(fields) ?? new Map(fields.map((field) => [field.path, field]))
  BY_PATH.set(fields, kept)
  return kept
}

/** The field that what stands at `path` in the context is said of: a group's component's, or the one named itself; undefined where the form has neither. */
function observedAt([member, key, within, part]: readonly (string | number)[], names: ReadonlySet<string | undefined>): string | undefined {
  if (member !== 'observations') return undefined
  return [within === 'components' ? part : undefined, key].find((each): each is string => typeof each === 'string' && names.has(each))
}

/**
 * What the refusal at `path`, of `result`, is about. A path into the form
 * passes through the field it is wrong in; one into a rule is about the
 * field the rule is for; one into the answers is about the innermost field
 * it names; one into what the context says to be observations, about the field
 * it is said of (0048); and any other into the context, about what the page
 * says beside the form, or for a document about the referral.
 */
export function placeOf(path: string, form: FormSchema, result: ResultId): Place {
  const [root] = /^[^.[]+/.exec(path) ?? []
  if (root === 'pdf') return { kind: 'letter' }
  const fields = fieldsOf(form)
  if (root === 'context') {
    if (result === 'document') return { kind: 'context' }
    const key = observedAt(steps(path), new Set(fields.map(({ name }) => name)))
    return key === undefined ? { kind: 'details' } : { kind: 'field', key }
  }
  const at = (key: string | undefined): Place => (key === undefined ? { kind: 'form' } : { kind: 'field', key })
  const inside = steps(path)
  if (root === 'answers') {
    const names = new Set(fields.map(({ name }) => name))
    return at(inside.findLast((step): step is string => typeof step === 'string' && names.has(step)))
  }
  if (inside[0] === 'logic' && inside[1] === 'rules' && typeof inside[2] === 'number') {
    const rules = memberOf(memberOf(form, 'logic'), 'rules')
    const target = memberOf(Array.isArray(rules) ? rules[inside[2]] : undefined, 'target')
    // A rule names its field by where its answer goes, `address.city` for one in a group: the last name is its key.
    const last = typeof target === 'string' ? target.split(/[.[\]]+/).findLast((step) => step !== '') : undefined
    return at(fields.find(({ name }) => name === last && last !== undefined)?.key)
  }
  return at(fieldAt(fields, inside))
}
