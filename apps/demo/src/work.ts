/**
 * What is open and what it holds: an example or a form of the visitor's
 * own, formancy's engine over it, and the answers, which live in the engine
 * for as long as the page is open and nowhere else (0012, 0039).
 */
import type { FormEngine } from '@formancy/core'
import type { QuestionnaireContext } from '@formancy/health-questionnaire'
import type { FormSchema } from '@formancy/spec'
import { useMemo, useState, useSyncExternalStore } from 'react'
import { engineFor } from './engine.js'
import { open, type Letters, type Opened, type OpenedId } from './examples.js'
import { questionnaireOf, type Sample } from './exports.js'
import { nextContext, ownSample } from './own.js'
import type { Language } from './words/index.js'

export interface Work {
  readonly opened: Opened
  /** The visitor's own form, open or not, for as long as the page is: undefined before one was opened. */
  readonly own: Opened | undefined
  /** The version of it opened before, to compare it with (0040): undefined where there was none. */
  readonly before: Opened | undefined
  /** Undefined where formancy's engine does not run the form, which a visitor's own may be. */
  readonly engine: FormEngine | undefined
  /** A new number for a new engine, so the form is drawn afresh from it. */
  readonly generation: number
  readonly answers: unknown
  /** Opens an example, from its first answers, or the visitor's own form again, from the answers it was left with; what it holds, for the page to go to. */
  readonly choose: (id: OpenedId) => Opened
  /** Opens a form of the visitor's own; the one open until now is the version before it. */
  readonly openOwn: (form: FormSchema) => Opened
  /** Opens an earlier version of it, to compare with, in place of the one there was. */
  readonly openBefore: (form: FormSchema) => void
  /** Says something else beside the visitor's own form; the answers stay. */
  readonly describe: (context: QuestionnaireContext) => Opened
  /** The first answers of what is open again. */
  readonly reset: () => void
}

interface State {
  readonly opened: Opened
  readonly own: Opened | undefined
  readonly before: Opened | undefined
  /** The answers the visitor's own form was left with, for when they come back to it. */
  readonly left: unknown
  readonly engine: FormEngine | undefined
  readonly generation: number
  readonly language: Language
}

/**
 * The engine over what is open, or none. formancy's takes a form its own
 * validator refuses, and throws later, wherever the page asks it something:
 * none is started over a form the package refused as formancy's own, or as
 * of a version nothing here reads. What it cannot start, it says by a throw.
 */
function engineOf({ sample, questionnaire }: Opened, language: Language, answers: unknown): FormEngine | undefined {
  if (questionnaire.kind === 'failed') return undefined
  if (questionnaire.kind === 'refused' && questionnaire.refusals.some(({ rule }) => rule === 'invalid' || rule === 'version')) return undefined
  try {
    return engineFor(sample.form, language, answers)
  } catch {
    return undefined
  }
}

/** The answers `engine` holds, as React reads an outside store: re-read when the engine says they changed. None where there is no engine. */
function useAnswers(engine: FormEngine | undefined, none: unknown): unknown {
  const subscribe = useMemo(() => (listener: () => void) => engine?.subscribe(listener) ?? (() => undefined), [engine])
  return useSyncExternalStore(subscribe, () => (engine === undefined ? none : engine.value()))
}

export function useWork(sample: Sample, letters: Letters, language: Language): Work {
  const [state, setState] = useState<State>(() => {
    const opened = open('sample', sample, letters)
    return { opened, own: undefined, before: undefined, left: undefined, engine: engineOf(opened, language, opened.sample.answers), generation: 0, language }
  })
  const start = (opened: Opened, engine: FormEngine | undefined): Opened => {
    setState((was) => ({
      ...was,
      opened,
      own: opened.id === 'own' ? opened : was.own,
      left: was.opened.id === 'own' && was.engine !== undefined ? was.engine.value() : was.left,
      engine,
      generation: was.generation + 1,
      language,
    }))
    return opened
  }
  // The engine's language is fixed for its life: another language is
  // another engine, started from the answers this one holds.
  if (state.language !== language) start(state.opened, engineOf(state.opened, language, state.engine?.value() ?? state.opened.sample.answers))
  const answers = useAnswers(state.engine, state.opened.sample.answers)
  const { opened, own, before, left, engine, generation } = state
  return {
    opened,
    own,
    before,
    engine,
    generation,
    answers,
    choose: (id) => {
      const next = id === 'own' ? (own ?? opened) : open(id, sample, letters)
      return start(next, engineOf(next, language, id === 'own' ? (left ?? next.sample.answers) : next.sample.answers))
    },
    openOwn: (form) => {
      const blank = ownOf(sample, form, nextContext(form, own?.sample), letters)
      // Given no answers, formancy starts from the form's own defaults and what its rules compute: those are its first.
      const started = engineOf(blank, language, undefined)
      const first = started === undefined ? {} : (started.value() as Sample['answers'])
      setState((was) => ({ ...was, before: was.own }))
      return start({ ...blank, sample: { ...blank.sample, answers: first } }, started)
    },
    openBefore: (form) => {
      const earlier = ownOf(sample, form, nextContext(form, own?.sample), letters)
      setState((was) => ({ ...was, before: earlier }))
    },
    describe: (context) => {
      const { form, answers: first } = opened.sample
      const next = ownOf(sample, form, context, letters)
      const described = { ...next, sample: { ...next.sample, answers: first } }
      setState((was) => ({ ...was, opened: described, own: described }))
      return described
    },
    reset: () => void start(opened, engineOf(opened, language, opened.sample.answers)),
  }
}

/** A form of the visitor's own in the referral's place, with no answers yet, and its Questionnaire. */
function ownOf(sample: Sample, form: FormSchema, context: QuestionnaireContext, letters: Letters): Opened {
  const own = ownSample(sample, form, context)
  return { id: 'own', sample: own, letter: letters.pdf, questionnaire: questionnaireOf(own) }
}

/** An example's name, or the visitor's own form's: the title it gives itself, where it gives one. */
export function titleOf(opened: Opened): string {
  const { title, id }: { readonly title?: unknown; readonly id?: unknown } = opened.sample.form
  return typeof title === 'string' && title.trim() !== '' ? title : typeof id === 'string' ? id : ''
}
