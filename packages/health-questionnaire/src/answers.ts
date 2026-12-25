/**
 * One field's value in a formancy submission as the answers of its item
 * (0007): of the item's type, as the Questionnaire states it, or refused.
 * A field's default is the same value, what its item starts with, and is
 * written and refused here as an answer is (items.ts, 0025).
 *
 * What formancy holds, read on `@formancy/core` 0.5.0 on 17 October 2026,
 * on 0.6.0 on 19 October and on 0.15.0 on 20 December. `@formancy/spec`
 * 0.15.0 types no submission, though it names the shape of each field
 * type's answer (`ANSWER_KINDS`): an answer is whatever the engine's value
 * holds at the field's data path. Through 0.6.0 the engine checked less
 * than the types its own expression checker assumes (text a string,
 * number a double, checkbox a bool, hidden a string): a number field
 * without a bound or a step validated `'abc'`, a text field `42`, a
 * checkbox `'yes'`, a hidden field `7` and a static text any value.
 * 0.15.0 refuses the first four as `type` and holds nothing under a
 * static text, and still validates a date `2026-02-30`, and a step of one
 * `2.0000001` and `3e9`. A submission is the host's, whichever release
 * made it, so each of those is refused here, where the Questionnaire's
 * item could not hold it:
 *
 * - `answer-type`, a value of another type than the item's, or a value on
 *   an item that takes none (a display item);
 * - a primitive's rule, from health-core: `grammar` for a date, a time or
 *   a date and time not in formancy's shape and for a fraction on an
 *   integer item, or for a character in a text no resource can carry
 *   (0045), `calendar` for a day the calendar lacks, `range` for a whole
 *   number past R4's 32 bits;
 * - `option`, a choice's value no option has, a tick given twice, or a
 *   list of ticks holding an option chosen alone beside another (0026);
 * - `bound`, past a bound the item states: `min`, `max`, `earliest`,
 *   `latest`, `minLength`, `maxLength`, `minItems`, `maxItems`, compared
 *   as formancy compares them -- the same doubles and fixed-width texts,
 *   and a text's length in UTF-16 units, as both formancy and the
 *   validator count it.
 *
 * "No answer" is formancy's own (`unanswered` in `@formancy/core`, 0.5.0's,
 * 0.6.0's and 0.15.0's alike):
 * absent, null, a text of nothing but whitespace, an empty list. R4 has no
 * null answer and no empty list, so each is an item with no answer. A
 * checkbox left false is answered false, as it is formancy's value.
 */
import { item as indexed, Refusal, string, type Refusals } from '@formancy/health-core'
import type { FieldDef } from '@formancy/spec'
import type { ItemType } from './item-types.js'
import { chosenAlone, sourceCoding } from './options.js'
import type { QuestionnaireItem } from './resource.js'
import type { QuestionnaireResponseAnswer, ResponseCoding } from './response-resource.js'
import { dateOf, dateTimeOf, decimalOf, integerOf, timeOf } from './values.js'

/** Whether formancy holds no answer in `value`, as `@formancy/core`'s `unanswered` reads one, 0.5.0's to 0.15.0's -- but a checkbox's false, which is an answer. */
export function unanswered(value: unknown): boolean {
  if (value === undefined || value === null) return true
  if (typeof value === 'string') return value.trim() === ''
  return Array.isArray(value) && value.length === 0
}

/** Refused as a bound unless `value` is within `lowest` and `highest`, either of which may be absent. */
function within<T extends number | string>(value: T, lowest: T | undefined, highest: T | undefined, path: string): void {
  if ((lowest !== undefined && value < lowest) || (highest !== undefined && value > highest)) throw new Refusal('bound', path)
}

/** A value of `type`, or refused as of another. */
function typed<T>(value: unknown, type: 'string' | 'number' | 'boolean', path: string): T {
  if (typeof value !== type) throw new Refusal('answer-type', path)
  return value as T
}

type Write = (field: FieldDef, value: unknown, path: string) => QuestionnaireResponseAnswer

const text: Write = (field, value, path) => {
  const written = string(typed<string>(value, 'string', path), path)
  within(written.length, field.minLength, field.maxLength, path)
  return { valueString: written }
}

/** The one-answer item types, each from its formancy value. */
const SCALARS: Partial<Record<ItemType, Write>> = {
  string: text,
  text,
  boolean: (_, value, path) => ({ valueBoolean: typed<boolean>(value, 'boolean', path) }),
  integer: (field, value, path) => {
    const answer = integerOf(typed<number>(value, 'number', path), path)
    within(value as number, field.min, field.max, path)
    return { valueInteger: answer }
  },
  decimal: (field, value, path) => {
    const answer = decimalOf(typed<number>(value, 'number', path), path)
    within(value as number, field.min, field.max, path)
    return { valueDecimal: answer }
  },
  date: (field, value, path) => {
    const answer = dateOf(typed<string>(value, 'string', path), path)
    within(value as string, field.earliest, field.latest, path)
    return { valueDate: answer }
  },
  time: (field, value, path) => {
    const answer = timeOf(typed<string>(value, 'string', path), path, field.precision)
    within(value as string, field.earliest, field.latest, path)
    return { valueTime: answer }
  },
  dateTime: (field, value, path) => {
    const answer = dateTimeOf(typed<string>(value, 'string', path), path, field.precision)
    within(value as string, field.earliest, field.latest, path)
    return { valueDateTime: answer }
  },
}

/** The coding of the option `value` names, as the Questionnaire's own answerOption has it; refused where none has it. */
function codingOf(item: QuestionnaireItem, value: unknown, path: string): ResponseCoding {
  const chosen = typed<string>(value, 'string', path)
  const offered = item.answerOption?.find((option) => option.valueCoding.code === chosen)?.valueCoding
  if (offered === undefined) throw new Refusal('option', path)
  // The display without its translations: the Questionnaire's option
  // carries those, and a response is not the place for a second copy.
  const { _display: _, ...coding } = offered
  return coding
}

/** The coding `value` chooses: a code of the field's source, whose membership is the source's to say (0028), or the Questionnaire's own option. */
function chosenOf(field: FieldDef, item: QuestionnaireItem, base: string, value: unknown, path: string): ResponseCoding {
  if (field.optionsSource === undefined) return codingOf(item, value, path)
  return sourceCoding(base, field.optionsSource, typed<string>(value, 'string', path), path)
}

/** Checkboxes' ticks as an answer each, in formancy's order; every one refused at once where it is wrong, and the count held to the field's bounds. */
function ticksOf(
  field: FieldDef,
  item: QuestionnaireItem,
  base: string,
  value: unknown,
  path: string,
  refusals: Refusals,
): QuestionnaireResponseAnswer[] | undefined {
  if (!Array.isArray(value)) return refusals.add('answer-type', path)
  const before = refusals.count
  const seen = new Set<unknown>()
  const answers: QuestionnaireResponseAnswer[] = []
  for (const [index, tick] of value.entries()) {
    const at = indexed(path, index)
    const coding = refusals.take(() => {
      if (seen.has(tick)) throw new Refusal('option', at)
      return chosenOf(field, item, base, tick, at)
    })
    seen.add(tick)
    if (coding !== undefined) answers.push({ valueCoding: coding })
  }
  if (refusals.count > before) return undefined
  // An option chosen alone, beside any other: the pair is wrong, and
  // neither tick is, so the list is refused (0026).
  const alone = new Set(item.answerOption?.filter(chosenAlone).map((option) => option.valueCoding.code))
  if (answers.length > 1 && answers.some((answer) => answer.valueCoding !== undefined && alone.has(answer.valueCoding.code)))
    return refusals.add('option', path)
  refusals.take(() => within(answers.length, field.minItems, field.maxItems, path))
  return refusals.count > before ? undefined : answers
}

/**
 * The answers `value` gives the question `item` that `field` became, at
 * `path`: none when formancy holds no answer, one, or a tick each; or
 * undefined, with what is wrong in `refusals`.
 */
export function answersOf(
  field: FieldDef,
  item: QuestionnaireItem,
  base: string,
  value: unknown,
  path: string,
  refusals: Refusals,
): QuestionnaireResponseAnswer[] | undefined {
  if (unanswered(value)) return []
  if (item.type === 'choice' && item.repeats === true) return ticksOf(field, item, base, value, path, refusals)
  const write: Write | undefined =
    item.type === 'choice' ? (_, chosen, at) => ({ valueCoding: chosenOf(field, item, base, chosen, at) }) : SCALARS[item.type as ItemType]
  // A display item takes no answer, and a static text holds none in
  // formancy; one handed over is refused rather than dropped.
  if (write === undefined) return refusals.add('answer-type', path)
  const answer = refusals.take(() => write(field, value, path))
  return answer === undefined ? undefined : [answer]
}
