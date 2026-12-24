/**
 * The program that makes the Questionnaire shown, for a person to take
 * along beside it (0041): the form in a file of its own, the call with
 * everything that is said beside it, and the refusals thrown. It is text
 * here and run nowhere in the page; program.test.ts runs it.
 */
import type { QuestionnaireContext } from '@formancy/health-questionnaire'
import type { FormSchema } from '@formancy/spec'
import { ownFile } from './own.js'

/** The files a person takes along, by the form's id: the program, and the form it reads. */
export function programFiles(form: FormSchema): { readonly program: string; readonly form: string } {
  return { program: ownFile(form, 'questionnaire').replace(/\.json$/, '.mjs'), form: ownFile(form, 'form') }
}

/** The form as its file holds it. */
export const formText = (form: FormSchema): string => `${JSON.stringify(form, null, 2)}\n`

/** `text` as JavaScript's own text, in single quotes: JSON's escapes are JavaScript's, whatever a person typed. */
const quoted = (text: string): string => `'${JSON.stringify(text).slice(1, -1).replaceAll('\\"', '"').replaceAll("'", "\\'")}'`

/** A member of what is said beside a form, as a program says it. */
function literal(value: string | bigint | readonly string[]): string {
  if (typeof value === 'bigint') return `${String(value)}n`
  return typeof value === 'string' ? quoted(value) : `[${value.map(quoted).join(', ')}]`
}

export function programOf(form: FormSchema, context: QuestionnaireContext): string {
  const { base, version, status, languages, ...none } = context
  // A member the context comes to have is missing here until the program says it.
  none satisfies Record<string, never>
  const said = Object.entries({ base, version, status, languages }).flatMap(([name, value]) => (value === undefined ? [] : [`  ${name}: ${literal(value)},`]))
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
    "// As text: JSON.stringify would lose a number's digits.",
    'export const questionnaire = writeJson(made.questionnaire)',
    '',
  ].join('\n')
}
