/**
 * What becomes of each property a formancy field or option can carry,
 * decided here once for every property `@formancy/spec` 0.17.0 defines,
 * versions 1 to 7 (0006, 0022, 0023, 0024, 0025, 0026, 0027, 0028):
 *
 * - `mapped`: the mapping reads it, and writes it where SDC has an
 *   element that says it, or refuses it by what it holds (items.ts,
 *   item-types.ts, options.ts, texts.ts, rules.ts).
 * - `refused`: no element here says it, and a field carrying it refuses
 *   the form, naming it, whatever it holds. No option property is.
 * - `with its type`: it stands only on a field type that is refused
 *   (item-types.ts), and is refused with it.
 * - `not carried`: it says how the form looks or is typed, or a key's
 *   history, and not what the form collects or what an answer means; the
 *   Questionnaire is the same without it.
 *
 * Typed against the spec's own `FieldDef` and `FieldOption`, so a
 * property a spec release adds, or takes away, fails the build here until
 * somebody has decided what it is: never a property read as though it
 * were not there.
 */
import type { FieldDef, FieldOption } from '@formancy/spec'

export type Handling = 'mapped' | 'refused' | 'with its type' | 'not carried'

/** Every property of a field, in the order formancy's version ledger lists them. */
export const FIELD_PROPERTIES = {
  key: 'mapped',
  type: 'mapped',
  widget: 'not carried',
  required: 'mapped',
  renamedFrom: 'not carried',
  fields: 'mapped',
  clearOnHide: 'mapped',
  label: 'mapped',
  // Version 5: help text is a help item under what it explains (0023), an
  // example in the empty box the entryFormat extension (0024), and the
  // answer a fresh form starts with the item's initial value (0025); the
  // purpose a browser fills a box for, and the order options are shown
  // in, are presentation (0022).
  description: 'mapped',
  autocomplete: 'not carried',
  placeholder: 'mapped',
  default: 'mapped',
  shuffle: 'not carried',
  options: 'mapped',
  rows: 'with its type',
  // A list a source the deployment names holds is R4's answerValueSet;
  // the answers a source is told, from version 7, narrow it, which SDC
  // says only by an expression, and are refused (0028).
  optionsSource: 'mapped',
  optionsReads: 'refused',
  minItems: 'mapped',
  maxItems: 'mapped',
  addLabel: 'not carried',
  removeLabel: 'not carried',
  columns: 'not carried',
  accept: 'with its type',
  maxFileSize: 'with its type',
  box: 'with its type',
  maxPoints: 'with its type',
  earliest: 'mapped',
  latest: 'mapped',
  // Version 6: the width of every answer to a time or an instant (0027).
  precision: 'mapped',
  min: 'mapped',
  max: 'mapped',
  step: 'mapped',
  // Version 7: how a number is shown and typed, "never what is stored".
  grouping: 'not carried',
  decimals: 'not carried',
  minLength: 'mapped',
  maxLength: 'mapped',
  pattern: 'refused',
  format: 'refused',
  mask: 'refused',
} as const satisfies Record<keyof FieldDef, Handling>

/**
 * Every property of an option. None is refused, and none can be marked so
 * here: the refusal that read this table went with the last refused one,
 * `exclusive` (0026), and a property a spec release adds that no element
 * says fails the build until a refusal is written back in options.ts.
 */
export const OPTION_PROPERTIES = {
  value: 'mapped',
  label: 'mapped',
  image: 'not carried',
  // Version 5: chosen alone or not at all is R4's optionExclusive (0026);
  // a place kept among shuffled options is presentation (0022).
  exclusive: 'mapped',
  keepPlace: 'not carried',
} as const satisfies Record<keyof FieldOption, Exclude<Handling, 'refused' | 'with its type'>>

/** The field properties refused wherever they stand, in the table's order. */
export const REFUSED_FIELD_PROPERTIES = (Object.keys(FIELD_PROPERTIES) as (keyof FieldDef)[]).filter((key) => FIELD_PROPERTIES[key] === 'refused')
