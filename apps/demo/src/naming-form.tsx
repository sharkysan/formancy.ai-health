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
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { AskedField } from './asked-field.js'
import { Dialog } from './dialog.js'
import { BLANK, definitionOf, inputOf, judged, namedWith, saidOf, typedOf, type InputName, type Nameable, type Typed } from './naming.js'
import { useNarrow } from './narrow.js'
import { MAKERS } from './results.js'
import { placeOf } from './rows.js'
import { Technical } from './technical.js'
import { meaningOf, whyOf } from './why.js'
import type { Words } from './words/index.js'

interface NamingFormProps {
  readonly form: FormSchema
  readonly context: QuestionnaireContext
  readonly field: Nameable
  /** The field it was asked from, by key: itself, or one in the group it is. */
  readonly from: string
  /** A field's name, by its key. */
  readonly labelOf: (key: string) => ReactNode
  readonly onContext: (context: QuestionnaireContext) => void
  readonly onClose: () => void
  readonly words: Words
}

export function NamingForm({ form, context, field, from, labelOf, onContext, onClose, words }: NamingFormProps) {
  const { naming, details, results } = words
  const [typed, setTyped] = useState(() => typedOf(context.observations, field.key, field))
  const [refused, setRefused] = useState<readonly Refusal[]>([])
  const asked = useRef<HTMLFormElement>(null)
  // On what is typed first, and not on what closes the dialog; but on a phone the keyboard that came up with it would cover what is asked for.
  const narrow = useNarrow()
  const [onFirst] = useState(!narrow)
  useEffect(() => {
    // Of a field in a group, at that field's part of it.
    const part = [...(asked.current?.querySelectorAll('fieldset') ?? [])].find(({ name }) => name === from)
    part?.scrollIntoView({ block: 'start' })
    if (onFirst) (part ?? asked.current)?.querySelector('input')?.focus()
  }, [onFirst, from])
  useEffect(() => {
    if (refused.length === 0) return
    const wrong = asked.current?.querySelector<HTMLElement>('[aria-invalid]')
    // The part of a group it is of comes into view with it, or on a phone nothing would say whose unit is missing.
    wrong?.closest('fieldset')?.scrollIntoView({ block: 'start' })
    wrong?.focus()
  }, [refused])
  const wrongAt = (name: InputName) => [...new Set(refused.filter(({ path }) => inputOf(path, field) === name).map((refusal) => whyOf(refusal, true, words)))]
  return (
    <Dialog
      heading={
        <>
          {naming.heading} {labelOf(field.key)}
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
          const refusals = judged(form, next, field.key)
          if (refusals.length === 0) onContext(next)
          else setRefused(refusals)
        }}
      >
        <p className="aside">
          {field.parts === undefined ? naming.intro : naming.group} {naming.unchecked}
        </p>
        <Observed
          part=""
          number={field.number}
          typed={typed.own}
          onTyped={(own) => setTyped({ ...typed, own })}
          wrongAt={wrongAt}
          hint={field.parts === undefined ? naming.codeIs : naming.groupCodeIs}
          words={words}
        />
        {field.parts?.map(({ key, number }) => (
          <fieldset key={key} name={key} className="part">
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
        {field.left.length === 0 ? null : (
          <p className="aside">
            {naming.left}{' '}
            {field.left.map((key, index) => (
              <Fragment key={key}>
                {index === 0 ? null : ', '}
                {labelOf(key)}
              </Fragment>
            ))}
          </p>
        )}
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
          {saidOf(context.observations, field.key) === undefined ? null : (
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
  /** What the code is like, where each input says what it is: once in the dialog, and not again for each part. */
  readonly hint?: string
  readonly words: Words
}

/** What one thing observed is said by: its code and the code's name, and of a number its unit. */
function Observed({ part, number, typed, onTyped, wrongAt, hint: codeIs, words: { naming } }: ObservedProps) {
  const ask = (name: keyof Typed, hint: string | undefined) => (
    <AskedField label={naming[name]} hint={codeIs === undefined ? undefined : hint} wrong={wrongAt(`${part}/${name}`)}>
      {(told) => <Text told={told} value={typed[name]} onValue={(value) => onTyped({ ...typed, [name]: value })} />}
    </AskedField>
  )
  return (
    <>
      <div className="pair">
        {ask('code', codeIs)}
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

/** What the package refuses that is about no input here, in the page's words, with whose it is; and all of it in the package's own, folded. */
function Refused({
  form,
  of,
  refused,
  labelOf,
  words,
}: Pick<NamingFormProps, 'form' | 'labelOf' | 'words'> & { readonly of: Nameable; readonly refused: readonly Refusal[] }) {
  // One about an input is said at it, where the keyboard goes.
  const elsewhere = refused.filter(({ path }) => inputOf(path, of) === undefined)
  return (
    <div className="theirs">
      {elsewhere.length === 0 ? null : (
        <div role="alert">
          {elsewhere.map((refusal) => {
            const place = placeOf(refusal.path, form, 'questionnaire')
            const { why, todo } = meaningOf(refusal, true, words)
            return (
              <p key={`${refusal.rule} ${refusal.path}`} className="wrong">
                {place.kind === 'field' && place.key !== of.key ? <>{labelOf(place.key)}: </> : null}
                {why} {todo}
              </p>
            )
          })}
        </div>
      )}
      <Technical maker={MAKERS.observations} refusals={refused} words={words} />
    </div>
  )
}
