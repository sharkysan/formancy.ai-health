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
import type { Sample } from './exports.js'
import { firstContext, ownSample } from './own.js'
import type { Language } from './words/index.js'

export interface Work {
  readonly opened: Opened
  /** The visitor's own form, open or not, for as long as the page is: undefined before one was opened. */
  readonly own: Opened | undefined
  /** Undefined where formancy's engine does not run the form, which a visitor's own may be. */
  readonly engine: FormEngine | undefined
  /** A new number for a new engine, so the form is drawn afresh from it. */
  readonly generation: number
  readonly answers: unknown
  /** Opens an example, or the visitor's own form again, from its first answers; what it holds, for the page to go to. */
  readonly choose: (id: OpenedId) => Opened
  /** Opens a form of the visitor's own. */
  readonly openOwn: (form: FormSchema) => Opened
  /** Says something else beside the visitor's own form; the answers stay. */
  readonly describe: (context: QuestionnaireContext) => Opened
  /** The first answers of what is open again. */
  readonly reset: () => void
}

interface State {
  readonly opened: Opened
  readonly own: Opened | undefined
  readonly engine: FormEngine | undefined
  readonly generation: number
  readonly language: Language
}

/** The engine over what is open, or none: formancy's refuses a form it cannot run by throwing, and what is wrong with it is the packages' to say. */
function engineOf(opened: Opened, language: Language, answers: unknown): FormEngine | undefined {
  try {
    return engineFor(opened.sample.form, language, answers)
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
    return { opened, own: undefined, engine: engineOf(opened, language, opened.sample.answers), generation: 0, language }
  })
  const start = (opened: Opened, answers: unknown): Opened => {
    setState((was) => ({
      opened,
      own: opened.id === 'own' ? opened : was.own,
      engine: engineOf(opened, language, answers),
      generation: was.generation + 1,
      language,
    }))
    return opened
  }
  // The engine's language is fixed for its life: another language is
  // another engine, started from the answers this one holds.
  if (state.language !== language) start(state.opened, state.engine?.value() ?? state.opened.sample.answers)
  const answers = useAnswers(state.engine, state.opened.sample.answers)
  const { opened, own, engine, generation } = state
  return {
    opened,
    own,
    engine,
    generation,
    answers,
    choose: (id) => {
      const next = id === 'own' ? own : open(id, sample, letters)
      return start(next ?? opened, (next ?? opened).sample.answers)
    },
    openOwn: (form) => start({ id: 'own', sample: ownSample(sample, form, firstContext(form)), letter: letters.pdf }, {}),
    describe: (context) => {
      const next = { ...opened, sample: ownSample(sample, opened.sample.form, context) }
      setState((was) => ({ ...was, opened: next, own: next }))
      return next
    },
    reset: () => void start(opened, opened.sample.answers),
  }
}

/** An example's name, or the visitor's own form's: the title it gives itself, where it gives one. */
export function titleOf(opened: Opened): string {
  const { title, id }: { readonly title?: unknown; readonly id?: unknown } = opened.sample.form
  return typeof title === 'string' && title.trim() !== '' ? title : typeof id === 'string' ? id : ''
}
