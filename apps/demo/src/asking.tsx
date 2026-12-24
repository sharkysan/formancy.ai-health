/**
 * What the page asks its visitor for, over itself (0039): a form of their
 * own, which they may also let go anywhere on it, or what is said beside
 * that form.
 */
import type { QuestionnaireContext } from '@formancy/health-questionnaire'
import type { FormSchema } from '@formancy/spec'
import { useCallback, useState } from 'react'
import { DetailsForm } from './details-form.js'
import { OpenForm, useLetGo, type Taken } from './open-form.js'
import type { Words } from './words/index.js'

export interface Asking {
  readonly of: 'form' | 'details' | undefined
  /** What was wrong with the last file or text given. */
  readonly why: Extract<Taken, { readonly ok: false }>['why'] | undefined
  /** Whether a file is held over the page. */
  readonly over: boolean
  readonly form: () => void
  readonly details: () => void
  readonly taken: (taken: Taken) => void
  readonly done: () => void
}

const NOTHING = { of: undefined, why: undefined } as const

/** What is asked for just now, and the ways to ask; `toOwn` is told of a form once one is read. */
export function useAsking(toOwn: (form: FormSchema) => void): Asking {
  const [asked, setAsked] = useState<Pick<Asking, 'of' | 'why'>>(NOTHING)
  const done = useCallback(() => setAsked(NOTHING), [])
  const taken = (given: Taken) => {
    if (!given.ok) return setAsked({ of: 'form', why: given.why })
    done()
    toOwn(given.form)
  }
  const over = useLetGo(taken)
  return {
    ...asked,
    over,
    form: () => setAsked({ of: 'form', why: undefined }),
    details: () => setAsked({ of: 'details', why: undefined }),
    taken,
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
      {asking.of === 'form' ? <OpenForm why={asking.why} onTaken={asking.taken} onClose={asking.done} words={words} /> : null}
      {asking.of === 'details' ? (
        <DetailsForm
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
