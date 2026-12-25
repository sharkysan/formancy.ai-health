/**
 * What the page asks its visitor for, over itself (0039): a form of their
 * own, which they may also let go anywhere on it, what is said beside that
 * form, or of one of its fields that is an observation (0048).
 */
import type { QuestionnaireContext } from '@formancy/health-questionnaire'
import type { FormSchema } from '@formancy/spec'
import { useCallback, useRef, useState, type ReactNode } from 'react'
import { DetailsForm } from './details-form.js'
import { NamingForm } from './naming-form.js'
import { nameableOf } from './naming.js'
import { formIn, OpenForm, useLetGo, type Taken } from './open-form.js'
import type { Words } from './words/index.js'

export interface Asking {
  readonly of: 'form' | 'before' | 'details' | 'observation' | undefined
  /** Of an observation, the field it is asked of, and the one it was asked from: that field, or one in its group. */
  readonly key: string
  readonly from: string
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
  readonly observation: (key: string, from: string) => void
  readonly taken: (taken: Taken) => void
  /** Reads a file, unless something else is done before it is read. */
  readonly read: (file: File) => void
  /** Something else is done: a file still being read is not waited for. */
  readonly moveOn: () => void
  readonly done: () => void
}

const NOTHING = { of: undefined, why: undefined, time: 0, key: '', from: '' } as const

/** What is asked for just now, and the ways to ask; `toOwn` is told of a form once one is read, `toBefore` of an earlier version asked for. */
export function useAsking(toOwn: (form: FormSchema) => void, toBefore: (form: FormSchema) => void): Asking {
  const [asked, setAsked] = useState<Pick<Asking, 'of' | 'why' | 'time' | 'key' | 'from'>>(NOTHING)
  const latest = useRef(0)
  const moveOn = useCallback(() => void (latest.current += 1), [])
  const done = useCallback(() => {
    moveOn()
    setAsked(({ time }) => ({ ...NOTHING, time }))
  }, [moveOn])
  const taken = (given: Taken) => {
    if (!given.ok)
      return setAsked(({ of, time }) => ({
        ...NOTHING,
        of: of === 'before' ? of : 'form',
        why: given.why,
        time: of === 'form' || of === 'before' ? time : time + 1,
      }))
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
  const ask = (of: Asking['of'], key = '', from = '') => setAsked(({ time }) => ({ of, key, from, why: undefined, time: time + 1 }))
  return {
    ...asked,
    over,
    form: () => ask('form'),
    before: () => ask('before'),
    details: () => ask('details'),
    observation: (key, from) => ask('observation', key, from),
    taken,
    read,
    moveOn,
    done,
  }
}

interface AskedProps {
  readonly asking: Asking
  /** The form that is open, and what is said beside it. */
  readonly form: FormSchema
  readonly context: QuestionnaireContext
  readonly labelOf: (key: string) => ReactNode
  readonly onContext: (context: QuestionnaireContext) => void
  /** The same, said of one field and at it. */
  readonly onNamed: (context: QuestionnaireContext) => void
  readonly words: Words
}

export function Asked({ asking, form, context, labelOf, onContext, onNamed, words }: AskedProps) {
  const field = asking.of === 'observation' ? nameableOf(form, asking.key) : undefined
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
      {field === undefined ? null : (
        <NamingForm
          key={asking.time}
          form={form}
          context={context}
          field={field}
          from={asking.from}
          labelOf={labelOf}
          onContext={(next) => {
            onNamed(next)
            asking.done()
          }}
          onClose={asking.done}
          words={words}
        />
      )}
      {asking.over ? <p className="let-go">{words.open.letGo}</p> : null}
    </>
  )
}
