// @vitest-environment node
import { toQuestionnaire } from '@formancy/health-questionnaire'
import type { FormSchema } from '@formancy/spec'
import { describe, expect, test } from 'vitest'
import { intake, intakeContext } from '../../../scripts/validator/forms.mjs'
import { sampleOf } from './build/plugin.js'
import { attempt, questionnaireOf } from './exports.js'
import { readOut } from './read-out.js'
import { placeOf, rowsOf } from './rows.js'

/**
 * The list of fields, of the demo's form and of the corpus's intake, whose
 * fields nest, repeat and are shown by conditions; and where a refusal's
 * path leads among them.
 */
const { form } = sampleOf()
const nested = intake as unknown as FormSchema

const questionnaire = (() => {
  const made = questionnaireOf(sampleOf())
  if (made.kind !== 'made') throw new Error('the package does not make the sample’s Questionnaire')
  return made.json
})()

describe('the list of fields', () => {
  // While there is a Questionnaire, the list is what it says: a list of the
  // form's fields would agree with it only while the mapping is right (0013).
  test('is the Questionnaire’s items, by their text in the page’s language, in their order', () => {
    const rows = rowsOf(readOut(questionnaire, 'fr'), form, 'fr')
    expect(rows.map(({ key }) => key)).toEqual(form.model.fields.map(({ key }) => key))
    expect(rows[1]).toMatchObject({ key: 'specialty', depth: 0, type: 'choice', required: true, label: { text: 'Spécialité', untranslated: false } })
    expect(rows.every(({ item }) => item !== undefined)).toBe(true)
  })

  // Refused, there is no Questionnaire to read, and a list of nothing would
  // leave a refusal with no field to stand at.
  test('is the form’s own fields where there is none, by the form’s words for their types', () => {
    const rows = rowsOf(undefined, form, 'it')
    expect(rows.map(({ key }) => key)).toEqual(form.model.fields.map(({ key }) => key))
    expect(rows[1]).toMatchObject({ key: 'specialty', type: 'select', required: true, label: { text: 'Specialità', lang: 'it' }, item: undefined })
  })

  // A field in a group drawn beside its group would be asked of everybody.
  test('nests a field under the one that holds it, read from either', () => {
    const made = attempt(
      () => toQuestionnaire(nested, intakeContext as Parameters<typeof toQuestionnaire>[1]),
      ({ questionnaire: resource }) => resource,
    ).outcome
    if (made.kind !== 'made') throw new Error('the package does not make the intake’s Questionnaire')
    const items = rowsOf(readOut(made.json, 'de-CH'), nested, 'de-CH')
    const fields = rowsOf(undefined, nested, 'de-CH')
    expect(items.some(({ depth }) => depth > 0)).toBe(true)
    // The same fields at the same depths; the Questionnaire's help items are no field's.
    const known = new Set(fields.map(({ key }) => key))
    expect(items.filter(({ key }) => known.has(key)).map(({ key, depth }) => [key, depth])).toEqual(fields.map(({ key, depth }) => [key, depth]))
  })

  // A language the form lacks stands in its default one, and says so.
  test('marks a text that stands in for the page’s language with its own', () => {
    const { it: _, ...messages } = form.i18n?.messages ?? {}
    const german = { ...form, i18n: { ...form.i18n, messages } } as FormSchema
    expect(rowsOf(undefined, german, 'it')[1]?.label).toEqual({ text: 'Fachgebiet', lang: 'de-CH', untranslated: true })
  })
})

describe('where a refusal belongs', () => {
  test('is the field its path passes through, the innermost of several', () => {
    expect(placeOf('form.model.fields[1].options[0].label', form, 'questionnaire')).toEqual({ kind: 'field', key: 'specialty' })
    const at = nested.model.fields.findIndex((field) => 'fields' in field)
    const inner = (nested.model.fields[at] as { readonly fields: readonly { readonly key: string }[] }).fields[0]
    expect(placeOf(`form.model.fields[${String(at)}].fields[0].type`, nested, 'questionnaire')).toEqual({ kind: 'field', key: inner?.key })
  })

  test('is the field a rule is for, and the one an answer is to', () => {
    expect(placeOf('form.logic.rules[0].cel', form, 'questionnaire')).toEqual({ kind: 'field', key: 'interpreter_language' })
    // A rule names a field in a group by the way to its answer: its row is the field's, not the group's.
    const grouped = { ...nested, logic: { rules: [{ target: 'address.city', kind: 'visible', cel: 'consent == true' }] } } as FormSchema
    expect(placeOf('form.logic.rules[0].cel', grouped, 'questionnaire')).toEqual({ kind: 'field', key: 'city' })
    expect(placeOf('answers.question', form, 'response')).toEqual({ kind: 'field', key: 'question' })
    expect(placeOf('answers.specialty', form, 'response')).toEqual({ kind: 'field', key: 'specialty' })
  })

  // An answer to no field of the form is refused without its name, which a
  // person may have typed: there is no row to lead to.
  test('is the form where no field is named', () => {
    for (const path of ['form.specVersion', 'form', 'answers', 'form.model.fields[99].type'])
      expect(placeOf(path, form, 'questionnaire'), path).toEqual({ kind: 'form' })
  })

  test('is what the host says, or the letter, for what no form holds', () => {
    expect(placeOf('context.patient.ahvn13', form, 'document')).toEqual({ kind: 'context' })
    // The same root, of the Questionnaire's own context: what is said beside the form, which its visitor can change.
    expect(placeOf('context.base', form, 'questionnaire')).toEqual({ kind: 'details' })
    expect(placeOf('pdf.bytes', form, 'letter')).toEqual({ kind: 'letter' })
  })
})
