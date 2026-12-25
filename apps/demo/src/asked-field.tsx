/**
 * A thing asked for in a dialog (0039): its label, the input, and under it
 * what it is or, once it was refused, why (0048), each said with the input.
 */
import { useId, type ReactNode } from 'react'

/** What the input is told of itself. */
export interface Told {
  readonly 'aria-describedby': string | undefined
  readonly 'aria-invalid': true | undefined
}

interface AskedFieldProps {
  readonly label: string
  readonly hint?: string | undefined
  /** Why what was typed is refused, in the page's words; none while it is not. */
  readonly wrong?: readonly string[]
  readonly children: (told: Told) => ReactNode
}

export function AskedField({ label, hint, wrong = [], children }: AskedFieldProps) {
  const id = useId()
  const [is, why] = [`${id}-is`, `${id}-why`]
  const bad = wrong.length > 0
  const described = [...(bad ? [why] : []), ...(hint === undefined ? [] : [is])]
  return (
    <div className="field">
      <label>
        <span>{label}</span>
        {children({ 'aria-describedby': described.length === 0 ? undefined : described.join(' '), 'aria-invalid': bad ? true : undefined })}
      </label>
      {bad ? (
        <p className="wrong" id={why}>
          {wrong.join(' ')}
        </p>
      ) : null}
      {hint === undefined ? null : (
        <p className="hint" id={is}>
          {hint}
        </p>
      )}
    </div>
  )
}
