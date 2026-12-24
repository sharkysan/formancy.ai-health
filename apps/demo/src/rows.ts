/**
 * The page's list of fields, a row each: what the Questionnaire says of its
 * items while there is one, read out of the bytes shown beside the list and
 * never of the form (0013); and the form's own fields where the package
 * refused to make one, since then nothing else can say which field a
 * refusal is about (0038). And where a refusal belongs among them.
 */
import type { FormSchema } from '@formancy/spec'
import type { ReadItem, ReadOut, Wording } from './read-out.js'

export interface Row {
  /** The item's linkId, which is its field's key (0006). */
  readonly key: string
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
  items.flatMap((item) => [{ key: item.linkId, depth, label: item.text, type: item.type, required: item.required, item }, ...ofItems(item.items, depth + 1)])

type Field = FormSchema['model']['fields'][number]

/** The fields `field` holds. */
const fieldsIn = (field: Field): readonly Field[] => ('fields' in field && Array.isArray(field.fields) ? field.fields : [])

/** A form's text in `language`: its catalogue's, or its default language's, said to stand in; or the text itself, which names no language. */
function wordingOf(form: FormSchema, text: unknown, language: string): Wording | undefined {
  if (typeof text === 'string') return { text, lang: undefined, untranslated: true }
  if (typeof text !== 'object' || text === null || !('$t' in text) || typeof text.$t !== 'string') return undefined
  const { messages, defaultLocale } = form.i18n ?? {}
  const said = (lang: string | undefined): string | undefined => (lang === undefined ? undefined : messages?.[lang]?.[text.$t as string])
  const own = said(language)
  if (own !== undefined) return { text: own, lang: language, untranslated: false }
  const instead = said(defaultLocale)
  return instead === undefined ? undefined : { text: instead, lang: defaultLocale, untranslated: true }
}

const ofFields = (form: FormSchema, fields: readonly Field[], depth: number, language: string): Row[] =>
  fields.flatMap((field) => [
    {
      key: field.key,
      depth,
      label: 'label' in field ? wordingOf(form, field.label, language) : undefined,
      type: field.type,
      required: 'required' in field && field.required === true,
      item: undefined,
    },
    ...ofFields(form, fieldsIn(field), depth + 1, language),
  ])

/** The rows of `read`, the Questionnaire read out, or of `form` where there is none or it cannot be read out. */
export function rowsOf(read: ReadOut | undefined, form: FormSchema, language: string): readonly Row[] {
  return read?.ok === true ? ofItems(read.items, 0) : ofFields(form, form.model.fields, 0, language)
}

/** What a refusal is about: a field by its key, or what no row is: the form as a whole, what the host says of the referral, or the letter. */
export type Place = { readonly kind: 'field'; readonly key: string } | { readonly kind: 'form' | 'context' | 'letter' }

export const samePlace = (a: Place, b: Place): boolean => a.kind === b.kind && (a.kind !== 'field' || (b.kind === 'field' && a.key === b.key))

/** `places` in their order, each once: two refusals of one field are one place to go to. */
export const eachOnce = (places: readonly Place[]): readonly Place[] =>
  places.filter((place, at) => places.findIndex((other) => samePlace(other, place)) === at)

/** The names and indices of a refusal's path, as health-core writes one, past its root. */
const steps = (path: string): readonly (string | number)[] =>
  [...path.matchAll(/\[(\d+)\]|\[("(?:[^"\\]|\\.)*")\]|([^.[\]]+)/g)]
    .map(([, index, quoted, name]) => (index !== undefined ? Number(index) : quoted !== undefined ? (JSON.parse(quoted) as string) : (name ?? '')))
    .slice(1)

/** The key of the innermost field `path`, a refusal's of the form, passes through. */
function fieldAt(form: FormSchema, path: readonly (string | number)[]): string | undefined {
  let key: string | undefined
  let fields: readonly Field[] = path[0] === 'model' ? form.model.fields : []
  for (let at = 1; path[at] === 'fields' && typeof path[at + 1] === 'number'; at += 2) {
    const field = fields[path[at + 1] as number]
    if (field === undefined) break
    key = field.key
    fields = fieldsIn(field)
  }
  return key
}

/** Every key of the form, a field's in a field included. */
const keysOf = (fields: readonly Field[]): string[] => fields.flatMap((field) => [field.key, ...keysOf(fieldsIn(field))])

/**
 * What the refusal at `path` is about. A path into the form passes through
 * the field it is wrong in; one into a rule is about the field the rule is
 * for; one into the answers is about the innermost field it names.
 */
export function placeOf(path: string, form: FormSchema): Place {
  const [root] = /^[^.[]+/.exec(path) ?? []
  const inside = steps(path)
  if (root === 'pdf') return { kind: 'letter' }
  if (root === 'context') return { kind: 'context' }
  if (root === 'answers') {
    const keys = new Set(keysOf(form.model.fields))
    const key = inside.findLast((step): step is string => typeof step === 'string' && keys.has(step))
    return key === undefined ? { kind: 'form' } : { kind: 'field', key }
  }
  const rule = inside[0] === 'logic' && inside[1] === 'rules' && typeof inside[2] === 'number' ? form.logic?.rules?.[inside[2]] : undefined
  // A rule names its field by where its answer goes, `address.city` for one in a group: the last name is its key.
  const key = rule === undefined ? fieldAt(form, inside) : rule.target.split(/[.[\]]+/).findLast((step) => step !== '')
  return key === undefined ? { kind: 'form' } : { kind: 'field', key }
}
