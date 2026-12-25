/**
 * A choice field's options as answer options: each a coding of the
 * option's value, displayed as its label.
 *
 * SDC 4.0.0's sdc-base-2 refuses a coding with a code and no system: "If
 * code exists, system must exist". A formancy option has a value and a
 * label and no system, so the system is named here, under the
 * Questionnaire's own url: `<Questionnaire.url>/<field key>`, one per
 * field, since two fields may both offer `yes` and mean different things.
 * It is an identifier, never fetched and never published as a CodeSystem;
 * an option's value is "stable like a field key", so the system carries
 * no version. The validator, offline, says it knows no such code system,
 * as information (0005), which refuses nothing. A host's base under
 * `http://example.org` is an error for a system, and the validator says so.
 *
 * An option's picture is presentation, an address the Questionnaire does
 * not carry, and so is the place it keeps among shuffled options (0022).
 *
 * A field whose options come from a source the deployment names,
 * `optionsSource`, has none in the form (formancy.ai 0077): its item names
 * them by R4's `answerValueSet`, the source's name under the host's base
 * as a ValueSet's canonical, and an answer is a code of the code system of
 * the same name beside it. Both are identifiers the host's own
 * definitions answer to, never fetched; what is a member is the source's
 * to say (0028).
 *
 * An option chosen alone or not at all, `exclusive`, is R4's
 * `questionnaire-optionExclusive` on its answerOption: "if this
 * answerOption is selected, no other possible answers may be selected".
 * formancy allows it on a list of ticks alone, and refuses `exclusive`
 * elsewhere (formancy.ai 0199); false is what an option without the
 * extension says, and is not written. The answers' export reads it back
 * from the item, `chosenAlone`, and refuses a list holding such an option
 * beside another (0026).
 */
import { code, item, member, uri, type FhirUri, type Refusals } from '@formancy/health-core'
import type { FieldDef } from '@formancy/spec'
import { EXTENSION, type AnswerOption, type Coding } from './resource.js'
import type { Texts } from './texts.js'

/** What an option chosen alone or not at all says of itself: made for each, since what an export answers with is the host's to change. */
const alone = () => ({ url: EXTENSION.optionExclusive, valueBoolean: true }) as const

/** Whether `option`, as a Questionnaire states it, is chosen alone or not at all. */
export function chosenAlone(option: AnswerOption): boolean {
  return option.extension?.some((extension) => extension.url === EXTENSION.optionExclusive && extension.valueBoolean === true) ?? false
}

/** The value set of the source `name`'s options: its name under the host's `base`, a canonical nothing fetches (0028). */
export function sourceValueSet(base: string, name: string, path: string): FhirUri {
  return uri(`${base}/ValueSet/${name}`, path)
}

/** The coding of the value `value` of the source `name`: a code of the code system of the same name under the host's `base`, and no display, which a submission does not hold. */
export function sourceCoding(base: string, name: string, value: string, path: string): Coding {
  return { system: uri(`${base}/CodeSystem/${name}`, path), code: code(value, path) }
}

/** The code system the options of the field `key` are named in. */
export function optionSystem(url: string, key: string): string {
  return `${url}/${key}`
}

/** The coding of the option `value` of the field `key`. */
export function optionCoding(url: string, key: string, value: string, path: string): Coding {
  return { system: uri(optionSystem(url, key), path), code: code(value, path) }
}

/** The answer options of `field`, at `path`; undefined, refused, where one cannot be written. */
export function answerOptionsOf(field: FieldDef, path: string, url: string, texts: Texts, refusals: Refusals): AnswerOption[] | undefined {
  // A select may offer nothing in formancy, which then accepts no answer
  // at all; a choice item with no option says nothing either way.
  if (field.options === undefined || field.options.length === 0) return refusals.add('unmapped', member(path, 'options'))
  const before = refusals.count
  const options: AnswerOption[] = []
  for (const [index, option] of field.options.entries()) {
    const at = item(member(path, 'options'), index)
    const coding = refusals.take(() => optionCoding(url, field.key, option.value, member(at, 'value')))
    const label = texts.of(option.label, member(at, 'label'))
    if (coding === undefined || label === undefined) continue
    const display = label.translations === undefined ? { display: label.text } : { display: label.text, _display: label.translations }
    options.push({ ...(option.exclusive === true ? { extension: [alone()] } : {}), valueCoding: { ...coding, ...display } })
  }
  return refusals.count > before ? undefined : options
}
