/**
 * The program that makes the Questionnaire shown, for a person to take
 * along beside it (0041): the form in a file of its own, the call with
 * everything that is said beside it, the refusals thrown, and the resource
 * printed; and of the measurements their Observations too, of the example's
 * answers (0047), or of a form of the visitor's own, whose answers stand in a
 * file beside it (0048): the program itself holds nothing of what was typed.
 * It is text here and run nowhere in the page; program.test.ts runs it.
 */
import type { QuestionnaireContext } from '@formancy/health-questionnaire'
import type { FormSchema } from '@formancy/spec'
import type { Opened } from './examples.js'
import type { Filled } from './exports.js'
import { answersFile, fileName, ownFile } from './own.js'

/** The form as its file holds it. */
export const formText = (form: FormSchema): string => `${JSON.stringify(form, null, 2)}\n`

/** The answers as their file holds them, for the program of a form of the visitor's own. */
export const answersText = (answers: unknown): string => `${JSON.stringify(answers, null, 2)}\n`

/** What a program goes on to take Observations out of: a form filled in, its answers in the program, or beside it where they are a visitor's own. */
export interface Taken {
  readonly of: Filled
  readonly answers: 'inside' | 'beside'
}

/** What the program of `opened` goes on to; undefined where nothing of it is said to be an observation. */
export function takenOf({ id, sample }: Opened): Taken | undefined {
  if (sample.questionnaireContext.observations === undefined) return undefined
  return { of: sample, answers: id === 'own' ? 'beside' : 'inside' }
}

/** Four letters that are others for another text, but for one time in more than a million: FNV-1a's 32 bits. No secret, and none is kept with it. */
function markOf(text: string): string {
  let mark = 0x811c9dc5
  for (let at = 0; at < text.length; at += 1) mark = Math.imul(mark ^ text.charCodeAt(at), 0x01000193) >>> 0
  return (mark % 36 ** 4).toString(36).padStart(4, '0')
}

/**
 * The files a person takes along: the program, and the form it reads. The
 * form's name says which version of it this is, since a browser saves a
 * second file of one name under another: the program would then read the
 * first, and make the Questionnaire of the version before.
 */
export function programFiles(form: FormSchema): { readonly program: string; readonly form: string } {
  return { program: ownFile(form, 'questionnaire').replace(/\.json$/, '.mjs'), form: `${fileName(form)}-${markOf(formText(form))}.json` }
}

/** `text` as JavaScript's own text, in single quotes: JSON's escapes are JavaScript's, whatever a person typed. */
const quoted = (text: string): string => `'${JSON.stringify(text).slice(1, -1).replaceAll('\\"', '"').replaceAll("'", "\\'")}'`

/** The letters of a line past which what it holds goes on lines of its own. */
const WIDE = 100

/**
 * A member of what is said beside a form, as a program says it, `inside` how
 * many others: a name is a text too, since a field's key may be no name of
 * JavaScript's. On one line where it fits, and else a line for each it holds.
 */
function literal(value: unknown, inside: number): string {
  if (typeof value === 'bigint') return `${String(value)}n`
  if (typeof value === 'string') return quoted(value)
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  const list = Array.isArray(value)
  const held = list
    ? value.map((each) => literal(each, inside + 1))
    : Object.entries(value as object).flatMap(([name, each]) =>
        each === undefined ? [] : [`${/^[a-z]\w*$/i.test(name) ? name : quoted(name)}: ${literal(each, inside + 1)}`],
      )
  const line = list ? `[${held.join(', ')}]` : `{ ${held.join(', ')} }`
  if (line.length <= WIDE && !line.includes('\n')) return line
  const [open, close] = list ? ['[', ']'] : ['{', '}']
  return [open, ...held.map((each) => `${'  '.repeat(inside + 1)}${each},`), `${'  '.repeat(inside)}${close}`].join('\n')
}

/** The refusals of `made` thrown, each on a line of its own. */
const thrown = (made: string): readonly string[] => [
  `if (!${made}.ok) {`,
  `  const messages = ${made}.refusals.map(({ message }) => message)`,
  "  throw new Error(messages.join('\\n'))",
  '}',
]

/** What is said beside a form, a member a line. */
function saidOf(context: QuestionnaireContext): readonly string[] {
  const { base, version, status, languages, observations, ...none } = context
  // A member the context comes to have is missing here until the program says it.
  none satisfies Record<string, never>
  return Object.entries({ base, version, status, languages, observations }).flatMap(([name, value]) =>
    value === undefined ? [] : [`  ${name}: ${literal(value, 1)},`],
  )
}

const imports = (form: FormSchema, made: string, beside: readonly string[] = []): readonly string[] => [
  "import { writeJson } from '@formancy/health-core'",
  `import { ${made} } from '@formancy/health-questionnaire'`,
  `import form from './${programFiles(form).form}' with { type: 'json' }`,
  ...beside,
  '',
]

/** The program that makes the Questionnaire of `form`; and the Observations of what is `taken` too (0047, 0048). */
export function programOf(form: FormSchema, context: QuestionnaireContext, taken?: Taken): string {
  const questionnaire = [
    '// Refused whole: each message names a rule and a place.',
    ...thrown('made'),
    '',
    "// Not JSON.stringify, which would lose a number's digits.",
    'console.log(writeJson(made.questionnaire))',
    '',
  ]
  if (taken === undefined)
    return [...imports(form, 'toQuestionnaire'), 'const made = toQuestionnaire(form, {', ...saidOf(context), '})', '', ...questionnaire].join('\n')
  const { of, answers } = taken
  const { status, authored, subject, author } = of.responseContext
  const beside = answers === 'beside'
  return [
    ...imports(form, 'toObservations, toQuestionnaire', beside ? [`import answers from './${answersFile(form)}' with { type: 'json' }`] : []),
    '// Yours to say, since no form holds it: which fields are observations,',
    '// by which code, and the unit each number is asked for in.',
    'const questionnaire = {',
    ...saidOf(context),
    '}',
    'const made = toQuestionnaire(form, questionnaire)',
    '',
    ...questionnaire,
    ...(beside
      ? ['// The answers are what somebody submitted: here the file beside this one.']
      : ["// The example's answers; in your application, what somebody submitted.", `const answers = ${literal(of.answers, 0)}`, '']),
    '// Whose they are, who wrote them down, and when: your application knows.',
    'const response = {',
    '  questionnaire,',
    ...Object.entries({ status, authored, subject, author }).flatMap(([name, value]) => (value === undefined ? [] : [`  ${name}: ${literal(value, 1)},`])),
    '}',
    `const taken = toObservations(form, answers, response, ${literal({ reference: of.names.response }, 0)})`,
    '',
    ...thrown('taken'),
    '',
    '// One for each measurement answered.',
    'for (const { observation } of taken.observations) console.log(writeJson(observation))',
    '',
  ].join('\n')
}
