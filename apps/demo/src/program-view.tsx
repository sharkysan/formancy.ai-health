/**
 * The program that makes the Questionnaire of what is open, to read, to
 * copy and to download with what it reads (0041): the form, and of a form of
 * the visitor's own that has observations, the answers (0048).
 */
import type { QuestionnaireContext } from '@formancy/health-questionnaire'
import type { FormSchema } from '@formancy/spec'
import { useMemo } from 'react'
import { Copy } from './copy.js'
import { Download } from './download.js'
import { answersFile } from './own.js'
import { answersText, formText, programFiles, programOf, type Taken } from './program.js'
import type { Words } from './words/index.js'

export interface ProgramViewProps {
  readonly form: FormSchema
  readonly context: QuestionnaireContext
  /** What the program goes on to take Observations out of: the measurements, or a form of the visitor's own once they say which fields are some. */
  readonly taken: Taken | undefined
  /** The answers as they stand, which a program that holds none of them reads. */
  readonly typed: unknown
  readonly words: Words
}

export function ProgramView({ form, context, taken, typed, words }: ProgramViewProps) {
  const { program, text, files } = useMemo(
    () => ({ program: programOf(form, context, taken), text: formText(form), files: programFiles(form) }),
    [form, context, taken],
  )
  const beside = taken?.answers === 'beside'
  return (
    <>
      <div className="with">
        <p>{taken === undefined ? words.program.intro : beside ? words.program.own : words.program.measured}</p>
        <Download file={files.form} bytes={text} type="application/json">
          {words.resources.download(files.form)}
        </Download>
        {beside ? (
          <Download file={answersFile(form)} bytes={answersText(typed)} type="application/json">
            {words.resources.download(answersFile(form))}
          </Download>
        ) : null}
      </div>
      <pre className="json program" lang="en" tabIndex={0} role="region" aria-label={words.program.code}>
        <code>{program}</code>
      </pre>
      <div className="take">
        <Download file={files.program} bytes={program} type="text/javascript">
          {words.resources.download(files.program)}
        </Download>
        <Copy text={program} label={words.program.copy} words={words.results} />
      </div>
    </>
  )
}
