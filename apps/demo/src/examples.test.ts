// @vitest-environment node
import { describe, expect, test } from 'vitest'
import { lettersOf, sampleOf } from './build/plugin.js'
import { EXAMPLES, isOnPurpose, open, type ExampleId } from './examples.js'
import { answeredOf, answeredVitalsOf, letterOf, questionnaireOf, type Outcome } from './exports.js'
import { fileOf, MAKERS, OF_REFERRAL, verdictOf, type Results } from './results.js'
import { placeOf } from './rows.js'

/**
 * What the page can open, each run through the packages as built, as the
 * page runs it: the corpus's referral and its measurements, which are made
 * whole, and the five referrals broken on purpose, each held to exactly the refusal the page says it
 * shows -- its rule, at its path, and nothing else.
 */
const sample = sampleOf()
const { PDF: plain, 'PDF/A-2b': pdf } = await lettersOf()

function resultsOf(id: ExampleId): Results {
  const opened = open(id, sample, { pdf, plain })
  const questionnaire = questionnaireOf(opened.sample)
  if (id === 'vitals') return { questionnaire, ...answeredVitalsOf(opened.sample, opened.sample.answers), document: undefined, letter: undefined }
  const answered = questionnaire.kind === 'made' ? answeredOf(opened.sample, opened.sample.answers) : undefined
  return { questionnaire, response: answered?.response, observations: undefined, document: answered?.document, letter: letterOf(opened.letter, 'data') }
}

/** What each example's verdict is, as `result: rule at path`. */
const said = (id: ExampleId): string | string[] => {
  const verdict = verdictOf(resultsOf(id))
  return verdict.kind === 'refused' ? verdict.refusals.map(({ rule, path }) => `${verdict.result}: ${rule} at ${path}`) : verdict.kind
}

describe('what the page can open', () => {
  // The page says what is wrong beside one broken on purpose, and beside no other.
  test('is told apart by whether it is broken on purpose', () => {
    expect(EXAMPLES.filter((id) => !isOnPurpose(id))).toEqual(['sample', 'vitals'])
    expect(isOnPurpose('own')).toBe(false)
  })

  // A name that promises one refusal over a package's other one -- or over
  // a resource the package made after all, a GLN's check digit put right --
  // would show a visitor a refusal that is not the one described.
  test('is the referral and the measurements, made whole, and five broken on purpose, each refused for exactly its one rule, at its path', () => {
    expect(Object.fromEntries(EXAMPLES.map((id) => [id, said(id)]))).toEqual({
      sample: 'made',
      vitals: 'made',
      version: ['questionnaire: version at form.specVersion'],
      unmapped: ['questionnaire: unmapped at form.logic.rules[0].cel'],
      ahv: ['document: check-digit at context.patient.ahvn13'],
      gln: ['document: check-digit at context.author.practitioner.gln'],
      // The plain letter declared PDF/A-2b by the producer a gate here
      // proved: the declaration is admitted, and the bytes' own metadata,
      // which says no PDF/A, refuses it (0019).
      'not-pdfa': ['letter: mismatch at pdf.bytes'],
    })
  })

  // A refusal names a path and never a value: an identifier is a person's
  // or a practice's, and the page shows every message as it stands.
  test('says no digit of the identifiers it refuses', () => {
    const messages = EXAMPLES.flatMap((id) => {
      const verdict = verdictOf(resultsOf(id))
      return verdict.kind === 'refused' ? verdict.refusals.map(({ message }) => message) : []
    })
    expect(messages).toHaveLength(5)
    expect(messages.filter((message) => /\d{6}/.test(message))).toEqual([])
  })

  // Where the page leads a visitor: to the rule's field, and, for what no
  // field is about, to the form, the referral or the letter.
  test('has its refusal placed at the field it is about, or at what is none', () => {
    const places = Object.fromEntries(
      EXAMPLES.flatMap((id) => {
        const verdict = verdictOf(resultsOf(id))
        return verdict.kind === 'refused' ? [[id, placeOf(verdict.refusals[0]?.path ?? '', open(id, sample, { pdf, plain }).sample.form, verdict.result)]] : []
      }),
    )
    expect(places).toEqual({
      version: { kind: 'form' },
      unmapped: { kind: 'field', key: 'interpreter_language' },
      ahv: { kind: 'context' },
      gln: { kind: 'context' },
      'not-pdfa': { kind: 'letter' },
    })
  })

  // One example broken by a change of the referral itself would break every
  // one opened after it.
  test('leaves the referral it is made of as it was', () => {
    const before = JSON.stringify(sample)
    for (const id of EXAMPLES) open(id, sample, { pdf, plain })
    expect(JSON.stringify(sample)).toBe(before)
  })
})

describe('the verdict', () => {
  const made: Outcome = { kind: 'made', json: '{}' }
  const refused = (path: string): Outcome => ({ kind: 'refused', refusals: [{ rule: 'required', path, message: path }] as never })
  const all: Results = { questionnaire: made, response: made, observations: undefined, document: made, letter: made }

  // A document not made since its answers were refused is no second thing
  // wrong, and the letter, which no answer touches, is not what to mend first.
  test('is of the first result that is not made, in the order they are made', () => {
    expect(verdictOf(all)).toEqual({ kind: 'made' })
    expect(verdictOf({ ...all, response: refused('answers.a'), document: undefined, letter: refused('pdf.bytes') })).toMatchObject({
      kind: 'refused',
      result: 'response',
    })
    expect(verdictOf({ questionnaire: refused('form'), response: undefined, observations: undefined, document: undefined, letter: made })).toMatchObject({
      result: 'questionnaire',
    })
    expect(verdictOf({ ...all, observations: refused('answers.a') as Exclude<Outcome, { kind: 'made' }> })).toMatchObject({ result: 'observations' })
  })

  // A package that threw refused nothing, and saying it did would name a rule nobody stated.
  test('says a package that threw failed', () => {
    expect(verdictOf({ ...all, document: { kind: 'failed' } })).toEqual({ kind: 'failed', result: 'document' })
  })

  // Who refuses is said beside it: a package named for another's refusal
  // would send a reader to the wrong record; and a file under another
  // result's name would be saved over it.
  test('stands over results each with its maker and a file of its own', () => {
    expect(MAKERS).toEqual({
      questionnaire: '@formancy/health-questionnaire',
      response: '@formancy/health-questionnaire',
      observations: '@formancy/health-questionnaire',
      document: '@formancy/health-ch',
      letter: '@formancy/health-document',
    })
    const files = [...OF_REFERRAL.map((id) => fileOf(id, 'data')), fileOf('letter', 'binary')]
    expect(new Set(files).size).toBe(5)
  })
})
