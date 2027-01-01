/**
 * The ways a visitor opens a form of their own (0039): a file chosen, its
 * JSON pasted, or a file let go anywhere on the page. Read here, in the
 * browser, and by nothing else; what is no form is said to be none, and the
 * page behind stays as it was.
 */
import type { FormSchema } from '@formancy/spec'
import { useEffect, useId, useState } from 'react'
import { Dialog } from './dialog.js'
import { Icon } from './icons.js'
import { LARGEST, readForm, type Unopened } from './own.js'
import type { Words } from './words/index.js'

/** A form read, or why not; `unread` where the browser could not give the file's bytes. */
export type Taken = { readonly ok: true; readonly form: FormSchema } | { readonly ok: false; readonly why: Unopened | 'unread' }

/** `file` read as a form. One larger than any form the page takes is not read at all. */
export async function formIn(file: File): Promise<Taken> {
  // A letter is one byte at least: more bytes than four a letter are more letters than the page takes.
  if (file.size > LARGEST * 4) return { ok: false, why: 'long' }
  try {
    return readForm(await file.text())
  } catch {
    return { ok: false, why: 'unread' }
  }
}

interface OpenFormProps {
  readonly heading: string
  /** What was wrong with the last file or text, let go on the page or given here. */
  readonly why: Unopened | 'unread' | undefined
  readonly onTaken: (taken: Taken) => void
  readonly onFile: (file: File) => void
  readonly onClose: () => void
  readonly words: Words
}

export function OpenForm({ heading, why, onTaken, onFile, onClose, words }: OpenFormProps) {
  const [pasted, setPasted] = useState('')
  const said = useId()
  const { open } = words
  return (
    <Dialog heading={heading} close={words.results.close} onClose={onClose}>
      <form
        className="opener"
        onSubmit={(event) => {
          event.preventDefault()
          onTaken(readForm(pasted))
        }}
      >
        <label className="file">
          <Icon name="file" />
          <span>
            <strong>{open.file}</strong>
            <span>{open.orLetGo}</span>
          </span>
          <input
            type="file"
            accept="application/json,.json"
            onChange={(event) => {
              const [file] = event.target.files ?? []
              // The same file chosen again, changed in an editor meanwhile, is a change all the same.
              event.target.value = ''
              if (file !== undefined) onFile(file)
            }}
          />
        </label>
        <label className="field">
          <span>{open.paste}</span>
          <textarea
            rows={6}
            spellCheck={false}
            autoComplete="off"
            value={pasted}
            aria-describedby={why === undefined ? undefined : said}
            onChange={(event) => {
              const next = event.target.value
              // A file larger than any form the page takes is not read: a paste that long is not kept either.
              if (next.length > LARGEST) {
                onTaken({ ok: false, why: 'long' })
                return
              }
              setPasted(next)
            }}
          />
        </label>
        {why === undefined ? null : (
          <p className="wrong" id={said} role="alert">
            {open.why[why]}
          </p>
        )}
        <p className="aside">{open.stays}</p>
        <button type="submit" className="primary" disabled={pasted.trim() === ''}>
          {open.go}
        </button>
      </form>
    </Dialog>
  )
}

/** A file let go anywhere on the page; and whether one is held over it. Without this the browser would leave the page for the file. */
export function useLetGo(onFile: (file: File) => void): boolean {
  const [over, setOver] = useState(false)
  useEffect(() => {
    const holdsFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') === true
    const onOver = (event: DragEvent) => {
      if (!holdsFiles(event)) return
      event.preventDefault()
      setOver(true)
    }
    const onLeave = (event: DragEvent) => {
      // Out of the window, and not from one part of the page to another.
      if (event.relatedTarget === null) setOver(false)
    }
    const onDrop = (event: DragEvent) => {
      if (!holdsFiles(event)) return
      event.preventDefault()
      setOver(false)
      const [file] = event.dataTransfer?.files ?? []
      if (file !== undefined) onFile(file)
    }
    document.addEventListener('dragover', onOver)
    document.addEventListener('dragleave', onLeave)
    document.addEventListener('drop', onDrop)
    return () => {
      document.removeEventListener('dragover', onOver)
      document.removeEventListener('dragleave', onLeave)
      document.removeEventListener('drop', onDrop)
    }
  }, [onFile])
  return over
}
