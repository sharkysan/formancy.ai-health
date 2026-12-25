/**
 * A form's fields as Questionnaire items: one item per field, in the
 * model's order, with the field's key as its linkId (0006).
 *
 * What each field type becomes is item-types.ts's. What a field says
 * beside its type is written where SDC has an element that says it, and
 * refused where it has none, naming the property:
 *
 * - `required` is `required`, where formancy and R4 mean the same by it:
 *   an answer is there (`unanswered` in `@formancy/core`, 0.5.0 to 0.15.0). Where
 *   they do not, it is refused (REQUIRED_REFUSED).
 * - `label` is `text`, with its translations (texts.ts).
 * - `description`, from spec version 5 on, is a help item: a display
 *   item claiming R4's item control `help`, with its translations, in
 *   the item it explains -- first, in a group's (0023). A static text,
 *   itself a display item, holds no item (que-1), and its description is
 *   refused.
 * - `maxLength` is `maxLength`, `minLength` the `minLength` extension;
 *   `min` and `max`, `earliest` and `latest` the `minValue` and `maxValue`
 *   extensions, each of the item's own type (values.ts).
 * - `maxItems` is `questionnaire-maxOccurs`, and `minItems` above zero
 *   `questionnaire-minOccurs`, which R4 allows only on a required item:
 *   on one that is not, it is refused. A repeater's is not written: the
 *   HL7 validator counts a repeating group's minOccurs against the answers
 *   of each repetition, which a group never has, so no response to such a
 *   Questionnaire validates (measured, 0007). A minimum of one is what
 *   `required` already says of a repeating group; one above is refused.
 * - `pattern`, `format` and `mask` constrain an answer in ways no SDC
 *   element states without a regular expression of another dialect or
 *   FHIRPath, and are refused; so is `clearOnHide: false` on a field a
 *   rule can hide, whose answer formancy keeps while R4 drops a disabled
 *   item's.
 * - `placeholder`, from spec version 5 on, is R4's `entryFormat` extension,
 *   its translations on its value: an example in the empty box, and never
 *   an answer the item starts with (0024).
 * - `default`, from spec version 5 on, is what the item starts with,
 *   written as the answers' export writes that answer (answers.ts):
 *   `initial` of the item's type, or a choice's options selected, R4's
 *   que-11 allowing no `initial` beside `answerOption`. Refused where
 *   the answer would be, and on a computed field, whose value is the
 *   engine's (0025).
 * - `precision`, from spec version 6 on, is the width a time's or an
 *   instant's bounds, default, literals and answers are read and written
 *   at (values.ts); the item says nothing of it, R4 having no element for
 *   a width that the validator reads. A time's of 1 to 9 digits is
 *   refused, the validator refusing every time with a fraction (0027).
 * - `optionsSource`, a list the deployment's source holds, is the item's
 *   `answerValueSet`, named under the host's base (options.ts); from spec
 *   version 7 on, `optionsReads`, the answers that source is told, is
 *   refused, by name: SDC narrows a list by other answers only by an
 *   expression, which nothing here writes (0028).
 *
 * Not carried, because they say how a form looks and not what it collects
 * or what an answer means: `widget`, a datagrid's `columns`, a repeater's
 * `addLabel` and `removeLabel`, an option's picture, and the form's
 * `layouts` -- items are in the model's order; and from version 5 on,
 * `autocomplete`, `shuffle`, an option's `keepPlace`, a number's
 * `grouping` and `decimals` (0022). Nor `renamedFrom`, which is the
 * history of a key and not part of this version. properties.ts holds the
 * handling of every property. A page is a group,
 * without SDC's `page` item control: R4's code system has no `page`, and
 * the validator refuses it (`Unknown code 'page' in the CodeSystem
 * 'http://hl7.org/fhir/questionnaire-item-control' version '4.0.1'`).
 */
import type { FieldDef } from '@formancy/spec'
import { answersOf } from './answers.js'
import { code, member, uri, type FhirInteger, type FhirUri, type Refusals } from '@formancy/health-core'
import { itemTypeOf, repeats, type ItemType } from './item-types.js'
import { observedExtensions, type CheckedObservation } from './observations.js'
import { answerOptionsOf, sourceValueSet } from './options.js'
import type { Place, Places } from './places.js'
import { REFUSED_FIELD_PROPERTIES } from './properties.js'
import { EXTENSION, ITEM_CONTROL, type Extension, type QuestionnaireItem } from './resource.js'
import type { RuleEffects } from './rules.js'
import type { Texts } from './texts.js'
import { dateOf, dateTimeOf, decimalOf, integerOf, timeOf } from './values.js'

/**
 * The field types whose `required` means something R4's does not:
 *
 * - a checkbox, which formancy calls "a consent gate: only an actual tick
 *   satisfies it", where R4's required boolean is answered by false too;
 * - a group, which formancy counts as answered by any object, its fields
 *   all empty, where R4's needs an answer inside it; and a page, which holds
 *   no answer at all;
 * - a static text, which has nothing to answer, and which R4's que-6 does
 *   not let be required.
 *
 * A repeater is required in both when it has a row: R4's repeating group
 * when one has an answer in it, so a row left empty, which formancy counts,
 * is for the answers' export to refuse, and it does (response.ts, 0007).
 */
const REQUIRED_REFUSED: ReadonlySet<FieldDef['type']> = new Set(['checkbox', 'group', 'page', 'static'])

/**
 * The linkId of the help item in the item of the field keyed `key`. A key
 * holds no dot (formancy's `fieldKey`, which `validateSchema` holds a form
 * to), so no field's linkId is one, and the answers' walk passes it over
 * by it (questionnaire.ts).
 */
export const helpLinkId = (key: string): string => `${key}.help`

/** R4's item control `help`, which a help item claims: made for each, since what an export answers with is the host's to change. */
const helpControl = (): Extension => ({
  url: EXTENSION.itemControl,
  valueCodeableConcept: { coding: [{ system: uri(ITEM_CONTROL, 'Questionnaire.item.extension'), code: code('help', 'Questionnaire.item.extension') }] },
})

/** What mapping a field needs of the rest of the export. */
export interface ItemScope {
  readonly places: Places
  readonly effects: RuleEffects
  readonly texts: Texts
  /** The host's canonical base, under which a source's value set is named (0028). */
  readonly base: string
  readonly url: string
  /** The fields the host says are observations, by key (0043). */
  readonly observations: ReadonlyMap<string, CheckedObservation>
  readonly refusals: Refusals
}

/** What a field adds to its item beside the common elements. */
interface Constraints {
  readonly extension: Extension[]
  maxLength?: FhirInteger
  answerValueSet?: FhirUri | undefined
  answerOption?: QuestionnaireItem['answerOption']
}

/** The bound extension `url` of an item of `type`, from a formancy value at `path`, at the field's `precision`. */
function bound(url: string, type: ItemType, value: number | string, path: string, precision?: number): Extension | undefined {
  if (typeof value === 'number') return type === 'integer' ? { url, valueInteger: integerOf(value, path) } : { url, valueDecimal: decimalOf(value, path) }
  if (type === 'date') return { url, valueDate: dateOf(value, path) }
  if (type === 'time') return { url, valueTime: timeOf(value, path, precision) }
  return { url, valueDateTime: dateTimeOf(value, path, precision) }
}

/** `field`'s constraints, for an item of `type`, with each it cannot say refused. */
function constraintsOf(field: FieldDef, type: ItemType, path: string, scope: ItemScope): Constraints {
  const { refusals } = scope
  const found: Constraints = { extension: [] }
  const add = (extension: Extension | undefined) => extension !== undefined && found.extension.push(extension)
  for (const property of REFUSED_FIELD_PROPERTIES) if (field[property] !== undefined) refusals.add('unmapped', member(path, property))
  // R4's time admits a fraction and validator 7.0.2 refuses every time
  // with one (0027): no answer to such a field is a time the gate accepts.
  if (field.type === 'time' && field.precision !== undefined && field.precision > 0) refusals.add('unmapped', member(path, 'precision'))
  const maxLength = field.maxLength === undefined ? undefined : refusals.take(() => integerOf(field.maxLength as number, member(path, 'maxLength')))
  if (maxLength !== undefined) found.maxLength = maxLength
  if (field.minLength !== undefined)
    add(refusals.take(() => ({ url: EXTENSION.minLength, valueInteger: integerOf(field.minLength as number, member(path, 'minLength')) })))
  const lowest = field.min ?? field.earliest
  const highest = field.max ?? field.latest
  const lowestAt = member(path, field.min === undefined ? 'earliest' : 'min')
  const highestAt = member(path, field.max === undefined ? 'latest' : 'max')
  if (lowest !== undefined) add(refusals.take(() => bound(EXTENSION.minValue, type, lowest, lowestAt, field.precision)))
  if (highest !== undefined) add(refusals.take(() => bound(EXTENSION.maxValue, type, highest, highestAt, field.precision)))
  if (field.minItems !== undefined && field.minItems > 0) {
    if (field.required !== true || (field.type === 'repeater' && field.minItems > 1)) refusals.add('unmapped', member(path, 'minItems'))
    else if (field.type !== 'repeater')
      add(refusals.take(() => ({ url: EXTENSION.minOccurs, valueInteger: integerOf(field.minItems as number, member(path, 'minItems')) })))
  }
  if (field.maxItems !== undefined)
    add(refusals.take(() => ({ url: EXTENSION.maxOccurs, valueInteger: integerOf(field.maxItems as number, member(path, 'maxItems')) })))
  const example = field.placeholder === undefined ? undefined : scope.texts.of(field.placeholder, member(path, 'placeholder'))
  if (example !== undefined)
    add({ url: EXTENSION.entryFormat, valueString: example.text, ...(example.translations === undefined ? {} : { _valueString: example.translations }) })
  const source = field.optionsSource
  if (type === 'choice' && source !== undefined) found.answerValueSet = refusals.take(() => sourceValueSet(scope.base, source, member(path, 'optionsSource')))
  else if (type === 'choice') found.answerOption = answerOptionsOf(field, path, scope.url, scope.texts, refusals)
  if (field.type === 'hidden') found.extension.unshift({ url: EXTENSION.hidden, valueBoolean: true })
  return found
}

/** The help item of `field` at `path`, an item of `type`: none without a description, and refused on a display item. */
function helpOf(field: FieldDef, type: ItemType, path: string, scope: ItemScope): QuestionnaireItem | undefined {
  if (field.description === undefined) return undefined
  const at = member(path, 'description')
  if (type === 'display') return scope.refusals.add('unmapped', at)
  const help = scope.texts.of(field.description, at)
  if (help === undefined) return undefined
  return {
    extension: [helpControl()],
    linkId: helpLinkId(field.key),
    text: help.text,
    ...(help.translations === undefined ? {} : { _text: help.translations }),
    type: code('display', at),
  }
}

/**
 * What `item`, the item `field` became, starts with: its default as an
 * answer to it -- `initial`, or its options with the chosen ones selected
 * -- or nothing, with what is wrong in the scope's refusals (0025).
 */
function startOf(field: FieldDef, item: QuestionnaireItem, path: string, scope: ItemScope): Pick<QuestionnaireItem, 'initial' | 'answerOption'> {
  if (field.default === undefined) return {}
  const at = member(path, 'default')
  if (scope.effects.readOnly.has(field)) {
    scope.refusals.add('unmapped', at)
    return {}
  }
  const answers = answersOf(field, item, scope.base, field.default, at, scope.refusals)
  if (answers === undefined || answers.length === 0) return {}
  if (item.answerOption === undefined) return { initial: answers }
  const chosen = new Set(answers.map((answer) => answer.valueCoding?.code))
  return { answerOption: item.answerOption.map((option) => (chosen.has(option.valueCoding.code) ? { ...option, initialSelected: true } : option)) }
}

/** The item of the field at `place`, or undefined with what it cannot say in the scope's refusals. */
function itemOf(place: Place, scope: ItemScope): QuestionnaireItem | undefined {
  const { refusals, effects } = scope
  const { field, path } = place
  const type = itemTypeOf(field)
  if (type === undefined) return refusals.add('unmapped', member(path, field.type === 'number' ? 'step' : 'type'))
  const before = refusals.count
  if (type === 'display' && field.label === undefined) refusals.add('missing', member(path, 'label'))
  if (field.required === true && REQUIRED_REFUSED.has(field.type)) refusals.add('unmapped', member(path, 'required'))
  if (field.clearOnHide === false && effects.hideable(place)) refusals.add('unmapped', member(path, 'clearOnHide'))
  const text = field.label === undefined ? undefined : scope.texts.of(field.label, member(path, 'label'))
  const constraints = constraintsOf(field, type, path, scope)
  const help = helpOf(field, type, path, scope)
  const children: QuestionnaireItem[] = help === undefined ? [] : [help]
  if (type === 'group') {
    // R4's que-1: a group has items. formancy may hold an empty one.
    if (place.children.length === 0) refusals.add('unmapped', member(path, 'fields'))
    else children.push(...itemsOf(place.children, scope))
  }
  if (refusals.count > before) return undefined
  // A default is checked as an answer to the item, so against the item
  // as it is written, once nothing else of it is refused.
  const asked: QuestionnaireItem = {
    linkId: field.key,
    type: code(type, member(path, 'type')),
    ...(repeats(field) ? { repeats: true } : {}),
    ...(constraints.answerValueSet === undefined ? {} : { answerValueSet: constraints.answerValueSet }),
    ...(constraints.answerOption === undefined ? {} : { answerOption: constraints.answerOption }),
  }
  const start = startOf(field, asked, path, scope)
  if (refusals.count > before) return undefined
  const answerOption = start.answerOption ?? constraints.answerOption
  const enabling = effects.enabling.get(field)
  const observed = scope.observations.get(field.key)
  const extension = [
    ...constraints.extension,
    ...(observed === undefined
      ? []
      : observedExtensions(
          observed,
          place.within.some((outer) => scope.observations.has(outer.field.key)),
        )),
  ]
  return {
    ...(extension.length === 0 ? {} : { extension }),
    linkId: field.key,
    ...(observed === undefined ? {} : { code: observed.code }),
    ...(text === undefined ? {} : { text: text.text }),
    ...(text?.translations === undefined ? {} : { _text: text.translations }),
    type: code(type, member(path, 'type')),
    ...(enabling === undefined ? {} : { enableWhen: enabling.enableWhen }),
    ...(enabling?.enableBehavior === undefined ? {} : { enableBehavior: enabling.enableBehavior }),
    ...(field.required === true ? { required: true } : {}),
    ...(repeats(field) ? { repeats: true } : {}),
    ...(effects.readOnly.has(field) ? { readOnly: true } : {}),
    ...(constraints.maxLength === undefined ? {} : { maxLength: constraints.maxLength }),
    ...(constraints.answerValueSet === undefined ? {} : { answerValueSet: constraints.answerValueSet }),
    ...(answerOption === undefined ? {} : { answerOption }),
    ...(start.initial === undefined ? {} : { initial: start.initial }),
    ...(children.length === 0 ? {} : { item: children }),
  }
}

/** The items of the fields at `places`, each mapped or refused; the list is whole only when nothing was refused. */
export function itemsOf(places: readonly Place[], scope: ItemScope): QuestionnaireItem[] {
  return places.flatMap((place) => itemOf(place, scope) ?? [])
}
