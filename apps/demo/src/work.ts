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
import { fittingIn, goneFrom, saidIn } from './naming.js'
import { nextContext, ownSample } from './own.js'
import type { Language } from './words/index.js'

export interface Work {
  readonly opened: Opened
  /** The visitor's own form, open or not, for as long as the page is: undefined before one was opened. */
  readonly own: Opened | undefined
  /** The version of it opened before, to compare it with (0040): undefined where there was none. */
  readonly before: Opened | undefined
  /** The fields something was said of in the version before, and nothing is in the visitor's own form that is open (0048); none once it is said of as many again. */
  readonly gone: readonly string[]
  /** Undefined where formancy's engine does not run the form, which a visitor's own may be. */
  readonly engine: FormEngine | undefined
  /** A new number for a new engine, so the form is drawn afresh from it. */
  readonly generation: number
  readonly answers: unknown
  /** Opens an example, from its first answers, or the visitor's own form again, from the answers it was left with; what it holds, for the page to go to. */
  readonly choose: (id: OpenedId) => Opened
  /** Opens a form of the visitor's own; the same one opened before is the version before it. */
  readonly openOwn: (form: FormSchema) => Opened
  /** Opens an earlier version of it, to compare with, in place of the one there was. */
  readonly openBefore: (form: FormSchema) => Opened
  /** Says something else beside the visitor's own form; the answers stay. */
  readonly describe: (context: QuestionnaireContext) => Opened
  /** The first answers of what is open again. */
  readonly reset: () => void
}

/** A form of the visitor's own as it was last opened, and the version of it before that. */
interface Kept {
  readonly now: Opened
  readonly before: Opened | undefined
  /** The fields something was said of before and nothing is of `now`, and of how many something was said then. */
  readonly gone: { readonly keys: readonly string[]; readonly said: number }
}

const NONE: readonly string[] = []
const NOTHING_GONE = { keys: NONE, said: 0 }

/** What is still gone of what was said: nobody has said as much again. */
const stillGone = ({ now, gone }: Kept): readonly string[] => (saidIn(now.sample.questionnaireContext.observations).length < gone.said ? gone.keys : NONE)

interface State {
  readonly opened: Opened
  /** The visitor's own form, by its id, and every one there was: what was said beside each stands when it comes back. */
  readonly own: string | undefined
  readonly kept: ReadonlyMap<string, Kept>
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

/** A form's id, which is what makes a form opened again the same one. */
const idOf = ({ sample }: Pick<Opened, 'sample'>): string => (typeof sample.form.id === 'string' ? sample.form.id : '')

const madeOf = ({ questionnaire }: Opened): string | undefined => (questionnaire.kind === 'made' ? questionnaire.json : undefined)

/**
 * The version `next` is compared with: the one open before it, unless that
 * was refused or is no other. A form opened with a mistake in it, or twice as
 * it was, is not the version somebody wants to compare with.
 */
function versionBefore(next: Opened, kept: Kept | undefined): Opened | undefined {
  if (kept === undefined) return undefined
  const last = madeOf(kept.now)
  return last === undefined || last === madeOf(next) ? (kept.before ?? kept.now) : kept.now
}

export function useWork(sample: Sample, letters: Letters, language: Language): Work {
  const [state, setState] = useState<State>(() => {
    const opened = open('sample', sample, letters)
    return { opened, own: undefined, kept: new Map(), left: undefined, engine: engineOf(opened, language, opened.sample.answers), generation: 0, language }
  })
  const keep = (was: State, now: Opened, before: Opened | undefined, gone = was.kept.get(idOf(now))?.gone ?? NOTHING_GONE): Pick<State, 'own' | 'kept'> => ({
    own: idOf(now),
    kept: new Map(was.kept).set(idOf(now), { now, before, gone }),
  })
  const start = (opened: Opened, engine: FormEngine | undefined): Opened => {
    setState((was) => ({
      ...was,
      opened,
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
  const { opened, kept, left, engine, generation } = state
  const mine = state.own === undefined ? undefined : kept.get(state.own)
  const own = mine?.now
  return {
    opened,
    own,
    before: mine?.before,
    gone: opened.id === 'own' && mine !== undefined ? stillGone(mine) : NONE,
    engine,
    generation,
    answers,
    choose: (id) => {
      const next = id === 'own' ? (own ?? opened) : open(id, sample, letters)
      return start(next, engineOf(next, language, id === 'own' ? (left ?? next.sample.answers) : next.sample.answers))
    },
    openOwn: (form) => {
      const before = kept.get(typeof form.id === 'string' ? form.id : '')
      const blank = ownOf(sample, form, nextContext(form, before?.now.sample), letters)
      // Given no answers, formancy starts from the form's own defaults and what its rules compute: those are its first.
      const started = engineOf(blank, language, undefined)
      const first = started === undefined ? {} : (started.value() as Sample['answers'])
      const next = { ...blank, sample: { ...blank.sample, answers: first } }
      const { observations } = before?.now.sample.questionnaireContext ?? {}
      const gone = { keys: goneFrom(observations, next.sample.questionnaireContext.observations), said: saidIn(observations).length }
      setState((was) => ({ ...was, ...keep(was, next, versionBefore(next, before), gone) }))
      return start(next, started)
    },
    openBefore: (form) => {
      const earlier = ownOf(sample, form, fittingIn(form, nextContext(form, own?.sample)), letters)
      if (own !== undefined) setState((was) => ({ ...was, ...keep(was, own, earlier) }))
      return earlier
    },
    describe: (context) => {
      const { form, answers: first } = opened.sample
      const next = ownOf(sample, form, context, letters)
      const described = { ...next, sample: { ...next.sample, answers: first } }
      // The version before stands under the same name: a base that changed for one alone would look like a change of every option.
      const { before } = mine ?? {}
      const renamed = before && ownOf(sample, before.sample.form, { ...before.sample.questionnaireContext, base: context.base }, letters)
      setState((was) => ({ ...was, opened: described, ...keep(was, described, renamed) }))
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
