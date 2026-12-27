// @vitest-environment node
import { SPEC_VERSIONS_MAPPED } from '@formancy/health-questionnaire'
import { describe, expect, test } from 'vitest'
import { meaningOf } from './why.js'
import { WORDS } from './words/index.js'

/**
 * What a refusal means and what to do about it, by its rule and by where it
 * is (0050), for the ways the examples do not reach: the same rule asks for
 * something else of an answer, of a form and of what is said beside it.
 */
const en = WORDS.en
const of = (rule: string, path: string, { language, named = false }: { readonly language?: string; readonly named?: boolean } = {}) =>
  meaningOf({ rule: rule as never, path, language }, named, en)

describe('what a refusal means', () => {
  // "Write a year of four digits" to somebody whose base has a space in it
  // sends them looking in the answers.
  test('says of how something is written what to do where it is written', () => {
    expect(of('grammar', 'answers.available_from')).toEqual({ why: en.why.grammar, todo: en.todo.grammar })
    expect(of('grammar', 'context.base')).toEqual({ why: en.why.grammar, todo: en.wrongDetail })
    expect(of('grammar', 'form.model.fields[0].key')).toEqual({ why: en.why.grammar, todo: en.todo.invalid })
  })

  // A static text without a label lacks it in every language: asking for
  // fewer languages would change nothing.
  test('names the language a text is missing in, and leaves the languages alone where it is missing in none', () => {
    expect(of('missing', 'form.model.fields[0].label', { language: 'fr' })).toEqual({ why: en.missingIn('fr'), todo: en.todo.missing })
    expect(of('missing', 'form.model.fields[0].label')).toEqual({ why: en.why.missing, todo: en.todo.invalid })
  })

  // Said to be of the field, a rule sends a developer to a field with nothing wrong with it.
  test('is said of a rule of the form as of a rule, and of a field’s own as of the field', () => {
    expect(of('unmapped', 'form.logic.rules[0].cel')).toEqual(en.formRule)
    expect(of('unmapped', 'form.model.fields[3].type')).toEqual({ why: en.why.unmapped, todo: en.todo.unmapped })
  })

  // Typed here, the versions would still say 7 in the release that reads 8.
  test('names the versions the package reads, the first and the last', () => {
    expect(of('version', 'form.specVersion')).toEqual({
      why: en.why.version,
      todo: en.todo.version(SPEC_VERSIONS_MAPPED[0], String(SPEC_VERSIONS_MAPPED.at(-1))),
    })
  })

  // Another number with a check digit is neither of the two the page names.
  test('says whose check digit is wrong where it knows, and that one is where it does not', () => {
    const todo = en.todo['check-digit']
    expect(of('check-digit', 'context.patient.ahvn13')).toEqual({ why: en.wrongDigit.ahvn13, todo })
    expect(of('check-digit', 'context.author.organization.gln')).toEqual({ why: en.wrongDigit.gln, todo })
    expect(of('check-digit', 'context.patient.other')).toEqual({ why: en.why['check-digit'], todo })
  })

  // A rule named like a member every object has is no rule the page has words for.
  test('sends the reader of a rule the page has no words for to the package’s own', () => {
    for (const rule of ['calendar', 'toString']) expect(of(rule, 'form.model.fields[0].default')).toEqual({ why: en.why.other, todo: en.todo.other })
  })

  // What is missing of an observation says itself what to do; a second sentence would say it again.
  test('has nothing to add where what is wrong says what to do', () => {
    expect(of('absent', 'context.observations.weight.unit')).toEqual({ why: en.naming.needs.unit })
    expect(of('unmapped', 'form.model.fields[4].default', { named: true })).toEqual({ why: en.observations.cannot.default })
  })
})
