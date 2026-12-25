/**
 * What a Questionnaire needs and a form does not say, which in a vendor's
 * application the call hands over: the name its definitions stand under, its
 * version, its status and its languages (0039). Handed to the package as
 * typed, whose refusals say what is wrong with it. Which of its fields are
 * observations is said at each of them (naming-form.tsx).
 */
import type { QuestionnaireContext } from '@formancy/health-questionnaire'
import { useState } from 'react'
import { AskedField } from './asked-field.js'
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
            // Said at the fields themselves (0048), and not here to be lost.
            ...(context.observations === undefined ? {} : { observations: context.observations }),
          })
        }}
      >
        <p className="aside">{details.intro}</p>
        <AskedField label={details.base} hint={details.baseIs}>
          {(told) => <input value={base} spellCheck={false} autoComplete="off" {...told} onChange={(event) => setBase(event.target.value)} />}
        </AskedField>
        <AskedField label={details.version} hint={details.versionIs}>
          {(told) => <input value={version} inputMode="numeric" autoComplete="off" {...told} onChange={(event) => setVersion(event.target.value)} />}
        </AskedField>
        <AskedField label={details.status}>
          {(told) => (
            <select {...told} value={status} onChange={(event) => setStatus(event.target.value as QuestionnaireContext['status'])}>
              {STATUSES.map((each) => (
                <option key={each} value={each}>
                  {details.statuses[each]}
                </option>
              ))}
            </select>
          )}
        </AskedField>
        <AskedField label={details.languages} hint={details.languagesAre}>
          {(told) => <input value={languages} spellCheck={false} autoComplete="off" {...told} onChange={(event) => setLanguages(event.target.value)} />}
        </AskedField>
        <button type="submit" className="primary">
          {details.apply}
        </button>
      </form>
    </Dialog>
  )
}
