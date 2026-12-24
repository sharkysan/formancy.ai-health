/**
 * Whether the window is too narrow to hold the result beside the list: the
 * stylesheet's own breakpoint, where the result stands over the page
 * instead, and what is under it must not take the keyboard. Read from the
 * browser, which says when it changes.
 */
import { useSyncExternalStore } from 'react'

/** result.css's breakpoint, below which the result stands over the page, as narrow.test.ts holds it. */
export const NARROW = '(max-width: 56rem)'

function subscribe(changed: () => void): () => void {
  const query = globalThis.matchMedia?.(NARROW)
  query?.addEventListener('change', changed)
  return () => query?.removeEventListener('change', changed)
}

export const useNarrow = (): boolean => useSyncExternalStore(subscribe, () => globalThis.matchMedia?.(NARROW).matches ?? false)
