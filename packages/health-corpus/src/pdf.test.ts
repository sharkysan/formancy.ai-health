import { readFileSync } from 'node:fs'
import { PROVED_PDF_PRODUCERS, toDocumentReference } from '@formancy/health-document'
import { validateReport } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { referralContext, referralDocumentContext, REPORT_PRODUCER } from './documents.js'
import { renderReferral } from './pdf.js'
import { REFERRAL_DATA, REFERRAL_REPORT } from './referral.js'

const pdf = await renderReferral()
const pdfa = await renderReferral('PDF/A-2b')
const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { dependencies: Record<string, string> }

/** What health-document says of `bytes` declared as `declared`: every refusal as `rule path`, or none. */
const refused = (declared: { profile: 'PDF' | 'PDF/A-1b' | 'PDF/A-2b'; producer?: string }, bytes: Uint8Array) => {
  const result = toDocumentReference({ bytes, ...declared }, referralContext('data'))
  return result.ok ? [] : result.refusals.map((refusal) => `${refusal.rule} ${refusal.path}`)
}

describe("the corpus's PDF", () => {
  // The definition is one Report's own validator accepts: a corpus report
  // Report refuses would prove nothing about the PDFs Report makes.
  test("is of a report Report's validator accepts", () => {
    const outcome = validateReport(REFERRAL_REPORT)
    expect(outcome.valid ? [] : outcome.errors.map((error) => `${error.code} ${error.path}`)).toEqual([])
  })

  // Rendered by @formancy/report-render-pdf 0.3.0's Node entry: a PDF, by
  // its first and last lines, of the size a one-page letter in one
  // embedded font has. What its pages say is Report's to prove, on the
  // PDF, with PDF.js (formancy.ai-report 0003).
  test('renders as a PDF', () => {
    const text = Buffer.from(pdf).toString('latin1')
    expect(text.startsWith('%PDF-1.3\n')).toBe(true)
    expect(text.endsWith('\n%%EOF\n')).toBe(true)
    expect(pdf.length).toBeGreaterThan(1_000)
  })

  // Report says the same document renders to the same bytes, its creation
  // date the caller's: the corpus rests on it, since the Bundle that
  // carries the PDF is asserted byte for byte.
  test('renders to the same bytes every time', async () => {
    expect(Buffer.from(await renderReferral()).equals(Buffer.from(pdf))).toBe(true)
  })

  // health-document's check of a plain PDF accepts what Report's renderer
  // writes: a header it knows and %%EOF on a line of its own.
  test('is a plain PDF to health-document', () => {
    const result = toDocumentReference({ bytes: pdf, profile: 'PDF' }, referralContext('data'))
    expect(result.ok).toBe(true)
  })

  // The acceptance: a declared PDF profile without proof is refused. No
  // gate here judged a PDF/A-1b of any producer, so the letter declared one
  // is refused, naming the declaration and nothing of the PDF.
  test('declared PDF/A-1b, is refused as unproved', () => {
    expect(refused({ profile: 'PDF/A-1b', producer: REPORT_PRODUCER }, pdf)).toEqual(['unproved pdf.profile'])
  })

  // The realistic mistake 0019 catches: Report's letter drawn without
  // `pdfa: '2b'`, declared PDF/A-2b and naming Report as its producer. Its
  // own metadata identifies no PDF/A, and a receiver would be told of one
  // PDF and given another.
  test("drawn plain and declared PDF/A-2b with Report's producer, is refused for what its bytes say", () => {
    expect(refused({ profile: 'PDF/A-2b', producer: REPORT_PRODUCER }, pdf)).toEqual(['mismatch pdf.bytes'])
  })

  // The corpus's report must render: data Report refuses stops the corpus
  // loudly, naming each error's code and place and none of the data -- the
  // letter's names are made up, and a host's would not be.
  test("refused by Report, stops naming each error's code and place, and no value", async () => {
    const { patient: _left, ...header } = REFERRAL_DATA.header ?? {}
    const stopped = renderReferral('PDF', { ...REFERRAL_DATA, header })
    await expect(stopped).rejects.toThrow(/data missing-field at \/header\/patient/)
    await expect(stopped).rejects.not.toThrow(/Synthetica|Probus/)
  })

  // And a PDF health-document refuses stops it the same way, before any
  // document is assembled of it.
  test('refused by health-document, stops before a document is assembled', () => {
    expect(() => referralDocumentContext({ pdf: new Uint8Array([0x25]), placement: 'data' })).toThrow(
      /refused the corpus's DocumentReference: pdf\.bytes: its bytes/,
    )
  })
})

describe("the corpus's PDF/A-2b", () => {
  // Report 0.3.0 draws PDF/A-2b when asked (formancy.ai-report 0057), to
  // the same bytes each time, as it does a plain PDF: the register holds
  // both renders, and a render that drew the plain letter when asked for
  // 2b would leave the corpus declaring a PDF/A it does not carry.
  test('renders as PDF/A-2b when asked, and the same bytes every time', async () => {
    const again = await renderReferral('PDF/A-2b')
    expect(Buffer.from(again).equals(Buffer.from(pdfa))).toBe(true)
    expect(Buffer.from(pdfa).equals(Buffer.from(pdf))).toBe(false)
    const text = Buffer.from(pdfa).toString('latin1')
    expect(text.startsWith('%PDF-')).toBe(true)
    expect(text.endsWith('\n%%EOF\n')).toBe(true)
  })

  // The acceptance: the letter Report drew with `pdfa: '2b'`, declared
  // PDF/A-2b and naming Report's renderer as the host would, is attached
  // -- the producer the gate proved, and bytes that say so themselves.
  test("declared PDF/A-2b with Report's producer, is attached", () => {
    expect(refused({ profile: 'PDF/A-2b', producer: REPORT_PRODUCER }, pdfa)).toEqual([])
  })

  // The producer the corpus names is the Report release it renders with,
  // and one health-document admits: a Report moved in this manifest and
  // not in the producer would declare the new render by the old name.
  test('names the producer health-corpus renders with, one health-document admits', () => {
    expect(REPORT_PRODUCER).toBe(`@formancy/report-render-pdf@${manifest.dependencies['@formancy/report-render-pdf'] ?? 'none'}`)
    expect(PROVED_PDF_PRODUCERS['PDF/A-2b']).toContain(REPORT_PRODUCER)
  })
})
