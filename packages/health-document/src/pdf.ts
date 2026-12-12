/**
 * A PDF the host hands over, and what it declares the PDF to be.
 *
 * The bytes come from the host: in practice from Formancy Report, which
 * health-corpus proves, but from any producer, since this package does not
 * depend on the renderer (plan section 9). The declaration is checked,
 * never assumed (0008, 0019):
 *
 * - **A profile is proved or refused.** The host says what the PDF is: a
 *   plain PDF, or one of the PDF/A conformance levels ISO 19005 defines.
 *   PDF/A is what the Swiss and German records ask for, and a receiver
 *   archives a document as one because its sender said so. A PDF/A is
 *   attached only as a level a gate here has proved a producer writes,
 *   and only from that producer, named by the host: veraPDF, in the
 *   validator gate, judges the corpus's letter as Formancy Report 0.3.0's
 *   Node renderer draws it with `pdfa: '2b'`, decoded from the Bundles
 *   this package wrote, and finds it PDF/A-2b (0019). That is
 *   `PROVED_PDF_PRODUCERS`, and every other declaration is refused,
 *   naming why, whatever the bytes claim of themselves. A name that is no
 *   profile here, PDF/UA among them, is refused as unmapped. The producer
 *   is the host's word, compared exactly: the bytes' own Producer names
 *   pdfmake, neither Report nor a version. Nothing here writes a profile
 *   or a producer into a resource.
 * - **A PDF/A says so itself.** A PDF declared PDF/A-2b must identify
 *   itself as part 2, conformance B, in the element form of XMP's PDF/A
 *   identification schema that PDFKit, under Report, writes uncompressed:
 *   every `<pdfaid:part>` reads exactly `2` and every
 *   `<pdfaid:conformance>` exactly `B`, and there is one of each at least.
 *   That catches a render made without `pdfa: '2b'` and declared PDF/A-2b
 *   anyway. It is a linear scan of the bytes, one pass per element, with
 *   no regular expression and no decoding; it proves what the bytes say
 *   of themselves, not that the XMP found is the catalog's `/Metadata`,
 *   and not that the PDF conforms, which only a validator shows, and
 *   veraPDF shows of the corpus's letter alone. A forged identification
 *   passes: that is a lie, and the claim is the host's.
 * - **A plain PDF is checked only as far as no parser is needed**: its
 *   first line is a header ISO 32000 defines, `%PDF-1.0` to `%PDF-1.7` or
 *   `%PDF-2.0`, at the first byte, and its last line is `%%EOF` alone,
 *   ended by one end-of-line or by nothing. That tells a PDF from an HTML
 *   error page, a truncated download or bytes appended to a PDF; it does
 *   not tell a well-formed PDF from a broken one, which only a parser
 *   could, and parsing untrusted PDFs is no part of this package. ISO
 *   32000 lets a reader look for the header in the first 1024 bytes and
 *   the marker in the last; a writer puts each at the edge, and nothing
 *   is searched for here.
 *
 * The bytes are copied once, when checked, and every later step -- the
 * identification, the size, the hash, the base64 -- reads the copy. The
 * copy is made by Uint8Array's own constructor, which reads the bytes and
 * calls nothing the value brings: not its `slice`, which on Node's Buffer
 * shares the Buffer's memory instead of copying it.
 */
import { known, member, type Refusals } from '@formancy/health-core'

/** Where a refusal of the PDF points: what the host handed over. */
export const PDF = 'pdf'

/** What a host may declare a PDF to be: plain, or an ISO 19005 conformance level. */
export const PDF_PROFILES = [
  'PDF',
  'PDF/A-1a',
  'PDF/A-1b',
  'PDF/A-2a',
  'PDF/A-2b',
  'PDF/A-2u',
  'PDF/A-3a',
  'PDF/A-3b',
  'PDF/A-3u',
  'PDF/A-4',
  'PDF/A-4e',
  'PDF/A-4f',
] as const

export type PdfProfile = (typeof PDF_PROFILES)[number]

/** What a gate here has proved of a PDF/A profile: who writes it, and what a PDF of it says of itself. */
interface Proof {
  /** The producers, each as a host names the renderer it drew with: its import specifier and exact version. */
  readonly producers: readonly string[]
  /** ISO 19005's part and conformance, as XMP's `pdfaid:part` and `pdfaid:conformance` write them. */
  readonly part: string
  readonly conformance: string
}

/**
 * The PDF/A profiles a gate here has proved, each with its proof. One
 * profile, from one producer: Report 0.3.0's Node entry, which the corpus
 * renders through and veraPDF judges (0019). Its browser entry,
 * `@formancy/report-render-pdf/browser@0.3.0`, deflates its streams
 * otherwise and nothing here has judged its bytes, so it is not here.
 * `scripts/validator/pdfa.test.mjs` fails when this names other than the
 * Report release health-corpus renders with, or a profile the gate does
 * not judge.
 */
const PROOFS: Readonly<Partial<Record<PdfProfile, Proof>>> = {
  'PDF/A-2b': { producers: ['@formancy/report-render-pdf@0.3.0'], part: '2', conformance: 'B' },
}

/** The producers a gate here has proved write each PDF/A profile: what a host may name as `producer`. */
export const PROVED_PDF_PRODUCERS: Readonly<Partial<Record<PdfProfile, readonly string[]>>> = Object.freeze(
  Object.fromEntries(Object.entries(PROOFS).map(([profile, proof]) => [profile, Object.freeze([...proof.producers])])),
)

/**
 * The declarations this package attaches a PDF under: a plain PDF, which
 * needs no proof beyond the header and the trailer, and each PDF/A profile
 * a gate here has proved a producer writes.
 */
export const PROVED_PDF_PROFILES: readonly PdfProfile[] = Object.freeze(['PDF', ...(Object.keys(PROOFS) as PdfProfile[])])

/**
 * The PDF a host attaches: its bytes, what it declares them to be, and,
 * for a PDF/A, the producer it rendered them with, as
 * `PROVED_PDF_PRODUCERS` names it. A plain PDF's producer is not read.
 */
export interface Pdf {
  readonly bytes: Uint8Array
  readonly profile: PdfProfile
  readonly producer?: string
}

const KNOWN: ReadonlySet<unknown> = new Set(PDF_PROFILES)

/** ISO 32000's headers: PDF 1.0 to 1.7, and 2.0. */
const HEADERS = ['%PDF-1.0', '%PDF-1.1', '%PDF-1.2', '%PDF-1.3', '%PDF-1.4', '%PDF-1.5', '%PDF-1.6', '%PDF-1.7', '%PDF-2.0']

const CR = 0x0d
const LF = 0x0a
const MARKER = '%%EOF'

/** Whether `bytes` hold `text`, ASCII, at `at`. */
function holds(bytes: Uint8Array, text: string, at: number): boolean {
  if (at < 0 || at + text.length > bytes.length) return false
  for (let index = 0; index < text.length; index += 1) if (bytes[at + index] !== text.charCodeAt(index)) return false
  return true
}

const isEndOfLine = (byte: number | undefined) => byte === CR || byte === LF

/** Whether the first line is a header and the last `%%EOF` alone, as above. */
function looksLikeAPdf(bytes: Uint8Array): boolean {
  const header = HEADERS.find((text) => holds(bytes, text, 0))
  if (header === undefined || !isEndOfLine(bytes[header.length])) return false
  const last = bytes.length
  // One end-of-line after the marker, or none: CR LF, LF or CR.
  const after = bytes[last - 2] === CR && bytes[last - 1] === LF ? 2 : isEndOfLine(bytes[last - 1]) ? 1 : 0
  const marker = last - after - MARKER.length
  return marker > header.length && holds(bytes, MARKER, marker) && isEndOfLine(bytes[marker - 1])
}

/** The first place from `from` where `bytes` hold `text`, ASCII; -1 if none. */
function indexOf(bytes: Uint8Array, text: string, from: number): number {
  const first = text.charCodeAt(0)
  for (let at = from; at + text.length <= bytes.length; at += 1) if (bytes[at] === first && holds(bytes, text, at)) return at
  return -1
}

/**
 * Whether `bytes` hold `<pdfaid:name>` at least once, and each one holds
 * exactly `value` and then its close. One forward pass: each opening is
 * read where it stands and never searched on from, so openings that never
 * close cost no more than any other bytes.
 */
function identifiesAs(bytes: Uint8Array, name: string, value: string): boolean {
  const open = `<pdfaid:${name}>`
  const rest = `${value}</pdfaid:${name}>`
  let found = false
  for (let at = indexOf(bytes, open, 0); at >= 0; at = indexOf(bytes, open, at + open.length + rest.length)) {
    if (!holds(bytes, rest, at + open.length)) return false
    found = true
  }
  return found
}

/**
 * The proof the bytes must carry, when the declaration is of a PDF/A a
 * gate here proved, from its proved producer; undefined, with every reason
 * in `refusals`, when it is refused, and for a plain PDF, whose producer
 * is not read. A producer nothing proved is refused before the bytes are
 * read for a claim the declaration cannot make anyway.
 */
function checkDeclaration(given: Partial<Pdf>, refusals: Refusals): Proof | undefined {
  const profile: unknown = given.profile
  const profileAt = member(PDF, 'profile')
  if (profile === undefined) return refusals.add('absent', profileAt)
  if (!KNOWN.has(profile)) return refusals.add('unmapped', profileAt)
  if (profile === 'PDF') return undefined
  const proof = PROOFS[profile as PdfProfile]
  if (proof === undefined) return refusals.add('unproved', profileAt)
  const producer: unknown = given.producer
  const producerAt = member(PDF, 'producer')
  if (producer === undefined) return refusals.add('absent', producerAt)
  if (typeof producer !== 'string' || !proof.producers.includes(producer)) return refusals.add('unproved', producerAt)
  return proof
}

/**
 * The PDF's bytes, copied, if they look like a PDF, their profile is one
 * this package attaches, from a producer it proved, and a PDF/A says so
 * itself; undefined otherwise, with every reason in `refusals`. Paths
 * start at `pdf`.
 */
export function checkPdf(pdf: Pdf, refusals: Refusals): Uint8Array | undefined {
  const given: Partial<Pdf> = typeof pdf === 'object' && pdf !== null ? pdf : {}
  const before = refusals.count
  // A member the PDF is not read for -- a file name, a title -- is the
  // host's to say elsewhere, and would be left out without a word.
  if (given === pdf) known(pdf, ['bytes', 'profile', 'producer'], PDF, refusals)
  const proof = checkDeclaration(given, refusals)
  const bytes: unknown = given.bytes
  const bytesAt = member(PDF, 'bytes')
  if (!(bytes instanceof Uint8Array)) return refusals.add('not-bytes', bytesAt)
  const copy = new Uint8Array(bytes)
  if (!looksLikeAPdf(copy)) return refusals.add('not-pdf', bytesAt)
  if (proof !== undefined && !(identifiesAs(copy, 'part', proof.part) && identifiesAs(copy, 'conformance', proof.conformance)))
    return refusals.add('mismatch', bytesAt)
  return refusals.count > before ? undefined : copy
}
