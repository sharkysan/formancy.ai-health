/**
 * The program that makes the Questionnaire of what is open, to read, to
 * copy and to download with the form it reads (0041).
 */
import type { QuestionnaireContext } from '@formancy/health-questionnaire'
import type { FormSchema } from '@formancy/spec'
import { useMemo } from 'react'
import { Copy } from './copy.js'
import { Download } from './download.js'
import { formText, programFiles, programOf } from './program.js'
import type { Words } from './words/index.js'

export function ProgramView({ form, context, words }: { readonly form: FormSchema; readonly context: QuestionnaireContext; readonly words: Words }) {
  const { program, text, files } = useMemo(() => ({ program: programOf(form, context), text: formText(form), files: programFiles(form) }), [form, context])
  return (
    <>
      <div className="with">
        <p>{words.program.intro}</p>
        <Download file={files.form} bytes={text} type="application/json">
          {words.resources.download(files.form)}
        </Download>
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
