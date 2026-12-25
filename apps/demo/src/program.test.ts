// @vitest-environment node
import { execFile } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, test } from 'vitest'
import letter from 'virtual:formancy-health-demo/letter'
import sample from 'virtual:formancy-health-demo/sample'
import { fromBase64Binary } from '@formancy/health-core'
import { open } from './examples.js'
import { answeredOwnOf, answeredVitalsOf, questionnaireOf, type Filled, type Sample } from './exports.js'
import { answersFile, ownSample } from './own.js'
import { answersText, formText, programFiles, programOf, type Taken } from './program.js'
import { LANGUAGES, WORDS } from './words/index.js'
import manifest from '../../../package.json' with { type: 'json' }

/**
 * The program the page shows for a form, run by Node as a person would run
 * it, with `node` and its name: the file and the form beside it, as they
 * download, and the packages it imports. What it prints is held to what the
 * page shows. A program that
 * is only read could be wrong for as long as nobody runs it.
 */
const results = fileURLToPath(new URL('../test-results/', import.meta.url))
mkdirSync(results, { recursive: true })
const folder = mkdtempSync(join(results, 'program-'))
afterAll(() => rmSync(folder, { recursive: true, force: true }))

let runs = 0
async function run(
  { form, questionnaireContext }: Pick<Sample, 'form' | 'questionnaireContext'>,
  measured?: Filled,
  answers: Taken['answers'] = 'inside',
): Promise<{ readonly made: string; readonly refused: string }> {
  runs += 1
  const at = join(folder, String(runs))
  mkdirSync(at)
  const files = programFiles(form)
  writeFileSync(join(at, files.program), programOf(form, questionnaireContext, measured && { of: measured, answers }))
  if (measured !== undefined && answers === 'beside') writeFileSync(join(at, answersFile(form)), answersText(measured.answers))
  writeFileSync(join(at, files.form), formText(form))
  // One that throws ends in an error, which is not this one's: what it said is.
  const { stdout, stderr } = await new Promise<{ readonly stdout: string; readonly stderr: string }>((said) => {
    execFile(process.execPath, [files.program], { cwd: at }, (_error, stdout, stderr) => said({ stdout, stderr }))
  })
  // Node says an error a program does not catch with where it was thrown, before it and after, and on Windows with Windows' ends of lines.
  return { made: stdout, refused: /^Error: ([^]*?)\n {4}at /m.exec(stderr.replaceAll('\r\n', '\n'))?.[1] ?? stderr }
}

/** What the page shows for the same, as a terminal has it: the Questionnaire and the end of its line, or each refusal's words. */
function shown(of: Sample): { readonly made: string; readonly refused: string } {
  const outcome = questionnaireOf(of)
  if (outcome.kind === 'failed') throw new Error('the package failed')
  return outcome.kind === 'made' ? { made: `${outcome.json}\n`, refused: '' } : { made: '', refused: outcome.refusals.map(({ message }) => message).join('\n') }
}

// Each run is a Node of its own, which takes a second and more where the machine has other work.
describe('the program the page shows', { timeout: 30_000 }, () => {
  // The claim the page makes of it, and the whole of what it is for.
  test('makes the Questionnaire the page shows, byte for byte', async () => {
    expect(shown(sample).made).not.toBe('')
    expect(await run(sample)).toEqual(shown(sample))
  })

  // Each member of what is said beside the form is in the call, or the
  // program would make another Questionnaire than the one shown: with a
  // version and without, in languages asked for and in none.
  test('says all that is said beside the form', async () => {
    for (const questionnaireContext of [
      { base: 'https://praxis.example/fhir', status: 'retired' },
      { base: 'https://praxis.example/fhir', version: '12', status: 'draft', languages: ['fr', 'it'] },
      { base: 'https://praxis.example/fhir', version: 12n, status: 'active', languages: [] },
      {
        base: 'https://praxis.example/fhir',
        status: 'draft',
        observations: { question: { code: [{ system: 'https://praxis.example/codes', code: 'q', display: "The patient's" }], category: 'survey' } },
      },
    ] satisfies Sample['questionnaireContext'][])
      expect(await run({ ...sample, questionnaireContext })).toEqual(shown({ ...sample, questionnaireContext }))
  })

  // The page shows an Observation, and this is how a developer comes to one:
  // which call makes it, of what, and what is theirs to say. Of the example's
  // answers, which are nobody's, and as the page shows them, byte for byte.
  test('makes of the measurements their Questionnaire and each Observation the page shows', async () => {
    const { vitals } = sample
    const { observations } = answeredVitalsOf(vitals, vitals.answers)
    if (observations?.kind !== 'made') throw new Error('the page makes no Observations of its measurements')
    const lines = [...observations.of.values()].flat()
    expect(lines).toHaveLength(3)
    expect(await run(vitals, vitals)).toEqual({ made: `${[shown({ ...sample, ...vitals }).made, ...lines].join('\n').replace('\n\n', '\n')}\n`, refused: '' })
    const program = programOf(vitals.form, vitals.questionnaireContext, { of: vitals, answers: 'inside' })
    expect(Math.max(...program.split('\n').map(({ length }) => length))).toBeLessThanOrEqual(120)
    // And refuses what the package refuses of them.
    const { weight: _, ...unweighed } = vitals.answers
    expect((await run(vitals, { ...vitals, answers: unweighed })).refused).toMatch(/^answers\.weight: its item is required/)
  })

  // Of a form of the visitor's own the program makes what the page shows, of
  // the answers they gave, and holds none of them: it is code somebody keeps,
  // and an answer in it might be a person's.
  test('makes of a visitor’s own form each Observation the page shows, of the answers beside it, and holds none of them', async () => {
    const { vitals } = sample
    const mine = { ...ownSample(sample, vitals.form, vitals.questionnaireContext), answers: { ...vitals.answers, weight: 81.25, remark: 'nur hier getippt' } }
    const { observations } = answeredOwnOf(mine, mine.answers)
    if (observations?.kind !== 'made') throw new Error('the page makes no Observations of the form')
    const lines = [...observations.of.values()].flat()
    expect(lines).toHaveLength(3)
    expect(lines.join('')).toContain('81.25')
    expect(await run(mine, mine, 'beside')).toEqual({ made: `${[shown(mine).made.trimEnd(), ...lines].join('\n')}\n`, refused: '' })
    const program = programOf(mine.form, mine.questionnaireContext, { of: mine, answers: 'beside' })
    expect(program).not.toMatch(/81\.25|nur hier getippt/)
    expect(program).toContain(`'./${answersFile(mine.form)}'`)
    // While a required answer is missing the page makes none, and the program says why.
    const { weight: _, ...unweighed } = mine.answers
    const unfinished = answeredOwnOf(mine, unweighed)
    expect([unfinished.missing, unfinished.observations]).toEqual([1, undefined])
    expect((await run(mine, { ...mine, answers: unweighed }, 'beside')).refused).toMatch(/^answers\.weight: its item is required/)
  })

  // Refused in the page, a form is refused by the program: with every
  // refusal the page lists, and nothing made.
  test('refuses what the page refuses, in the same words', async () => {
    const { sample: broken } = open('unmapped', sample, {
      pdf: fromBase64Binary(letter.pdfa2b, 'letter'),
      plain: fromBase64Binary(letter.plain, 'plain letter'),
    })
    expect(shown(broken).refused).not.toBe('')
    expect(await run(broken)).toEqual(shown(broken))
    // More than one, each on a line of its own: the first alone would send a person round once for each.
    const mark = (key: string) => ({ key, type: 'signature' as const, label: key })
    const twice = { ...sample, form: { ...sample.form, model: { fields: [...sample.form.model.fields, mark('one'), mark('two')] } } }
    expect(shown(twice).refused.split('\n')).toHaveLength(2)
    expect(await run(twice)).toEqual(shown(twice))
  })

  // What a person types beside the form, and a form's id, are text in a
  // program somebody runs: a quote in one that ended the text would let the
  // rest of it run.
  test('holds what a person typed as text, whatever is in it', async () => {
    const typed = ["https://praxis.example/o'hara", "');throw/**/new/**/Error('ran');('", 'a\\', "\\'", '"', 'a\nb', '${1}', 'a\u2028b']
    await Promise.all(
      typed.map(async (base) => {
        const of = { ...sample, questionnaireContext: { base, status: 'draft' as const } }
        expect(await run(of), JSON.stringify(base)).toEqual(shown(of))
      }),
    )
  })

  // By the form's id where that can be a file's name, and by what is in it:
  // a browser saves a second file of one name under another, and the program
  // would go on reading the first, which is the version before.
  test('imports the form by a name no other version of it has', () => {
    const { form } = sample
    const named = programFiles(form)
    expect(named.program).toBe('questionnaire-demo-referral.mjs')
    expect(named.form).toMatch(/^demo-referral-[0-9a-z]{4}\.json$/)
    expect(programFiles(structuredClone(form))).toEqual(named)
    const [first, ...rest] = form.model.fields
    const others = [
      { ...form, title: 'x' },
      { ...form, model: { fields: rest } },
      { ...form, model: { fields: [...rest, ...(first === undefined ? [] : [first])] } },
    ]
    expect(new Set([form, ...others].map((each) => programFiles(each).form)).size).toBe(4)
    for (const each of others) expect(programOf(each, sample.questionnaireContext)).toContain(`'./${programFiles(each).form}'`)
    expect(programFiles({ ...form, id: '../x' })).toEqual({
      program: 'questionnaire-form.mjs',
      form: expect.stringMatching(/^form-[0-9a-z]{4}\.json$/) as string,
    })
  })

  // The two costs the record names: it makes the Questionnaire alone, and
  // says of no package which release it is.
  test('imports the two packages that make a Questionnaire, and names no release', () => {
    const program = programOf(sample.form, sample.questionnaireContext)
    expect([...program.matchAll(/ from '([^']+)'/g)].map(([, from]) => from)).toEqual([
      '@formancy/health-core',
      '@formancy/health-questionnaire',
      `./${programFiles(sample.form).form}`,
    ])
    expect(program).not.toMatch(/\d+\.\d+/)
  })

  // An older Node cannot read the import of a JSON file, and says so of a
  // line that has nothing wrong.
  test('is said to need the Node the packages are tested under, in each language', () => {
    const major = /(\d+)/.exec(manifest.engines.node)?.[1] ?? 'none'
    for (const language of LANGUAGES)
      for (const said of [WORDS[language].program.intro, WORDS[language].program.measured, WORDS[language].program.own])
        expect(said, language).toContain(`Node ${major}`)
  })
})
