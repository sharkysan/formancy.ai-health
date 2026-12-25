/** What a person takes along of a result: the bytes shown, as a file or on the clipboard, and how many of its lines the last change brought (0038). */
import { Copy } from './copy.js'
import { Download } from './download.js'
import type { Words } from './words/index.js'

interface TakeProps {
  readonly file: string
  readonly json: string
  readonly fresh: ReadonlySet<number>
  readonly words: Words
}

export function Take({ file, fresh, json, words }: TakeProps) {
  return (
    <div className="take">
      {fresh.size === 0 ? null : <p className="brought">{words.results.fresh(fresh.size)}</p>}
      <Download file={file} bytes={json} type="application/fhir+json">
        {words.resources.download(file)}
      </Download>
      <Copy text={json} label={words.results.copy} words={words.results} />
    </div>
  )
}
