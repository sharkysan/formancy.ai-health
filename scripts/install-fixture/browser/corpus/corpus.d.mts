/*
 * What scripts/validator/corpus.mjs, which the install gate copies in
 * beside this, takes and answers, as the browser host's program uses it.
 * The packages it is handed are typed by their published declarations.
 */
import type * as ch from '@formancy/health-ch'
import type * as core from '@formancy/health-core'
import type * as questionnaire from '@formancy/health-questionnaire'
import type * as documents from './documents.mjs'

export function corpus(packages: {
  readonly core: typeof core
  readonly questionnaire: typeof questionnaire
  readonly documents: typeof documents
  readonly letters: { readonly PDF: Uint8Array; readonly 'PDF/A-2b': Uint8Array }
  readonly ch: typeof ch
}): readonly { readonly file: string; readonly resource: core.FhirJson }[]
