/**
 * What a Questionnaire needs and a form does not say, which in a vendor's
 * application the call hands over: the name its definitions stand under, its
 * version, its status and its languages (0039). Handed to the package as
 * typed, whose refusals say what is wrong with it.
 */
import type { QuestionnaireContext } from '@formancy/health-questionnaire'
import { useId, useState, type ReactNode } from 'react'
import { Dialog } from './dialog.js'
import type { Words } from './words/index.js'

/** R4's PublicationStatus, the codes a Questionnaire's status is one of. */
export const STATUSES = ['draft', 'active', 'retired', 'unknown'] as const satisfies readonly QuestionnaireContext['status'][]

interface DetailsFormProps {
  readonly context: QuestionnaireContext
  readonly onContext: (context: QuestionnaireContext) => void
  readonly onClose: () => void
  readonly words: Words
}

export function DetailsForm({ context, onContext, onClose, words }: DetailsFormProps) {
  const { details } = words
  const [base, setBase] = useState(context.base)
  const [version, setVersion] = useState(String(context.version ?? ''))
  const [status, setStatus] = useState(context.status)
  const [languages, setLanguages] = useState((context.languages ?? []).join(', '))
  const asked = languages.split(/[\s,]+/).filter((tag) => tag !== '')
  return (
    <Dialog heading={details.heading} close={words.results.close} onClose={onClose}>
      <form
        className="opener"
        onSubmit={(event) => {
          event.preventDefault()
          onContext({
            base: base.trim(),
            status,
            ...(version.trim() === '' ? {} : { version: version.trim() }),
            ...(asked.length === 0 ? {} : { languages: asked }),
          })
        }}
      >
        <p className="aside">{details.intro}</p>
        <Field label={details.base} hint={details.baseIs}>
          {(described) => (
            <input value={base} spellCheck={false} autoComplete="off" aria-describedby={described} onChange={(event) => setBase(event.target.value)} />
          )}
        </Field>
        <Field label={details.version} hint={details.versionIs}>
          {(described) => (
            <input value={version} inputMode="numeric" autoComplete="off" aria-describedby={described} onChange={(event) => setVersion(event.target.value)} />
          )}
        </Field>
        <Field label={details.status}>
          {() => (
            <select value={status} onChange={(event) => setStatus(event.target.value as QuestionnaireContext['status'])}>
              {STATUSES.map((each) => (
                <option key={each} value={each}>
                  {details.statuses[each]}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label={details.languages} hint={details.languagesAre}>
          {(described) => (
            <input
              value={languages}
              spellCheck={false}
              autoComplete="off"
              aria-describedby={described}
              onChange={(event) => setLanguages(event.target.value)}
            />
          )}
        </Field>
        <button type="submit" className="primary">
          {details.apply}
        </button>
      </form>
    </Dialog>
  )
}

function Field({ label, hint, children }: { readonly label: string; readonly hint?: string; readonly children: (described: string | undefined) => ReactNode }) {
  const id = useId()
  return (
    <div className="field">
      <label>
        <span>{label}</span>
        {children(hint === undefined ? undefined : id)}
      </label>
      {hint === undefined ? null : (
        <p className="hint" id={id}>
          {hint}
        </p>
      )}
    </div>
  )
}
