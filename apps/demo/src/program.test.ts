// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { afterAll, describe, expect, test } from 'vitest'
import letter from 'virtual:formancy-health-demo/letter'
import sample from 'virtual:formancy-health-demo/sample'
import { fromBase64Binary } from '@formancy/health-core'
import { open } from './examples.js'
import { questionnaireOf, type Sample } from './exports.js'
import { formText, programFiles, programOf } from './program.js'

/**
 * The program the page shows for a form, run by Node as a person would run
 * it: the file and the form beside it, as they download, and the packages
 * it imports. What it makes is held to what the page shows. A program that
 * is only read could be wrong for as long as nobody runs it.
 */
const results = fileURLToPath(new URL('../test-results/', import.meta.url))
mkdirSync(results, { recursive: true })
const folder = mkdtempSync(join(results, 'program-'))
afterAll(() => rmSync(folder, { recursive: true, force: true }))

const RUN =
  'import(process.argv[1]).then((made) => process.stdout.write(made.questionnaire), (error) => { process.stderr.write(error.message); process.exitCode = 1 })'

let runs = 0
function run({ form, questionnaireContext }: Pick<Sample, 'form' | 'questionnaireContext'>): { readonly made: string; readonly refused: string } {
  runs += 1
  const at = join(folder, String(runs))
  mkdirSync(at)
  const files = programFiles(form)
  writeFileSync(join(at, files.program), programOf(form, questionnaireContext))
  writeFileSync(join(at, files.form), formText(form))
  const { stdout, stderr } = spawnSync(process.execPath, ['--input-type=module', '-e', RUN, pathToFileURL(join(at, files.program)).href], { encoding: 'utf8' })
  return { made: stdout, refused: stderr }
}

/** What the page shows for the same: the Questionnaire, or each refusal's words. */
function shown(of: Sample): { readonly made: string; readonly refused: string } {
  const outcome = questionnaireOf(of)
  if (outcome.kind === 'failed') throw new Error('the package failed')
  return outcome.kind === 'made' ? { made: outcome.json, refused: '' } : { made: '', refused: outcome.refusals.map(({ message }) => message).join('\n') }
}

describe('the program the page shows', () => {
  // The claim the page makes of it, and the whole of what it is for.
  test('makes the Questionnaire the page shows, byte for byte', () => {
    expect(shown(sample).made).not.toBe('')
    expect(run(sample)).toEqual(shown(sample))
  })

  // Each member of what is said beside the form is in the call, or the
  // program would make another Questionnaire than the one shown: with a
  // version and without, in languages asked for and in none.
  test('says all that is said beside the form', () => {
    for (const questionnaireContext of [
      { base: 'https://praxis.example/fhir', status: 'retired' },
      { base: 'https://praxis.example/fhir', version: '12', status: 'draft', languages: ['fr', 'it'] },
      { base: 'https://praxis.example/fhir', version: 12n, status: 'active', languages: [] },
    ] satisfies Sample['questionnaireContext'][])
      expect(run({ ...sample, questionnaireContext })).toEqual(shown({ ...sample, questionnaireContext }))
  })

  // Refused in the page, a form is refused by the program: with every
  // refusal the page lists, and nothing made.
  test('refuses what the page refuses, in the same words', () => {
    const { sample: broken } = open('unmapped', sample, {
      pdf: fromBase64Binary(letter.pdfa2b, 'letter'),
      plain: fromBase64Binary(letter.plain, 'plain letter'),
    })
    expect(shown(broken).refused).not.toBe('')
    expect(run(broken)).toEqual(shown(broken))
  })

  // What a person types beside the form, and a form's id, are text in a
  // program somebody runs: a quote in one that ended the text would let the
  // rest of it run.
  test('holds what a person typed as text, whatever is in it', () => {
    for (const base of ["https://praxis.example/o'hara", "');throw/**/new/**/Error('ran');('", 'a\\', "\\'", '"', 'a\nb', '${1}', 'a\u2028b']) {
      const of = { ...sample, questionnaireContext: { base, status: 'draft' as const } }
      expect(run(of), JSON.stringify(base)).toEqual(shown(of))
    }
  })

  // By the form's id, as its Questionnaire is, where that can be a file's name.
  test('has files of the names the program imports', () => {
    expect(programFiles(sample.form)).toEqual({ program: 'questionnaire-demo-referral.mjs', form: 'form-demo-referral.json' })
    expect(programFiles({ ...sample.form, id: '../x' })).toEqual({ program: 'questionnaire-form.mjs', form: 'form-form.json' })
  })
})
