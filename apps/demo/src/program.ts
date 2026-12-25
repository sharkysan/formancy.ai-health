/**
 * The program that makes the Questionnaire shown, for a person to take
 * along beside it (0041): the form in a file of its own, the call with
 * everything that is said beside it, the refusals thrown, and the resource
 * printed. It is text here and run nowhere in the page; program.test.ts runs
 * it.
 */
import type { QuestionnaireContext } from '@formancy/health-questionnaire'
import type { FormSchema } from '@formancy/spec'
import { fileName, ownFile } from './own.js'

/** The form as its file holds it. */
export const formText = (form: FormSchema): string => `${JSON.stringify(form, null, 2)}\n`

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

export function programOf(form: FormSchema, context: QuestionnaireContext): string {
  const { base, version, status, languages, observations, ...none } = context
  // A member the context comes to have is missing here until the program says it.
  none satisfies Record<string, never>
  const said = Object.entries({ base, version, status, languages, observations }).flatMap(([name, value]) =>
    value === undefined ? [] : [`  ${name}: ${literal(value, 1)},`],
  )
  return [
    "import { writeJson } from '@formancy/health-core'",
    "import { toQuestionnaire } from '@formancy/health-questionnaire'",
    `import form from './${programFiles(form).form}' with { type: 'json' }`,
    '',
    'const made = toQuestionnaire(form, {',
    ...said,
    '})',
    '',
    '// Refused whole: each message names a rule and a place.',
    'if (!made.ok) {',
    '  const messages = made.refusals.map(({ message }) => message)',
    "  throw new Error(messages.join('\\n'))",
    '}',
    '',
    "// Not JSON.stringify, which would lose a number's digits.",
    'console.log(writeJson(made.questionnaire))',
    '',
  ].join('\n')
}
