/**
 * A form of a visitor's own (0039): the text of it read, what the page says
 * of it that the form does not say itself, and the names of its files.
 * Everything of it is untrusted: a file may be anything, and what it holds
 * is formancy's packages' to judge, not the page's.
 */
import type { QuestionnaireContext, ResponseContext } from '@formancy/health-questionnaire'
import type { FormSchema } from '@formancy/spec'
import type { Sample } from './exports.js'

/**
 * The letters of a form the page takes at most, for as long as the page
 * stands still over them. Measured on 24 December 2026 in Chromium
 * 160.0.8195.19 on Windows 11, from the press to the page drawn: one field of
 * 7,000 options, 235,893 letters, opened in 2.7 s, and 4,350 plain fields in
 * 493,749 letters in 10.7 s.
 */
export const LARGEST = 250_000

/** How many brackets may stand open at once in it: a hundred groups, each in the one before. */
export const DEEPEST = 200

/**
 * The fields of a form the page takes at most, those in groups counted:
 * formancy's validator goes through all of them for each whose type it does
 * not know, and the list has a row for each. Measured as above: a thousand
 * plain ones open in 1.2 s, and a thousand of an unknown type in 2.8 s, of
 * which the validator takes the most; of two thousand it takes 10 s alone.
 */
export const MOST = 1_000

/**
 * The objects and lists of a form the page takes at most, of whatever kind:
 * formancy's validator goes through all it has found wrong for each thing
 * more it does, options and rules as fields (formancy.ai #443, in no
 * release yet on 24 December 2026). Measured as above: 9,900 options that
 * are empty objects hold the page for 1.0 s, as many rules for 1.2 s.
 */
export const PARTS = 10_000

/**
 * The texts of a form the page takes at most, each counted in every language
 * the form has: its Questionnaire has some fifteen lines for each of them.
 * Measured as above: 1,990 options in ten languages, or 990 in twenty, open
 * in 1.6 s and are compared, every text changed, in 2.9; three thousand in
 * twenty took 8 to 11 s to open.
 */
export const WORDED = 20_000

/** Why a text is no form the page can open: too long, too deep or of too many fields, no JSON, or JSON that holds no form's fields. */
export type Unopened = 'long' | 'json' | 'form'

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

/** How deep the brackets of `json` stand, and how many it opens, those in its strings aside: one step a letter, whatever stands in it. */
function bracketsOf(json: string): { readonly deepest: number; readonly parts: number } {
  let parts = 0
  let open = 0
  let deepest = 0
  let inString = false
  for (let at = 0; at < json.length; at += 1) {
    const letter = json[at]
    if (inString) {
      if (letter === '\\') at += 1
      else if (letter === '"') inString = false
    } else if (letter === '"') inString = true
    else if (letter === '{' || letter === '[') {
      parts += 1
      open += 1
      deepest = Math.max(deepest, open)
    } else if (letter === '}' || letter === ']') open -= 1
  }
  return { deepest, parts }
}

/** How many fields `fields` holds, those of its groups among them, whatever each is. */
const countOf = (fields: unknown): number =>
  Array.isArray(fields) ? fields.reduce<number>((count, field) => count + 1 + (isObject(field) ? countOf(field['fields']) : 0), 0) : 0

/** The form `text` holds, as formancy's own tools read one, or why there is none. What is wrong with a form is the packages' to say. */
export function readForm(text: string): { readonly ok: true; readonly form: FormSchema } | { readonly ok: false; readonly why: Unopened } {
  if (text.length > LARGEST) return { ok: false, why: 'long' }
  let form: unknown
  try {
    form = JSON.parse(text)
  } catch {
    return { ok: false, why: 'json' }
  }
  // Before anything walks down it.
  const { deepest, parts } = bracketsOf(text)
  if (deepest > DEEPEST || parts > PARTS) return { ok: false, why: 'long' }
  if (!isObject(form) || !isObject(form['model'])) return { ok: false, why: 'form' }
  const { i18n } = form
  const languages = isObject(i18n) && isObject(i18n['messages']) ? Object.keys(i18n['messages']).length : 1
  if ((text.split('"$t"').length - 1) * languages > WORDED) return { ok: false, why: 'long' }
  return countOf(form['model']['fields']) > MOST ? { ok: false, why: 'long' } : { ok: true, form: form as unknown as FormSchema }
}

/**
 * What the page says of a form at first, which its visitor may change: a
 * draft, not published, under a name of the domain reserved for examples
 * (RFC 2606), in every language the form has texts in, so that a text
 * missing in one of them is found.
 */
export function firstContext(form: FormSchema): QuestionnaireContext {
  const i18n: unknown = form.i18n
  const messages = isObject(i18n) && isObject(i18n['messages']) ? Object.keys(i18n['messages']) : []
  const languages = messages.filter((language) => !isObject(i18n) || language !== i18n['defaultLocale'])
  return { base: 'https://forms.example.org/fhir', status: 'draft', ...(languages.length === 0 ? {} : { languages }) }
}

/**
 * What the page says of `form` where `before` was open: of the same form
 * again, by its id, what its visitor had said of it, so that a form changed
 * and opened again is not described anew each time; its languages follow the
 * form's, unless they had been changed.
 */
export function nextContext(form: FormSchema, before: Pick<Sample, 'form' | 'questionnaireContext'> | undefined): QuestionnaireContext {
  const first = firstContext(form)
  if (before === undefined || typeof form.id !== 'string' || before.form.id !== form.id) return first
  const { languages: asked, ...said } = before.questionnaireContext
  const theirs = firstContext(before.form).languages
  const languages = JSON.stringify(asked) === JSON.stringify(theirs) ? first.languages : asked
  return { ...said, ...(languages === undefined ? {} : { languages }) }
}

/**
 * The form in the referral's place, with no answer: whose answers they are
 * nobody has said, so none of the synthetic referral's people are named,
 * and the time is the sample's, since the page reads no clock (0012).
 */
export function ownSample(sample: Sample, form: FormSchema, context: QuestionnaireContext): Sample {
  const responseContext: ResponseContext = { questionnaire: context, status: 'completed', authored: sample.responseContext.authored }
  return { ...sample, form, questionnaireContext: context, responseContext, answers: {} }
}

/** What each file of a form of the visitor's own begins with. */
const FILED = { form: 'form', questionnaire: 'questionnaire', response: 'questionnaireresponse' } as const

/** The file a result of `form`, or the form itself, downloads as: by the form's id, where that is a name a file can have. */
export function ownFile(form: FormSchema, of: keyof typeof FILED): string {
  const id: unknown = form.id
  const name = typeof id === 'string' && /^[\w-][\w.-]{0,63}$/.test(id) ? id : 'form'
  return `${FILED[of]}-${name}.json`
}
