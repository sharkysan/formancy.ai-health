/**
 * A formancy form as an SDC Questionnaire for FHIR R4, or refused whole
 * (0006).
 *
 * The form is read through `@formancy/spec` 0.17.0, as formancy defines it:
 * a version this package does not read is refused before anything else,
 * since nothing is known about what it means, and a form formancy's own
 * validator refuses is refused with each of its errors' paths. Then every
 * field, rule and text is mapped or refused, and the Questionnaire is
 * answered only when nothing was: never a part of one.
 *
 * Its identity is the host's (context.ts): the url is the host's base,
 * `/Questionnaire/` and the form's id, which formancy calls "the form's
 * stable identifier"; the version, the number formancy published it as,
 * with the `integer` version algorithm SDC's sdc-2 asks for beside one.
 * Each item's linkId is its field's key. Nothing here reads a clock or a
 * random source, so the same form and context give the same resource, and
 * `writeJson` the same bytes.
 */
import { code, member, Refusals, string, uri, type Refusal } from '@formancy/health-core'
import type { FormSchema } from '@formancy/spec'
import { validateSchema } from '@formancy/spec/validate'
import { checkContext, type CheckedContext, type QuestionnaireContext } from './context.js'
import { itemTypeOf } from './item-types.js'
import { helpLinkId, itemsOf } from './items.js'
import { holdToFields, holdUnnamed } from './observations.js'
import { placesOf, type Place } from './places.js'
import { deeperThan } from './plain.js'
import {
  EXTENSION,
  SDC_EXTRACT_OBSERVATIONS,
  SDC_QUESTIONNAIRE,
  VERSION_ALGORITHM,
  type Extension,
  type Questionnaire,
  type QuestionnaireItem,
} from './resource.js'
import { CONTEXT, FORM, fromPointer } from './refusals.js'
import { ruleEffects } from './rules.js'
import { Texts } from './texts.js'

/**
 * The form spec versions this package maps: the seven `@formancy/spec`
 * 0.17.0 reads (its `SPEC_VERSIONS`), each a superset of the one before.
 * 5 to 7 add no field type and change nothing an earlier version says:
 * what they add to a field or an option is mapped, refused by name or not
 * carried (properties.ts), and their rule kinds and calls are refused as
 * every rule but a visible, a skip and a computed one is (0022). Listed
 * here rather than read from the spec, so that a spec release that reads
 * another fails this package's test until somebody has decided what it
 * means for the mapping.
 */
export const SPEC_VERSIONS_MAPPED = ['1', '2', '3', '4', '5', '6', '7'] as const

export type QuestionnaireExport = { readonly ok: true; readonly questionnaire: Questionnaire } | { readonly ok: false; readonly refusals: readonly Refusal[] }

const MAPPED: ReadonlySet<unknown> = new Set(SPEC_VERSIONS_MAPPED)

/**
 * How deep a form's objects and lists may stand in one another: a field in
 * forty-eight groups, each in the one before. formancy's validator walks a
 * form on the call stack, and so does the mapping here: measured on 25
 * December 2026 on Node 26.15.1, with @formancy/spec 0.15.0 and 0.17.0 alike,
 * each depth in a process of its own, a field in 150 groups is mapped and one
 * in 200 throws a RangeError; with half of Node's stack, one in 50 is mapped
 * and one in 98 throws. A host calls from a stack partly used, and a
 * browser's is its own, so the bound stands at what half a stack reads.
 */
const DEEPEST = 100

/** `form`, if it is a form of a version mapped here, no deeper than is read here, that formancy's validator accepts; refused otherwise. */
function readForm(form: unknown, refusals: Refusals): FormSchema | undefined {
  const version = typeof form === 'object' && form !== null ? (form as { readonly specVersion?: unknown }).specVersion : undefined
  if (!MAPPED.has(version)) return refusals.add('version', member(FORM, 'specVersion'))
  if (deeperThan(form, DEEPEST)) return refusals.add('depth', FORM)
  const result = validateSchema(form)
  if (result.valid) return result.schema
  for (const error of result.errors) refusals.add('invalid', fromPointer(error.path, form))
  return undefined
}

/** The Questionnaire's own elements, around its items. */
function questionnaireOf(form: FormSchema, context: CheckedContext, url: string, texts: Texts, items: readonly QuestionnaireItem[]): Questionnaire {
  // Constants, checked as what they are written as: the paths name where they stand.
  const at = 'Questionnaire.extension.valueCoding'
  const versionAlgorithm: Extension = {
    url: EXTENSION.versionAlgorithm,
    valueCoding: { system: uri(VERSION_ALGORITHM, `${at}.system`), code: code('integer', `${at}.code`) },
  }
  return {
    resourceType: 'Questionnaire',
    meta: { profile: [SDC_QUESTIONNAIRE, ...(context.observations.size === 0 ? [] : [SDC_EXTRACT_OBSERVATIONS])] },
    ...(texts.language === undefined ? {} : { language: texts.language }),
    ...(context.version === undefined ? {} : { extension: [versionAlgorithm] }),
    url: uri(url, member(FORM, 'id')),
    ...(context.version === undefined ? {} : { version: context.version.text }),
    title: form.title,
    status: context.status,
    ...(items.length === 0 ? {} : { item: items }),
  }
}

/** A field's place in the form beside the item it became, and its fields' the same: what the answers' export walks (response.ts). */
export interface Pair {
  readonly place: Place
  readonly item: QuestionnaireItem
  readonly children: readonly Pair[]
}

/** A form mapped: its Questionnaire, and each of its fields beside its item, in the Questionnaire's order. */
export interface Mapped {
  readonly questionnaire: Questionnaire
  readonly pairs: readonly Pair[]
}

/**
 * The places beside the items made of them. itemsOf makes one item per
 * place, in order, when nothing is refused, and a container's of its
 * fields, beside a help item that is no field's and is passed over
 * (0023): anything else is a bug here, and thrown as one.
 */
export function pairsOf(places: readonly Place[], items: readonly QuestionnaireItem[]): Pair[] {
  if (places.length !== items.length) throw new Error('the items are not one per field')
  return places.map((place, index) => {
    const item = items[index] as QuestionnaireItem
    if (item.linkId !== place.field.key) throw new Error('an item is not its field')
    const help = helpLinkId(place.field.key)
    return {
      place,
      item,
      children: pairsOf(
        place.children,
        (item.item ?? []).filter((child) => child.linkId !== help),
      ),
    }
  })
}

/**
 * `form` mapped with `context`, already checked; or undefined, with every
 * reason it cannot be in `refusals`. The one reading of a form both
 * exports share: the Questionnaire's items, and the response's walk of
 * them, come from here, so the two cannot disagree on an item, a linkId,
 * a type or a condition.
 */
export function mapForm(form: FormSchema, context: CheckedContext | undefined, refusals: Refusals): Mapped | undefined {
  const before = refusals.count
  const read = readForm(form, refusals)
  if (read === undefined || context === undefined) return undefined
  const url = `${context.base}/Questionnaire/${read.id}`
  const places = placesOf(read)
  refusals.take(() => string(read.title, member(FORM, 'title')))
  const texts = new Texts(read, context.languages, refusals)
  const effects = ruleEffects(read, places, url, context.base, refusals)
  holdToFields(
    context.observations,
    places.all,
    { typeOf: ({ field }) => itemTypeOf(field), asks: ({ field }) => field.type !== 'hidden' && !effects.readOnly.has(field) },
    refusals,
    context.unnamed,
  )
  holdUnnamed(context.unnamed, refusals)
  const items = itemsOf(places.roots, { places, effects, texts, base: context.base, url, observations: context.observations, refusals })
  if (refusals.count > before) return undefined
  return { questionnaire: questionnaireOf(read, context, url, texts, items), pairs: pairsOf(places.roots, items) }
}

/**
 * `form` as a Questionnaire, with what `context` says of it; or every
 * reason it cannot be one, each naming where in the form or the context
 * it is, and never a value.
 */
export function toQuestionnaire(form: FormSchema, context: QuestionnaireContext): QuestionnaireExport {
  const refusals = new Refusals()
  const mapped = mapForm(form, checkContext(context, refusals, CONTEXT, form), refusals)
  return mapped === undefined ? { ok: false, refusals: refusals.list } : { ok: true, questionnaire: mapped.questionnaire }
}
