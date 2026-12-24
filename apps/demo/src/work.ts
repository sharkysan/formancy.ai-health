/**
 * What is open and what it holds: the example chosen, formancy's engine
 * over its form, and the answers, which live in the engine for as long as
 * the page is open and nowhere else (0012).
 */
import type { FormEngine } from '@formancy/core'
import { useMemo, useState, useSyncExternalStore } from 'react'
import { engineFor } from './engine.js'
import { open, type ExampleId, type Letters, type Opened } from './examples.js'
import type { Sample } from './exports.js'
import type { Language } from './words/index.js'

export interface Work {
  readonly opened: Opened
  readonly engine: FormEngine
  /** A new number for a new engine, so the form is drawn afresh from it. */
  readonly generation: number
  readonly answers: unknown
  /** Opens another example, from its own answers; what it holds, for the page to go to. */
  readonly choose: (id: ExampleId) => Opened
  /** The opened example's own answers again. */
  readonly reset: () => void
}

interface State {
  readonly opened: Opened
  readonly engine: FormEngine
  readonly generation: number
  readonly language: Language
}

/** The answers `engine` holds, as React reads an outside store: re-read when the engine says they changed. */
function useAnswers(engine: FormEngine): unknown {
  const subscribe = useMemo(() => (listener: () => void) => engine.subscribe(listener), [engine])
  return useSyncExternalStore(subscribe, () => engine.value())
}

export function useWork(sample: Sample, letters: Letters, language: Language): Work {
  const [state, setState] = useState<State>(() => {
    const opened = open('sample', sample, letters)
    return { opened, engine: engineFor(opened.sample.form, language, opened.sample.answers), generation: 0, language }
  })
  const start = (opened: Opened, answers: unknown) =>
    setState((was) => ({ opened, engine: engineFor(opened.sample.form, language, answers), generation: was.generation + 1, language }))
  // The engine's language is fixed for its life: another language is
  // another engine, started from the answers this one holds.
  if (state.language !== language) start(state.opened, state.engine.value())
  const answers = useAnswers(state.engine)
  return {
    opened: state.opened,
    engine: state.engine,
    generation: state.generation,
    answers,
    choose: (id) => {
      const opened = open(id, sample, letters)
      start(opened, opened.sample.answers)
      return opened
    },
    reset: () => start(state.opened, state.opened.sample.answers),
  }
}
