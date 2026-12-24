/**
 * What the page asks its visitor for, over itself (0039): a form of their
 * own, which they may also let go anywhere on it, or what is said beside
 * that form.
 */
import type { QuestionnaireContext } from '@formancy/health-questionnaire'
import type { FormSchema } from '@formancy/spec'
import { useCallback, useRef, useState } from 'react'
import { DetailsForm } from './details-form.js'
import { formIn, OpenForm, useLetGo, type Taken } from './open-form.js'
import type { Words } from './words/index.js'

export interface Asking {
  readonly of: 'form' | 'before' | 'details' | undefined
  /** A new number each time something is asked for: a dialog closed may be told so only once the next is open. */
  readonly time: number
  /** What was wrong with the last file or text given. */
  readonly why: Extract<Taken, { readonly ok: false }>['why'] | undefined
  /** Whether a file is held over the page. */
  readonly over: boolean
  readonly form: () => void
  /** For an earlier version of the form that is open. */
  readonly before: () => void
  readonly details: () => void
  readonly taken: (taken: Taken) => void
  /** Reads a file, unless something else is done before it is read. */
  readonly read: (file: File) => void
  /** Something else is done: a file still being read is not waited for. */
  readonly moveOn: () => void
  readonly done: () => void
}

const NOTHING = { of: undefined, why: undefined, time: 0 } as const

/** What is asked for just now, and the ways to ask; `toOwn` is told of a form once one is read, `toBefore` of an earlier version asked for. */
export function useAsking(toOwn: (form: FormSchema) => void, toBefore: (form: FormSchema) => void): Asking {
  const [asked, setAsked] = useState<Pick<Asking, 'of' | 'why' | 'time'>>(NOTHING)
  const latest = useRef(0)
  const moveOn = useCallback(() => void (latest.current += 1), [])
  const done = useCallback(() => {
    moveOn()
    setAsked(({ time }) => ({ ...NOTHING, time }))
  }, [moveOn])
  const taken = (given: Taken) => {
    if (!given.ok)
      return setAsked(({ of, time }) => ({ of: of === 'before' ? of : 'form', why: given.why, time: of === 'form' || of === 'before' ? time : time + 1 }))
    done()
    if (asked.of === 'before') toBefore(given.form)
    else toOwn(given.form)
  }
  const read = (file: File) => {
    moveOn()
    const mine = latest.current
    void formIn(file).then((given) => (mine === latest.current ? taken(given) : undefined))
  }
  const over = useLetGo(read)
  return {
    ...asked,
    over,
    form: () => setAsked(({ time }) => ({ of: 'form', why: undefined, time: time + 1 })),
    before: () => setAsked(({ time }) => ({ of: 'before', why: undefined, time: time + 1 })),
    details: () => setAsked(({ time }) => ({ of: 'details', why: undefined, time: time + 1 })),
    taken,
    read,
    moveOn,
    done,
  }
}

interface AskedProps {
  readonly asking: Asking
  /** What is said beside the form that is open. */
  readonly context: QuestionnaireContext
  readonly onContext: (context: QuestionnaireContext) => void
  readonly words: Words
}

export function Asked({ asking, context, onContext, words }: AskedProps) {
  return (
    <>
      {asking.of === 'form' || asking.of === 'before' ? (
        <OpenForm
          heading={asking.of === 'before' ? words.compare.openBefore : words.open.heading}
          key={asking.time}
          why={asking.why}
          onTaken={asking.taken}
          onFile={asking.read}
          onClose={asking.done}
          words={words}
        />
      ) : null}
      {asking.of === 'details' ? (
        <DetailsForm
          key={asking.time}
          context={context}
          onContext={(next) => {
            onContext(next)
            asking.done()
          }}
          onClose={asking.done}
          words={words}
        />
      ) : null}
      {asking.over ? <p className="let-go">{words.open.letGo}</p> : null}
    </>
  )
}
