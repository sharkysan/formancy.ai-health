/**
 * What jsdom lacks that the page uses: object URLs, for its downloads,
 * scrolling an element into view, for the read-out's ways to a field, and
 * a dialog's opening and closing.
 *
 * Each Blob gets an address of its own, and the suite reads a link's bytes
 * back by it (`blobAt`), as a browser would save them. jsdom lays nothing
 * out, so a scroll moves nothing: each is kept, the element and how it was
 * asked to stand (`scrolled`), for the suite to read which was scrolled and
 * how; where it then stands is the browser gate's to measure.
 */
const blobs = new Map<string, Blob>()
let made = 0

URL.createObjectURL = (blob: Blob): string => {
  made += 1
  const url = `blob:health-demo/${String(made)}`
  blobs.set(url, blob)
  return url
}

URL.revokeObjectURL = (url: string): void => {
  blobs.delete(url)
}

/** The Blob a link's address names, while it is not revoked. */
export function blobAt(url: string): Blob | undefined {
  return blobs.get(url)
}

const scrolls: { readonly element: Element; readonly options: boolean | ScrollIntoViewOptions | undefined }[] = []

// A file of the suite run in Node's environment has no DOM, and nothing to scroll.
if (typeof Element !== 'undefined') {
  Element.prototype.scrollIntoView = function (this: Element, options?: boolean | ScrollIntoViewOptions): void {
    scrolls.push({ element: this, options })
  }
}

/** Every element scrolled into view so far, in order, with how it was asked to stand. */
export function scrolled(): readonly { readonly element: Element; readonly options: boolean | ScrollIntoViewOptions | undefined }[] {
  return scrolls
}

// jsdom knows a dialog and neither opens nor closes one. Opened here, it is
// shown and closes on Escape, as a browser's does: at once, with the keyboard
// given back to what had it, and the page told so a moment later. That it
// keeps the keyboard from the page under it is the browser's, and the gate's
// to see.
if (typeof HTMLDialogElement !== 'undefined') {
  const closing = new WeakMap<HTMLDialogElement, { readonly onKeyDown: (event: KeyboardEvent) => void; readonly from: Element | null }>()
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement): void {
    this.open = true
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') this.close()
    }
    closing.set(this, { onKeyDown, from: document.activeElement })
    document.addEventListener('keydown', onKeyDown)
    this.querySelector<HTMLElement>('button, input, select, textarea')?.focus()
  }
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement): void {
    if (!this.open) return
    this.open = false
    const { onKeyDown, from } = closing.get(this) ?? {}
    if (onKeyDown !== undefined) document.removeEventListener('keydown', onKeyDown)
    if (from instanceof HTMLElement && from.isConnected) from.focus()
    setTimeout(() => this.dispatchEvent(new Event('close')))
  }
}
