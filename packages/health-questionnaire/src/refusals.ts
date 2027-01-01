/**
 * Where a refusal of a form's export points.
 *
 * A refusal is health-core's `Refusal`: a rule a host branches on, a path,
 * and a message made of those and fixed words, never of a value (0004),
 * collected by health-core's `Refusals`, so that an export answers with
 * every refusal at once or with the resource. Here a path starts at what
 * the host handed over -- `form`, the formancy form, or `context`, what
 * the host says about it -- and walks the form's own property names and
 * indices with health-core's `member` and `item`, as its paths walk a
 * resource's: `form.model.fields[2].options[0].value`. A form is not FHIR
 * JSON: a property its schema does not name, a locale, a message id, may
 * be a person's, so a path replaces such a name by the index it stands at
 * among the object's own names, and a field's key is not repeated in it
 * (0051).
 */
import { item, member } from '@formancy/health-core'

/** The form the host handed over. */
export const FORM = 'form'

/** What the host said about it. */
export const CONTEXT = 'context'

/**
 * Property names formancy's schema gives a form, which a path may repeat.
 * Held to `@formancy/spec` 0.17.0's schema by `refusals.test.ts`.
 */
export const SPEC_PROPERTIES: ReadonlySet<string> = new Set([
  '$t',
  'accept',
  'addLabel',
  'align',
  'alt',
  'autocomplete',
  'box',
  'cel',
  'check',
  'children',
  'clearOnHide',
  'code',
  'columns',
  'decimals',
  'default',
  'defaultLocale',
  'description',
  'earliest',
  'editor',
  'exclusive',
  'field',
  'fields',
  'format',
  'grouping',
  'header',
  'i18n',
  'id',
  'image',
  'keepPlace',
  'key',
  'kind',
  'label',
  'latest',
  'layouts',
  'logic',
  'mask',
  'max',
  'maxFileSize',
  'maxItems',
  'maxLength',
  'maxPoints',
  'message',
  'messages',
  'min',
  'minItems',
  'minLength',
  'model',
  'name',
  'nodes',
  'option',
  'options',
  'optionsReads',
  'optionsSource',
  'path',
  'pattern',
  'placeholder',
  'precision',
  'removeLabel',
  'renamedFrom',
  'required',
  'rows',
  'rules',
  'runsOn',
  'shuffle',
  'span',
  'specVersion',
  'src',
  'step',
  'target',
  'title',
  'type',
  'value',
  'widget',
  'width',
])

const INDEX = /^(?:0|[1-9][0-9]*)$/

/**
 * A pointer's index as a place in a list. The digits are a JSON Pointer's,
 * not a FHIR number: they name where, and `Number` would still be a
 * conversion the exactness guard refuses.
 */
function placeOf(digits: string): number {
  let place = 0
  for (let at = 0; at < digits.length; at += 1) place = place * 10 + (digits.charCodeAt(at) - 48)
  return place
}

/** The value `holder` holds under `name`, its own. */
function valueAt(holder: unknown, name: string): unknown {
  return typeof holder === 'object' && holder !== null && Object.hasOwn(holder, name) ? (holder as Record<string, unknown>)[name] : undefined
}

/**
 * A JSON Pointer formancy's validator gives (`/model/fields/1/key`) as a
 * path from `form`, walked on `document`, the form the host handed over.
 * A segment of digits is read as an index, which is what every array of a
 * formancy form is reached by. A name the schema gives stays; any other
 * is replaced by its index among the object's names, or left out when the
 * object does not hold it, so that a name the host chose is not repeated.
 */
export function fromPointer(pointer: string, document: unknown): string {
  if (pointer === '') return FORM
  let path = FORM
  let current: unknown = document
  for (const raw of pointer.slice(1).split('/')) {
    const segment = raw.replaceAll('~1', '/').replaceAll('~0', '~')
    if (INDEX.test(segment)) {
      const place = placeOf(segment)
      path = item(path, place)
      current = Array.isArray(current) ? current[place] : undefined
      continue
    }
    if (SPEC_PROPERTIES.has(segment)) {
      path = member(path, segment)
    } else if (typeof current === 'object' && current !== null && !Array.isArray(current)) {
      const index = Object.keys(current).indexOf(segment)
      path = index === -1 ? path : item(path, index)
    }
    current = valueAt(current, segment)
  }
  return path
}
