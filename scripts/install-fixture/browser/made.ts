/*
 * A browser host's program (0044): what a page makes with the packed
 * packages, as one text, the same wherever it runs.
 *
 * Copied into a temporary npm project by install-test.mjs, installed from
 * the packed tarballs, and type-checked with skipLibCheck OFF against the
 * DOM's types and none of Node's, so a declaration that names a `Buffer`,
 * or a module of Node's, fails there. It is then run three ways: under
 * Node, from the tarballs as npm unpacked them (node.mjs); and bundled by
 * Vite as a page's code is (vite.config.mjs), in each browser
 * scripts/browsers.mjs names (page.ts), where the text must be Node's,
 * byte for byte.
 *
 * What it makes is the validator gate's corpus: scripts/validator/corpus.mjs
 * itself, copied in beside it, handed these packages. So the forms hold
 * every field type and rule the packages map, the submissions every answer
 * type, and the documents every resource type and place for a PDF, which
 * scripts/validator/corpus.test.mjs holds the corpus to, and nothing here
 * says it a second time. Beside it, what the corpus does not hold: a PDF
 * read from a Blob, as a page holds one, and each package's refusal.
 */
import * as ch from '@formancy/health-ch'
import * as core from '@formancy/health-core'
import { Refusal, fromBase64Binary, integer, readJson, writeJson, type FhirJson } from '@formancy/health-core'
import { toDocumentBundle, toDocumentReference, type DocumentReferenceContext } from '@formancy/health-document'
import * as questionnaire from '@formancy/health-questionnaire'
import { corpus } from './corpus/corpus.mjs'
import * as documents from './corpus/documents.mjs'
import letters from './corpus/letters.json' with { type: 'json' }

const { toQuestionnaire } = questionnaire

/** A letter's bytes as a page holds a file a person chose, or a response's body: read from a Blob. */
async function fromBlob(base64: string): Promise<Uint8Array> {
  const file = new Blob([new Uint8Array(fromBase64Binary(base64, 'letter'))], { type: 'application/pdf' })
  return new Uint8Array(await file.arrayBuffer())
}

/**
 * The refusals `from` gave, as one text. The class is health-core's, which
 * a host branches on: a bundle that carried two copies of health-core would
 * fail the instanceof here, where every resource it writes would be right.
 */
function said(from: string, refusals: readonly unknown[]): string {
  if (refusals.length === 0) throw new Error(`${from} refused nothing`)
  const texts = refusals.map((refusal) => {
    if (!(refusal instanceof Refusal)) throw new Error(`${from} refused with something that is not health-core's Refusal`)
    return `${refusal.rule} at ${refusal.path}: ${refusal.message}`
  })
  return `refused by ${from}\t${texts.join('; ')}`
}

/** What each package refuses, a line each. */
function refused(pdf: Uint8Array): string[] {
  let counted: unknown
  try {
    integer('2147483648', 'Observation.valueInteger')
  } catch (error) {
    counted = error
  }
  // Typed as the parameter is, @formancy/spec's FormSchema as npm installed it.
  const form: Parameters<typeof toQuestionnaire>[0] = {
    specVersion: '4',
    id: 'intake',
    title: 'Intake',
    model: { fields: [{ key: 'drawn', type: 'signature' }] },
  }
  const signed = toQuestionnaire(form, { base: 'https://forms.synthetic.invalid', version: '1', status: 'active' })
  const context: DocumentReferenceContext = documents.referralContext('data')
  const unproved = toDocumentReference({ bytes: pdf, profile: 'PDF/A-1b' }, context)
  const whole = documents.referralDocumentContext({ pdf, placement: 'data' })
  const dangling = toDocumentBundle({ ...whole, entries: whole.entries.slice(1) })
  let digit: unknown
  try {
    ch.gln('9520000000012', 'context.author.practitioner.gln')
  } catch (error) {
    digit = error
  }
  return [
    said('health-core', [counted]),
    said('health-questionnaire', signed.ok ? [] : signed.refusals),
    said('health-document, of a PDF', unproved.ok ? [] : unproved.refusals),
    said('health-document, of a document', dangling.ok ? [] : dangling.refusals),
    said('health-ch', [digit]),
  ]
}

/** `resource` as a host writes it, once read back and written again to the same text: the reader runs where the writer does. */
function written(file: string, resource: FhirJson): string {
  const text = writeJson(resource)
  if (writeJson(readJson(text)) !== text) throw new Error(`readJson and writeJson did not round-trip ${file}`)
  return `${file}\t${text}`
}

/** Everything the program makes, a line each: what it is, a tab, and its text. FHIR JSON written by writeJson holds no line break. */
export async function made(): Promise<string> {
  const pdfs = { PDF: await fromBlob(letters.PDF), 'PDF/A-2b': await fromBlob(letters['PDF/A-2b']) }
  const entries = corpus({ core, questionnaire, documents, letters: pdfs, ch })
  return [...entries.map(({ file, resource }) => written(file, resource)), ...refused(pdfs.PDF)].join('\n')
}
