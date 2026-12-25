/**
 * What the page can open: the corpus's referral, its measurements (0047),
 * and the referral broken on purpose in exactly one way, so that a visitor sees what a
 * refusal says and where it leads without breaking a form of their own
 * (0012, 0038). Each goes through the page as the referral does: nothing is
 * drawn for a broken one that is not drawn for a form that is whole.
 * `examples.test.ts` holds each to exactly its rule at its path.
 *
 * The two identifiers are made up and nobody's: each has the wrong check
 * digit, which makes it no AHV number and no GLN -- 7561234567890 and
 * 9520000000012, the validator corpus's own broken ones
 * (scripts/validator/ch-orf.mjs). The page never computes a valid one,
 * which might be a person's.
 *
 * The letter is the plain render, declared PDF/A-2b by the producer a gate
 * here proved: health-document admits the declaration and reads the bytes'
 * own metadata, which says no PDF/A (0019).
 */
import type { FormSchema } from '@formancy/spec'
import { questionnaireOf, type Outcome, type Sample } from './exports.js'

/** The two that are whole, as the corpus holds them: the referral, and the measurements. */
const WHOLE = ['sample', 'vitals'] as const

/** Those, and the five ways the referral is broken on purpose. */
export const EXAMPLES = [...WHOLE, 'version', 'unmapped', 'ahv', 'gln', 'not-pdfa'] as const
export type ExampleId = (typeof EXAMPLES)[number]

/** An example broken on purpose. */
export type OnPurpose = Exclude<ExampleId, (typeof WHOLE)[number]>

/** Whether `id` is an example broken on purpose, and neither a whole one nor the visitor's own form. */
export const isOnPurpose = (id: OpenedId): id is OnPurpose => id !== 'own' && !(WHOLE as readonly string[]).includes(id)

/** What is open, by its name: an example, or the visitor's own form (own.ts). */
export type OpenedId = ExampleId | 'own'

/** What is open: a referral, its form and its answers, and the letter that goes with it; or, in the referral's place, the measurements or a form of the visitor's own, which are no referral and have no letter. */
export interface Opened {
  readonly id: OpenedId
  readonly sample: Sample
  /** The PDF the letter's document carries, declared PDF/A-2b. */
  readonly letter: Uint8Array
  /** What the package makes of its form, made as it is opened: no answer changes it. */
  readonly questionnaire: Outcome
}

/** The letter's two renders: the PDF/A-2b one, which the referral carries, and the plain one, which is none. */
export interface Letters {
  readonly pdf: Uint8Array
  readonly plain: Uint8Array
}

/** An AHV number with the wrong check digit. */
const WRONG_AHVN13 = '7561234567890'

/** A GLN with the wrong check digit. */
const WRONG_GLN = '9520000000012'

const withForm = (sample: Sample, change: Partial<FormSchema>): Sample => ({ ...sample, form: { ...sample.form, ...change } })
const withReferral = (sample: Sample, change: Partial<Sample['chOrfContext']>): Sample => ({ ...sample, chOrfContext: { ...sample.chOrfContext, ...change } })

/** The referral `id` names, made of the corpus's, and its Questionnaire. */
export function open(id: ExampleId, sample: Sample, letters: Letters): Opened {
  const opened = changed(id, sample, letters)
  return { ...opened, questionnaire: questionnaireOf(opened.sample) }
}

function changed(id: ExampleId, sample: Sample, letters: Letters): Omit<Opened, 'questionnaire'> {
  const { patient, author } = sample.chOrfContext
  const whole = { id, sample, letter: letters.pdf }
  switch (id) {
    case 'sample':
      return whole
    case 'vitals':
      return { ...whole, sample: { ...sample, ...sample.vitals } }
    // A spec version no formancy release reads: 0.15.0's spec reads 1 to 7.
    case 'version':
      return { ...whole, sample: withForm(sample, { specVersion: '8' as FormSchema['specVersion'] }) }
    // A `!=` under `&&` (0007): the unanswered case of the `!=` would need
    // an enableWhen nested in another, which SDC has not.
    case 'unmapped':
      return {
        ...whole,
        sample: withForm(sample, { logic: { rules: [{ target: 'interpreter_language', kind: 'visible', cel: "interpreter == true && language != 'de'" }] } }),
      }
    case 'ahv':
      return { ...whole, sample: withReferral(sample, { patient: { ...patient, ahvn13: WRONG_AHVN13 } }) }
    case 'gln':
      return { ...whole, sample: withReferral(sample, { author: { ...author, practitioner: { ...author.practitioner, gln: WRONG_GLN } } }) }
    case 'not-pdfa':
      return { ...whole, letter: letters.plain }
  }
}

/** `texts` for `id`, in the four languages of the referral's catalogue, in its order. */
const say = (form: FormSchema, id: string, texts: readonly string[]): FormSchema => ({
  ...form,
  i18n: {
    ...form.i18n,
    messages: Object.fromEntries(Object.entries(form.i18n?.messages ?? {}).map(([language, words], at) => [language, { ...words, [id]: texts[at] ?? '' }])),
  } as NonNullable<FormSchema['i18n']>,
})

/** The referral when it still asked for a fax number and not yet for a day, with one specialty fewer and a shorter question. */
function earlierReferral(sample: Sample): Sample {
  const fields = sample.form.model.fields.flatMap<unknown>((field) => {
    if (field.key === 'specialty' && 'options' in field && Array.isArray(field.options)) return [{ ...field, options: field.options.slice(0, -1) }]
    if (field.key === 'available_from') return [{ key: 'fax', type: 'text', label: { $t: 'fax.label' } }]
    return [field]
  }) as FormSchema['model']['fields']
  const form = { ...sample.form, model: { ...sample.form.model, fields } }
  const worded = say(say(form, 'fax.label', ['Fax der Praxis', 'Fax du cabinet', 'Fax dello studio', 'Practice fax']), 'question.label', [
    'Frage',
    'Question',
    'Domanda',
    'Question',
  ])
  return { ...sample, form: worded }
}

/**
 * The measurements before the host said that the height and the blood
 * pressure are observations, when the pressure was still a text: what a
 * code, a unit and two numbers in place of a text change of a Questionnaire.
 */
function earlierVitals(sample: Sample): Sample {
  const { weight } = sample.questionnaireContext.observations ?? {}
  const asText = { key: 'pressure_text', type: 'text', label: { $t: 'pressure.label' }, maxLength: 20 } as const
  const fields = sample.form.model.fields.map((field) => (field.key === 'pressure' ? asText : field))
  return {
    ...sample,
    form: { ...sample.form, model: { ...sample.form.model, fields } },
    questionnaireContext: { ...sample.questionnaireContext, ...(weight === undefined ? {} : { observations: { weight } }) },
  }
}

/**
 * What an example's form might have been before it was published as version
 * 1: a draft. Made up, for the page to compare two versions with before
 * anybody brings their own (0040).
 */
export function earlierOf(id: ExampleId, sample: Sample): Sample {
  const earlier = id === 'vitals' ? earlierVitals({ ...sample, ...sample.vitals }) : earlierReferral(sample)
  const { version: _, ...context } = earlier.questionnaireContext
  return { ...earlier, questionnaireContext: { ...context, status: 'draft' } }
}
