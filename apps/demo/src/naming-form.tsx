/**
 * What a visitor says of a field of their own form that is an observation
 * (0048): its code, its unit and its category, and of a group each of its
 * components, which in a vendor's application the call hands over. Handed to
 * the package before the dialog closes: what it refuses stands at the input
 * it was typed in, and the page behind stays as it was.
 */
import type { Refusal } from '@formancy/health-core'
import { CATEGORIES, type QuestionnaireContext } from '@formancy/health-questionnaire'
import type { FormSchema } from '@formancy/spec'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AskedField } from './asked-field.js'
import { Dialog } from './dialog.js'
import type { Outcome } from './exports.js'
import { whyOf } from './field-list.js'
import { BLANK, definitionOf, inputOf, judged, namedWith, typedOf, type InputName, type Nameable, type Typed } from './naming.js'
import { MAKERS } from './results.js'
import { placeOf } from './rows.js'
import type { Words } from './words/index.js'

interface NamingFormProps {
  readonly form: FormSchema
  readonly context: QuestionnaireContext
  /** What is made of the form with `context`, to tell what naming this field brings about from what was wrong before. */
  readonly questionnaire: Outcome
  readonly field: Nameable
  /** A field's name, by its key. */
  readonly labelOf: (key: string) => ReactNode
  readonly onContext: (context: QuestionnaireContext) => void
  readonly onClose: () => void
  readonly words: Words
}

/** Why `refusal` is one, of what is said here: a field's default is refused here for one reason alone. */
const whyHere = (refusal: Refusal, words: Words): string => (refusal.path.endsWith('.default') ? words.observations.cannot.default : whyOf(refusal, words))

export function NamingForm({ form, context, questionnaire, field, labelOf, onContext, onClose, words }: NamingFormProps) {
  const { naming, details, results } = words
  const [typed, setTyped] = useState(() => typedOf(context.observations, field.key, field))
  const [refused, setRefused] = useState<readonly Refusal[]>([])
  const asked = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (refused.length > 0) asked.current?.querySelector<HTMLElement>('[aria-invalid]')?.focus()
  }, [refused])
  const wrongAt = (name: InputName) => [...new Set(refused.filter(({ path }) => inputOf(path) === name).map((refusal) => whyHere(refusal, words)))]
  return (
    <Dialog
      heading={
        <>
          {naming.heading}: {labelOf(field.key)}
        </>
      }
      close={results.close}
      onClose={onClose}
    >
      <form
        className="opener"
        ref={asked}
        onSubmit={(event) => {
          event.preventDefault()
          const next = namedWith(context, field.key, definitionOf(typed, field))
          const refusals = judged(form, next, field.key, questionnaire)
          if (refusals.length === 0) onContext(next)
          else setRefused(refusals)
        }}
      >
        <p className="aside">
          {field.parts === undefined ? naming.intro : naming.group} {naming.unchecked}
        </p>
        <Observed part="" number={field.number} typed={typed.own} onTyped={(own) => setTyped({ ...typed, own })} wrongAt={wrongAt} hinted words={words} />
        {field.parts?.map(({ key, number }) => (
          <fieldset key={key} className="part">
            <legend>
              {labelOf(key)} <code>{key}</code>
            </legend>
            <Observed
              part={key}
              number={number}
              typed={typed.parts[key] ?? BLANK}
              onTyped={(part) => setTyped({ ...typed, parts: { ...typed.parts, [key]: part } })}
              wrongAt={wrongAt}
              words={words}
            />
          </fieldset>
        ))}
        <div className="pair">
          <AskedField label={naming.category} hint={naming.categoryIs} wrong={wrongAt('/category')}>
            {(told) => (
              <select {...told} value={typed.category} onChange={(event) => setTyped({ ...typed, category: event.target.value })}>
                <option value="">{naming.none}</option>
                {CATEGORIES.map((each) => (
                  <option key={each} lang="en">
                    {each}
                  </option>
                ))}
              </select>
            )}
          </AskedField>
          <AskedField label={naming.system} hint={naming.systemIs} wrong={wrongAt('/system')}>
            {(told) => <Text told={told} value={typed.system} onValue={(system) => setTyped({ ...typed, system })} />}
          </AskedField>
        </div>
        {refused.length === 0 ? null : <Refused form={form} of={field} refused={refused} labelOf={labelOf} words={words} />}
        <div className="does">
          <button type="submit" className="primary">
            {details.apply}
          </button>
          {context.observations?.[field.key] === undefined ? null : (
            <button type="button" className="quiet" onClick={() => onContext(namedWith(context, field.key, undefined))}>
              {naming.remove}
            </button>
          )}
        </div>
      </form>
    </Dialog>
  )
}

interface ObservedProps {
  /** The key of the group's part it is of; empty where it is of the field itself. */
  readonly part: string
  readonly number: boolean
  readonly typed: Typed
  readonly onTyped: (typed: Typed) => void
  readonly wrongAt: (name: InputName) => readonly string[]
  /** Whether each input says what it is: once in the dialog, and not again for each part. */
  readonly hinted?: boolean
  readonly words: Words
}

/** What one thing observed is said by: its code and the code's name, and of a number its unit. */
function Observed({ part, number, typed, onTyped, wrongAt, hinted = false, words: { naming } }: ObservedProps) {
  const ask = (name: keyof Typed, hint: string) => (
    <AskedField label={naming[name]} hint={hinted ? hint : undefined} wrong={wrongAt(`${part}/${name}`)}>
      {(told) => <Text told={told} value={typed[name]} onValue={(value) => onTyped({ ...typed, [name]: value })} />}
    </AskedField>
  )
  return (
    <>
      <div className="pair">
        {ask('code', naming.codeIs)}
        {ask('display', naming.displayIs)}
      </div>
      {number ? (
        <div className="pair">
          {ask('unit', naming.unitIs)}
          {ask('unitText', naming.unitTextIs)}
        </div>
      ) : null}
    </>
  )
}

function Text({ told, value, onValue }: { readonly told: object; readonly value: string; readonly onValue: (value: string) => void }) {
  return <input value={value} spellCheck={false} autoComplete="off" {...told} onChange={(event) => onValue(event.target.value)} />
}

/** What the package refuses, in its own words, and in the page's too where no input here is what it is about. */
function Refused({
  form,
  of,
  refused,
  labelOf,
  words,
}: Pick<NamingFormProps, 'form' | 'labelOf' | 'words'> & { readonly of: Nameable; readonly refused: readonly Refusal[] }) {
  const own = new Set([of.key, ...(of.parts ?? []).map(({ key }) => key)])
  return (
    <div role="alert" className="theirs">
      <p>{words.resources.refusedBy(MAKERS.observations)}</p>
      <ul>
        {refused.map((refusal) => {
          const place = placeOf(refusal.path, form, 'questionnaire')
          return (
            <li key={`${refusal.rule} ${refusal.path}`}>
              {inputOf(refusal.path) !== undefined && place.kind === 'field' && own.has(place.key) ? null : (
                <p className="wrong">
                  {place.kind === 'field' && !own.has(place.key) ? <>{labelOf(place.key)}: </> : null}
                  {whyHere(refusal, words)}
                </p>
              )}
              <p lang="en">
                <code>{refusal.rule}</code> {refusal.message}
              </p>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
