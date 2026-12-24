/**
 * How a list on the page is gone through (0038): one stop for Tab, the arrow
 * keys from row to row, and a press, by a pointer anywhere on the row or by
 * the keyboard on its control.
 */
import type { KeyboardEvent, ReactNode } from 'react'
import { placeId, samePlace, type Place } from './rows.js'

/** What a row's control is told. */
export interface Chooses {
  readonly place: Place
  readonly chosen: boolean
  /** Whether Tab stops here: at one row of the list. */
  readonly stop: boolean
  readonly onPress: (place: Place) => void
}

interface Listed {
  readonly onKeyDown: (event: KeyboardEvent) => void
  readonly choice: (place: Place) => Chooses
}

/** The rows of `order`, of which `chosen` is; `onChoose` for a row the arrows come to, `onPress` for one pressed. */
export function listed(order: readonly Place[], chosen: Place, onChoose: (place: Place) => void, onPress: (place: Place) => void): Listed {
  const onKeyDown = (event: KeyboardEvent) => {
    const by = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
    const next = by === 0 ? undefined : order[order.findIndex((place) => samePlace(place, chosen)) + by]
    if (next === undefined) return
    event.preventDefault()
    onChoose(next)
    document.getElementById(placeId(next))?.focus()
  }
  // The row chosen, or the first where none of these is.
  const stop = order.find((place) => samePlace(place, chosen)) ?? order[0]
  return {
    onKeyDown,
    choice: (place) => ({ place, chosen: samePlace(place, chosen), stop: stop !== undefined && samePlace(place, stop), onPress }),
  }
}

/** The control of a row, which a keyboard presses; a pointer may press the row anywhere, so the row hears both. `why` is the id of what is said with it. */
export function Choice({ place, chosen, stop, why, children }: Omit<Chooses, 'onPress'> & { readonly why?: string | undefined; readonly children: ReactNode }) {
  return (
    <button type="button" id={placeId(place)} aria-current={chosen} aria-describedby={why} tabIndex={stop ? 0 : -1}>
      {children}
    </button>
  )
}
