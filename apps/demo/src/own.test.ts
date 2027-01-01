// @vitest-environment node
import { describe, expect, test, vi } from 'vitest'
import { intake } from '../../../scripts/validator/forms.mjs'
import { sampleOf } from './build/plugin.js'
import { answeredOwnOf, questionnaireOf, type Outcome } from './exports.js'
import { DEEPEST, firstContext, LARGEST, MOST, nextContext, ownFile, ownSample, PARTS, readForm, WORDED } from './own.js'
import { rowsOf } from './rows.js'

/** A form of a visitor's own, read and run through the packages as the page runs it. */
const sample = sampleOf()
const text = JSON.stringify(sample.form)
const own = (form: unknown = sample.form) => ownSample(sample, form as typeof sample.form, firstContext(form as typeof sample.form))

const made = (outcome: Outcome): Record<string, unknown> => {
  if (outcome.kind !== 'made') throw new Error(`the package made nothing: ${JSON.stringify(outcome)}`)
  return JSON.parse(outcome.json) as Record<string, unknown>
}

describe('a form read', () => {
  // What a person drops on the page is any file they have: said to be no
  // form, and why, before anything of the page is built on it.
  test('is the form the text holds, or why there is none', () => {
    expect(readForm(text)).toEqual({ ok: true, form: sample.form })
    expect(readForm('{"specVersion":')).toEqual({ ok: false, why: 'json' })
    for (const other of ['null', '[]', '"model"', '7', '{}', '{"model":null}', '{"model":[]}', '{"resourceType":"Questionnaire","item":[]}'])
      expect(readForm(other), other).toEqual({ ok: false, why: 'form' })
  })

  // Both bounds are there for a file nobody meant: past them the page would
  // stand still, or a walk down its groups would run out of stack.
  test('is refused past the largest and the deepest the page takes, brackets in a string not counted', () => {
    expect(readForm(' '.repeat(LARGEST) + text)).toEqual({ ok: false, why: 'long' })
    const nested = (deep: number) => `{"model":{"fields":${'['.repeat(deep)}${']'.repeat(deep)}}}`
    expect(readForm(nested(DEEPEST + 1))).toEqual({ ok: false, why: 'long' })
    expect(readForm(nested(DEEPEST - 2)).ok).toBe(true)
    expect(readForm(`{"model":{"fields":[]},"title":"${'[{'.repeat(DEEPEST)}\\"["}`).ok).toBe(true)
  })

  // Parsed first, a text past the depth or the parts the page takes is
  // built by JSON.parse; where that throws a RangeError, readForm says it
  // is no JSON, or the throw leaves readForm and the page's fallback
  // stands. The letters stay bounded first: a text longer than that is
  // refused without counting its brackets.
  test('is refused as too deep or of too many parts before JSON.parse builds it, not by a RangeError', () => {
    const parse = vi.spyOn(JSON, 'parse').mockImplementation(() => {
      throw new RangeError('Maximum call stack size exceeded')
    })
    try {
      const nested = (deep: number) => `{"model":{"fields":${'['.repeat(deep)}${']'.repeat(deep)}}}`
      expect(readForm(nested(DEEPEST + 1))).toEqual({ ok: false, why: 'long' })
      const options = `{"model":{"fields":[{"options":[${'{},'.repeat(PARTS - 5)}{}]}]}}`
      expect(readForm(options)).toEqual({ ok: false, why: 'long' })
      expect(readForm(' '.repeat(LARGEST) + text)).toEqual({ ok: false, why: 'long' })
    } finally {
      parse.mockRestore()
    }
  })

  // formancy's validator goes through every field for each it does not know
  // the type of, and the list draws a row for each: the letters alone do not
  // bound how long the page stands still.
  test('is refused past the most fields the page takes, those in groups counted, whatever they are', () => {
    const flat = (count: number) => JSON.stringify({ model: { fields: Array.from({ length: count }, () => 1) } })
    expect(readForm(flat(MOST)).ok).toBe(true)
    expect(readForm(flat(MOST + 1))).toEqual({ ok: false, why: 'long' })
    const grouped = JSON.stringify({ model: { fields: [{ fields: Array.from({ length: MOST }, () => 1) }] } })
    expect(readForm(grouped)).toEqual({ ok: false, why: 'long' })
  })

  // So does whatever else a form holds thousands of, broken: options, rules.
  test('is refused past the most parts the page takes, of whatever kind', () => {
    const options = (count: number) => `{"model":{"fields":[{"options":[${'{},'.repeat(count)}{}]}]}}`
    // Five parts stand around the options, and one ends them.
    expect(readForm(options(PARTS - 6)).ok).toBe(true)
    expect(readForm(options(PARTS - 5))).toEqual({ ok: false, why: 'long' })
  })

  // A text is some fifteen lines of the Questionnaire in each language: a list
  // of a few thousand options in twenty languages is a short form and an
  // endless resource.
  test('is refused past the most texts the page takes in all its languages together', () => {
    const texts = (count: number, languages: number) =>
      JSON.stringify({
        i18n: { messages: Object.fromEntries(Array.from({ length: languages }, (_, at) => [`l${String(at)}`, {}])) },
        model: { fields: [{ options: Array.from({ length: count }, () => ({ label: { $t: 'a' } })) }] },
      })
    expect(readForm(texts(WORDED / 10, 10)).ok).toBe(true)
    expect(readForm(texts(WORDED / 10 + 1, 10))).toEqual({ ok: false, why: 'long' })
    expect(readForm(texts(WORDED / 10 + 1, 1)).ok).toBe(true)
  })

  // JSON copied out of a program's text, its quotes escaped, has no string
  // that ends: a scan that looks for the end from each of them stood still
  // for half a minute.
  test('is said to be no JSON at once, however long it is and whatever its quotes', () => {
    const escaped = JSON.stringify(text.repeat(Math.ceil(LARGEST / text.length))).slice(1, LARGEST)
    const before = performance.now()
    expect(readForm(escaped)).toEqual({ ok: false, why: 'json' })
    expect(performance.now() - before).toBeLessThan(1_000)
  })
})

describe('what the page says of it at first', () => {
  // The languages the form has texts in are asked for, so that a text
  // missing in one is found; nothing else is known of the form, and a
  // version or an address made up would be a claim nobody made.
  test('is a draft under a name reserved for examples, with no version, in every language the form has texts in', () => {
    expect(firstContext(sample.form)).toEqual({ base: 'https://forms.example.org/fhir', status: 'draft', languages: ['fr', 'it', 'en'] })
    expect(firstContext({ ...sample.form, i18n: undefined } as unknown as typeof sample.form)).toEqual({
      base: 'https://forms.example.org/fhir',
      status: 'draft',
    })
    expect(firstContext({ model: {}, i18n: { messages: 3 } } as unknown as typeof sample.form).languages).toBeUndefined()
  })

  // A form changed in an editor and opened again is the same form: what its
  // visitor said of it stands, or they would say it again for every change.
  // A language the new version has texts in is asked for all the same, and
  // one its visitor asked for of their own stays.
  test('is kept for the same form opened again, its languages the new version’s unless they were changed', () => {
    const form = sample.form
    const more = { ...form, i18n: { ...form.i18n, messages: { ...form.i18n?.messages, rm: {} } } } as typeof form
    const said = { base: 'https://praxis.example/fhir', version: '3', status: 'active' as const }
    const before = (languages: readonly string[]) => ({ form, questionnaireContext: { ...said, languages } })
    expect(nextContext(more, before(['fr', 'it', 'en']))).toEqual({ ...said, languages: ['fr', 'it', 'en', 'rm'] })
    expect(nextContext(more, before(['fr']))).toEqual({ ...said, languages: ['fr'] })
    expect(nextContext({ ...more, id: 'another' }, before(['fr']))).toEqual(firstContext(more))
    expect(nextContext(form, undefined)).toEqual(firstContext(form))
  })

  // The synthetic referral's patient and practitioner are not whoever
  // answered this form, and its answers are not CH ORF's to claim.
  test('makes a response that names no patient and claims no profile', () => {
    const { response } = answeredOwnOf(own(), sample.answers)
    // Not SDC's profile either, which asks for whom the answers are about.
    expect(Object.keys(made(response))).toEqual(['resourceType', 'questionnaire', 'status', 'authored', 'item'])
  })
})

describe('answers to it', () => {
  // A form just opened has no answers: refused for each it requires, it
  // would look broken before anybody touched it.
  test('are in progress while a required one is missing, counted, and complete once none is', () => {
    const empty = answeredOwnOf(own(), {})
    expect(made(empty.response).status).toBe('in-progress')
    expect(empty.missing).toBe(2)
    const full = answeredOwnOf(own(), sample.answers)
    expect(made(full.response).status).toBe('completed')
    expect(full.missing).toBe(0)
  })

  // Anything else wrong with an answer is refused, missing ones beside it or not.
  test('are refused for anything else that is wrong', () => {
    const { response, missing } = answeredOwnOf(own(), { specialty: 'none of them' })
    expect(response.kind === 'refused' ? response.refusals.map(({ rule }) => rule).toSorted() : response.kind).toEqual(['option', 'required'])
    expect(missing).toBe(0)
  })
})

describe('a file of it', () => {
  // An id is the form's to give, and may be anything: a name with a slash or a colon in it is no file's.
  test('is named by the form’s id, or by none where that is no name for a file', () => {
    expect(ownFile(sample.form, 'questionnaire')).toBe('questionnaire-demo-referral.json')
    expect(ownFile(sample.form, 'response')).toBe('questionnaireresponse-demo-referral.json')
    for (const id of ['../a', 'a b', '', 'x'.repeat(65), 7, undefined])
      expect(ownFile({ ...sample.form, id } as never, 'questionnaire')).toBe('questionnaire-form.json')
  })
})

describe('a form that is broken', () => {
  // formancy refuses each, and the page must stand all the same: the
  // refusal and its place are what the person came for.
  test('has rows for what of it can be read, each with a name of its own', () => {
    const rows = (fields: unknown) =>
      rowsOf(undefined, { ...sample.form, model: { fields } } as never, 'en').map(({ key, name, type, depth }) => [key, name, type, depth])
    for (const none of [undefined, null, 'x', {}, 7]) expect(rows(none), JSON.stringify(none)).toEqual([])
    expect(rows([null, 'x', { key: 'a', type: 'text' }, { key: 'a', type: 'text' }, { type: 'text' }, { key: 7 }])).toEqual([
      ['model.fields[0]', undefined, '', 0],
      ['model.fields[1]', undefined, '', 0],
      ['a', 'a', 'text', 0],
      ['model.fields[3]', 'a', 'text', 0],
      ['model.fields[4]', undefined, 'text', 0],
      ['model.fields[5]', undefined, '', 0],
    ])
    expect(rowsOf(undefined, null as never, 'en')).toEqual([])
    // What nests, nests here: the intake is whole, and read the same way.
    expect(new Set(rowsOf(undefined, intake as never, 'en').map(({ depth }) => depth))).toEqual(new Set([0, 1, 2]))
  })

  test('is refused by the package, and never throws', () => {
    for (const broken of [{ model: {} }, { ...sample.form, model: { fields: [null] } }, { ...sample.form, logic: { rules: 'x' } }, { ...sample.form, i18n: 7 }])
      expect(questionnaireOf(own(broken)).kind, JSON.stringify(broken).slice(0, 60)).toBe('refused')
  })
})
