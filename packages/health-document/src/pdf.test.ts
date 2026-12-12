import { Refusals } from '@formancy/health-core'
import { describe, expect, test } from 'vitest'
import { checkPdf, PDF_PROFILES, PROVED_PDF_PRODUCERS, PROVED_PDF_PROFILES, type Pdf } from './pdf.js'
import { bytesOf, minimalPdf, PDFA_2B, pdfaPdf, PRODUCER } from './test-support.js'

/** What checkPdf says of `pdf`: the bytes it keeps, and every refusal as `rule path`. */
function checked(pdf: Pdf) {
  const refusals = new Refusals()
  const bytes = checkPdf(pdf, refusals)
  return { bytes, refused: refusals.list.map((refusal) => `${refusal.rule} ${refusal.path}`) }
}

describe('a plain PDF', () => {
  // What can be read without a parser, and is: the header ISO 32000 puts
  // on the first line and the end-of-file marker it puts on the last. A
  // PDF that has both is attached; nothing here says more of it.
  test.each(['%PDF-1.0', '%PDF-1.3', '%PDF-1.4', '%PDF-1.7', '%PDF-2.0'])('with the header %s is attached', (header) => {
    expect(checked({ bytes: minimalPdf(header), profile: 'PDF' })).toEqual({ bytes: minimalPdf(header), refused: [] })
  })

  // ISO 32000 ends a line with CR, LF or CR LF, and the last line may
  // have its end-of-line or not: each writer chooses.
  test.each([
    ['nothing', ''],
    ['LF', '\n'],
    ['CR', '\r'],
    ['CR LF', '\r\n'],
  ])('ending %%%%EOF with %s is attached', (_, after) => {
    expect(checked({ bytes: bytesOf(`%PDF-1.4\n%%EOF${after}`), profile: 'PDF' }).refused).toEqual([])
  })

  // Each of these is not what ISO 32000 calls a PDF's first and last
  // lines, and an attachment declared application/pdf would be bytes a
  // receiver's viewer refuses -- an HTML error page saved as .pdf, a
  // truncated download, a PDF with something appended after it.
  test.each([
    ['no bytes at all', ''],
    ['an HTML page', '<html>%%EOF\n'],
    ['a header after a byte-order mark', `${String.fromCharCode(0xef, 0xbb, 0xbf)}%PDF-1.4\n%%EOF\n`],
    ['a version ISO 32000 does not have', '%PDF-1.8\n%%EOF\n'],
    ['a version past 2.0', '%PDF-3.0\n%%EOF\n'],
    ['a header that runs on into the next line', '%PDF-1.4 %%EOF\n'],
    ['no end-of-file marker: a file cut short', '%PDF-1.4\n1 0 obj\n'],
    ['a marker that is not alone on its line', '%PDF-1.4\nx%%EOF\n'],
    ['bytes after the marker', '%PDF-1.4\n%%EOF\nappended'],
    ['an empty line after the marker', '%PDF-1.4\n%%EOF\n\n'],
  ])('refuses %s, as not a PDF', (_, text) => {
    expect(checked({ bytes: bytesOf(text), profile: 'PDF' })).toEqual({ bytes: undefined, refused: ['not-pdf pdf.bytes'] })
  })

  // A string of a PDF's text is not its bytes; neither is a Node Buffer's
  // shape copied into an object.
  test.each([
    ['a string', '%PDF-1.4\n%%EOF\n'],
    ['no bytes given', undefined],
    ['an array of numbers', [...bytesOf('%PDF-1.4\n%%EOF\n')]],
  ])('refuses %s, as not bytes', (_, bytes) => {
    expect(checked({ bytes, profile: 'PDF' } as never).refused).toEqual(['not-bytes pdf.bytes'])
  })

  // The bytes kept are a copy, taken once: a host that reused its buffer
  // after handing it over would otherwise change a document already
  // checked, hashed and encoded.
  test('is kept as a copy of the bytes, taken when checked', () => {
    const given = minimalPdf('%PDF-1.4')
    const kept = checkPdf({ bytes: given, profile: 'PDF' }, new Refusals())
    given.fill(0)
    expect(kept).toEqual(minimalPdf('%PDF-1.4'))
  })

  // Node's Buffer is a Uint8Array whose slice shares its memory rather
  // than copying it, and a Buffer is what a Node host reads a PDF into.
  // Copied by slice, a Buffer the host reused -- or changed from a getter
  // on the context, read after the check -- would put bytes nobody
  // checked into the attachment, hashed and encoded as the PDF.
  test("is kept as a copy of bytes whose slice shares their memory, as Node's Buffer's does", () => {
    const given = minimalPdf('%PDF-1.4')
    Object.defineProperty(given, 'slice', { value: () => given })
    const kept = checkPdf({ bytes: given, profile: 'PDF' }, new Refusals())
    given.fill(0)
    expect(kept).toEqual(minimalPdf('%PDF-1.4'))
  })

  // The bytes are copied by calling nothing they bring: a slice of the
  // host's own that answers with a PDF would have an HTML page attached
  // as one.
  test('is copied without calling anything the bytes bring', () => {
    const given = bytesOf('<html>not a pdf</html>')
    Object.defineProperty(given, 'slice', { value: () => minimalPdf('%PDF-1.4') })
    expect(checked({ bytes: given, profile: 'PDF' })).toEqual({ bytes: undefined, refused: ['not-pdf pdf.bytes'] })
  })
})

describe('the declared profile', () => {
  // veraPDF, in the validator gate, has judged one producer's PDF/A-2b and
  // no other level (0019), so every other PDF/A declaration is refused,
  // whatever the bytes say of themselves and whoever the host names as
  // their producer: a receiver that files a document as PDF/A because this
  // package said so would archive what nobody checked.
  test.each(PDF_PROFILES.filter((profile) => profile !== 'PDF' && profile !== 'PDF/A-2b'))(
    '%s, unproved, is refused, even from the proved producer',
    (profile) => {
      expect(checked({ bytes: pdfaPdf(), profile, producer: PRODUCER })).toEqual({ bytes: undefined, refused: ['unproved pdf.profile'] })
    },
  )

  // The lists are the claim the package makes: a plain PDF, and a PDF/A-2b
  // from the one producer a gate here proved writes it. Another entry is a
  // decision 0019 does not make, and pdfa.test.mjs holds the producer to
  // what the gate judged.
  test('accepts a plain PDF, and a PDF/A-2b from the one producer a gate here proved', () => {
    expect(PROVED_PDF_PRODUCERS).toEqual({ 'PDF/A-2b': ['@formancy/report-render-pdf@0.3.0'] })
    expect(PROVED_PDF_PROFILES).toEqual(['PDF', ...Object.keys(PROVED_PDF_PRODUCERS)])
  })

  // The list is the package's, read by every host in the process: one that
  // pushed its own producer into it would have every other host's PDF/A
  // declarations taken on that word.
  test('holds the list of producers frozen', () => {
    expect(Object.isFrozen(PROVED_PDF_PRODUCERS)).toBe(true)
    expect(Object.isFrozen(PROVED_PDF_PRODUCERS['PDF/A-2b'])).toBe(true)
    expect(Object.isFrozen(PROVED_PDF_PROFILES)).toBe(true)
  })

  // A profile nothing here names is not a lesser one: PDF/UA, a
  // misspelling, a lowercase pdf are each refused for what they are.
  test.each(['PDF/UA-1', 'pdf', 'PDF/A-2B', 'PDF/A'])('%s, unknown, is refused as unmapped', (profile) => {
    expect(checked({ bytes: minimalPdf('%PDF-1.4'), profile } as never).refused).toEqual(['unmapped pdf.profile'])
  })

  test('given as nothing, is refused as absent', () => {
    expect(checked({ bytes: minimalPdf('%PDF-1.4') } as never).refused).toEqual(['absent pdf.profile'])
  })

  // Every refusal at once: a host fixes both in one pass.
  test('is refused beside the bytes, both at once', () => {
    expect(checked({ bytes: bytesOf('not a pdf'), profile: 'PDF/A-1b' }).refused).toEqual(['unproved pdf.profile', 'not-pdf pdf.bytes'])
  })

  // Read from the object the host handed over, and from nothing else: a
  // pdf that is no object is refused for both of its parts.
  test('of a pdf that is no object, is refused with the bytes', () => {
    expect(checked(undefined as never).refused).toEqual(['absent pdf.profile', 'not-bytes pdf.bytes'])
  })
})

/** `head`, then `unit` `count` times, then `tail`, as bytes: a large PDF without a 10 MB string. */
function repeated(head: string, unit: string, count: number, tail: string): Uint8Array {
  const [first, middle, last] = [bytesOf(head), bytesOf(unit), bytesOf(tail)]
  const bytes = new Uint8Array(first.length + middle.length * count + last.length)
  bytes.set(first, 0)
  for (let index = 0; index < count; index += 1) bytes.set(middle, first.length + index * middle.length)
  bytes.set(last, bytes.length - last.length)
  return bytes
}

describe('a PDF/A-2b', () => {
  // The acceptance: the one producer a gate here proved writes PDF/A-2b,
  // named by the host, and bytes whose own XMP says part 2, conformance B.
  // Attached as the bytes handed over, and nothing of the declaration is
  // written: no output carries a producer.
  test('from the proved producer, whose XMP says part 2, conformance B, is attached', () => {
    expect(checked({ bytes: pdfaPdf(), profile: 'PDF/A-2b', producer: PRODUCER })).toEqual({ bytes: pdfaPdf(), refused: [] })
  })

  // A producer the host does not name is not taken from the bytes: their
  // own Producer is pdfmake's, which names neither Report nor a version.
  test('with no producer named, is refused as absent', () => {
    expect(checked({ bytes: pdfaPdf(), profile: 'PDF/A-2b' }).refused).toEqual(['absent pdf.producer'])
  })

  // Compared exactly, with no range and no normalisation: Report's browser
  // entry draws streams of another deflate, which nothing here judged; an
  // older release drew no PDF/A; a space, a capital or a bare library name
  // is not the producer the gate proved, and neither is a value that is not
  // a string.
  test.each([
    '@formancy/report-render-pdf/browser@0.3.0',
    '@formancy/report-render-pdf@0.2.0',
    '@formancy/report-render-pdf@0.3.0 ',
    '@Formancy/report-render-pdf@0.3.0',
    'pdfmake',
    42,
  ])('from %s, unproved, is refused', (producer) => {
    expect(checked({ bytes: pdfaPdf(), profile: 'PDF/A-2b', producer } as never)).toEqual({ bytes: undefined, refused: ['unproved pdf.producer'] })
  })

  // The realistic mistake: a Report render made without `pdfa: '2b'` and
  // declared PDF/A-2b. Its bytes identify no PDF/A at all, and the
  // declaration would tell a receiver of one PDF and give it another.
  test('of a plain render, which identifies no PDF/A, is refused as a mismatch', () => {
    expect(checked({ bytes: minimalPdf('%PDF-1.4'), profile: 'PDF/A-2b', producer: PRODUCER })).toEqual({
      bytes: undefined,
      refused: ['mismatch pdf.bytes'],
    })
  })

  // Each identification here is not exactly part 2, conformance B, in the
  // element form, every time it appears: another part or level, a
  // lowercase b, a space in the value, a part with no conformance, the
  // attribute form no proved producer writes, a later identification that
  // says otherwise, and an element never closed.
  test.each([
    '<pdfaid:part>3</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance>',
    '<pdfaid:part>2</pdfaid:part><pdfaid:conformance>A</pdfaid:conformance>',
    '<pdfaid:part>2</pdfaid:part><pdfaid:conformance>b</pdfaid:conformance>',
    '<pdfaid:part> 2</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance>',
    '<pdfaid:part>2</pdfaid:part>',
    '<pdfaid:conformance>B</pdfaid:conformance>',
    'pdfaid:part="2" pdfaid:conformance="B"',
    '<pdfaid:part>2</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance><pdfaid:part>3</pdfaid:part>',
    '<pdfaid:part>2<pdfaid:conformance>B</pdfaid:conformance>',
  ])('whose XMP says %s, is refused as a mismatch', (xmp) => {
    expect(checked({ bytes: pdfaPdf({ xmp }), profile: 'PDF/A-2b', producer: PRODUCER }).refused).toEqual(['mismatch pdf.bytes'])
  })

  // An incremental update writes the XMP again: two identifications that
  // agree are one claim.
  test('whose XMP identifies it twice, alike, is attached', () => {
    expect(checked({ bytes: pdfaPdf({ xmp: `${PDFA_2B}\n${PDFA_2B}` }), profile: 'PDF/A-2b', producer: PRODUCER }).refused).toEqual([])
  })

  // Bytes that are no PDF are refused as that, and nothing in them is read
  // further: an identification inside an HTML page is no PDF/A.
  test('of bytes that are no PDF, is refused as not a PDF, and its XMP is not read', () => {
    expect(checked({ bytes: bytesOf(PDFA_2B), profile: 'PDF/A-2b', producer: PRODUCER }).refused).toEqual(['not-pdf pdf.bytes'])
  })

  // One thing at a time: a producer nothing proved is the refusal, and the
  // bytes are not read for a claim the declaration cannot carry anyway.
  test('from an unproved producer, is refused for the producer alone, its XMP unread', () => {
    expect(checked({ bytes: minimalPdf('%PDF-1.4'), profile: 'PDF/A-2b', producer: 'pdfmake' }).refused).toEqual(['unproved pdf.producer'])
  })

  // Every refusal at once, the producer's beside the bytes'.
  test('with no producer and bytes that are no PDF, is refused for both', () => {
    expect(checked({ bytes: bytesOf('not a pdf'), profile: 'PDF/A-2b' }).refused).toEqual(['absent pdf.producer', 'not-pdf pdf.bytes'])
  })

  // The identification is read from the copy, as the size and the hash
  // are: a Buffer whose slice shares its memory, or answers with other
  // bytes, would have one PDF's identification judged and another's bytes
  // attached.
  test('reads the identification from the copy, not from the bytes handed over', () => {
    const given = pdfaPdf()
    Object.defineProperty(given, 'slice', { value: () => minimalPdf('%PDF-1.4') })
    const kept = checkPdf({ bytes: given, profile: 'PDF/A-2b', producer: PRODUCER }, new Refusals())
    given.fill(0)
    expect(kept).toEqual(pdfaPdf())
  })

  // A PDF is a person's record: a refusal of its identification says what
  // is wrong and quotes nothing of the bytes, the XMP's title among them.
  test('is refused quoting nothing of its bytes', () => {
    const refusals = new Refusals()
    checkPdf({ bytes: pdfaPdf({ xmp: '<dc:title>Synthetica</dc:title><pdfaid:part>3</pdfaid:part>' }), profile: 'PDF/A-2b', producer: PRODUCER }, refusals)
    expect(refusals.list.map((refusal) => refusal.rule)).toEqual(['mismatch'])
    for (const refusal of refusals.list) expect(refusal.message).not.toMatch(/Synthetica|pdfaid/)
  })

  // The scan is linear and bounded: 10 MB of openings that never close is
  // refused at the first, not searched for a close from each.
  test('stays linear over 10 MB of openings that never close', () => {
    const bytes = repeated('%PDF-1.4\n', '<pdfaid:part>', 800_000, '\n%%EOF\n')
    expect(bytes.length).toBeGreaterThan(10_000_000)
    expect(checked({ bytes, profile: 'PDF/A-2b', producer: PRODUCER }).refused).toEqual(['mismatch pdf.bytes'])
  })

  // Every identification is read, however many there are: 10 MB of ones
  // that agree, then one that does not, is refused for that one, in one
  // pass.
  test('reads every identification over 10 MB, and refuses the last one that disagrees', () => {
    const bytes = repeated('%PDF-1.4\n', PDFA_2B, 150_000, '<pdfaid:part>3</pdfaid:part>\n%%EOF\n')
    expect(bytes.length).toBeGreaterThan(10_000_000)
    expect(checked({ bytes, profile: 'PDF/A-2b', producer: PRODUCER }).refused).toEqual(['mismatch pdf.bytes'])
  })
})

describe('a producer beside a plain PDF', () => {
  // A plain PDF needs no producer, and the one named is not read: it
  // decides nothing there and no output carries it.
  test('is attached, and not read', () => {
    expect(checked({ bytes: minimalPdf('%PDF-1.4'), profile: 'PDF', producer: 42 } as never)).toEqual({
      bytes: minimalPdf('%PDF-1.4'),
      refused: [],
    })
  })
})
