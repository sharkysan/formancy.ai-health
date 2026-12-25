/**
 * A dialog over the page, the browser's own: it keeps the keyboard, takes
 * Escape, and gives the keyboard back to what opened it (0039).
 */
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Icon } from './icons.js'

interface DialogProps {
  readonly heading: ReactNode
  /** The name of the control that closes it. */
  readonly close: string
  readonly onClose: () => void
  readonly children: ReactNode
}

/** Drawn, it is open; closed, by whichever way, it says so and is drawn no more. */
export function Dialog({ heading, close, onClose, children }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const name = useId()
  useEffect(() => {
    const element = dialog.current
    if (element === null) return
    const from = document.activeElement
    if (!element.open) element.showModal()
    return () => {
      // Closed by the browser, on Escape, it has given the keyboard back already, and the page hears of it a frame later:
      // whoever has gone on since is not fetched back.
      if (!element.open) return
      element.close()
      // Taken out of the page while open, it gives the keyboard back to nothing in some browsers.
      if (from instanceof HTMLElement && from.isConnected) from.focus()
    }
  }, [])
  return (
    <dialog
      className="dialog"
      aria-labelledby={name}
      ref={dialog}
      // The browser says so a task after it closed one, and React opens one twice as it develops a page: closed is what is closed now.
      onClose={() => {
        if (dialog.current?.open !== true) onClose()
      }}
    >
      <header>
        <h2 id={name}>{heading}</h2>
        <button type="button" className="tool" aria-label={close} title={close} onClick={onClose}>
          <Icon name="close" />
        </button>
      </header>
      {children}
    </dialog>
  )
}
