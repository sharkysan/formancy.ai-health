import { describe, expect, test } from 'vitest'
import { fromPointer, SPEC_PROPERTIES } from './refusals.js'

/** A form whose i18n catalogues and message ids are not property names of the schema. */
const FORM = {
  specVersion: '4',
  id: 'intake',
  title: 'Intake',
  model: { fields: [{ key: 'name', type: 'text', label: 'Name' }] },
  i18n: { defaultLocale: 'de-CH', messages: { 'de-CH': { 'a/b~c': 'x' }, fr: {} } },
}

describe('a path', () => {
  // formancy's validator names where with a JSON Pointer; a host reading
  // health-core's refusals reads `$.a[0].b`. One form of path for every
  // refusal of an export, from `form`, or a host matches two.
  test('from a JSON Pointer is written from form, as health-core writes one', () => {
    expect(fromPointer('/model/fields/1/key', FORM)).toBe('form.model.fields[1].key')
    expect(fromPointer('', FORM)).toBe('form')
    // A locale and a message id are names the form's author chose, not
    // property names of the schema: each is replaced by the index it
    // stands at, or a person's name written there would stand in the path.
    expect(fromPointer('/i18n/messages/de-CH/a~1b~0c', FORM)).toBe('form.i18n.messages[0][0]')
    // An unknown property of a form is not a FHIR element: its name stays
    // out of the path, replaced by the index it stands at.
    expect(fromPointer('/ErikaMuster', { specVersion: '4', id: 'intake', title: 'Intake', model: { fields: [] }, ErikaMuster: true })).toBe('form[4]')
  })

  // A spec release that names another property would leave that name out
  // of a path, as an index, until the set here is read again.
  test('holds the schema property names a path may repeat to formancy 0.17.0', async () => {
    const schema = (await import('@formancy/spec/schema.json', { with: { type: 'json' } })).default as Record<string, unknown>
    const names = new Set<string>()
    const seen = new Set<unknown>()
    const walk = (node: unknown): void => {
      if (node === null || typeof node !== 'object' || seen.has(node)) return
      seen.add(node)
      if (Array.isArray(node)) {
        for (const each of node) walk(each)
        return
      }
      const object = node as Record<string, unknown>
      if (typeof object['$ref'] === 'string') {
        let resolved: unknown = schema
        for (const part of object['$ref'].replace(/^#\//, '').split('/')) resolved = (resolved as Record<string, unknown>)[part]
        walk(resolved)
      }
      if (object['properties'] !== null && typeof object['properties'] === 'object') {
        for (const [name, value] of Object.entries(object['properties'] as Record<string, unknown>)) {
          names.add(name)
          walk(value)
        }
      }
      for (const key of ['items', 'additionalProperties', 'additionalItems', 'contains', 'propertyNames', 'not', 'if', 'then', 'else']) walk(object[key])
      for (const key of ['allOf', 'anyOf', 'oneOf', 'prefixItems']) if (Array.isArray(object[key])) walk(object[key])
      walk(object['$defs'])
      walk(object['definitions'])
      if (object['patternProperties'] !== null && typeof object['patternProperties'] === 'object') walk(Object.values(object['patternProperties']))
    }
    walk(schema)
    expect([...SPEC_PROPERTIES].sort()).toEqual([...names].sort())
  })
})
