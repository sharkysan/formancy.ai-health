import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { describe, expect, test } from 'vitest'
import { LETTER, LETTER_RENDERS, letterProblems, letterRegisterProblems, readLetter, registeredLetters, sha256 } from './letter.mjs'

/**
 * docs/release/letter.json, the referral letter's PDFs, plain and
 * PDF/A-2b, each by its size and SHA-256 (0008, 0012, 0019): the bytes the
 * validator gate judges inside the corpus's documents, and veraPDF judges
 * as PDF/A-2b, are the bytes the demo carries, on whichever machine
 * rendered them. Held three ways:
 *
 * - **The register's shape**, and that `renderedBy` is the Report releases
 *   health-corpus depends on: a Report moved without the letter measured
 *   again would leave a register naming a renderer that did not make its
 *   bytes.
 * - **This machine's renders** are the registered ones. `pnpm test:repo` runs
 *   it in the `verify` job, under the Node and on the image CI's other jobs
 *   run, so a Node of CI's that renders the letter otherwise fails there.
 *   Cloudflare's build of the demo runs on another machine and another
 *   Node -- `.node-version` names a major, and each installs its own patch
 *   of it -- and nothing here runs there: its build is the first to render
 *   the letter on that Node, and the plugin refuses another render there,
 *   which RELEASING.md's check of a deploy reads the build's log for.
 * - **`registeredLetters`**, which the gate and the demo's build take the
 *   letters through, hands over the registered bytes and refuses others
 *   before anything uses them, naming which render, on fixtures.
 *
 * It reads `packages/health-corpus/dist`, so it needs `pnpm build`, as the
 * corpus guard does.
 */
const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const CORPUS = join(repo, 'packages', 'health-corpus', 'dist', 'index.mjs')
if (!existsSync(CORPUS)) throw new Error('scripts/validator/letter.test.mjs reads health-corpus as built: run pnpm build first')
const { LETTER_PROFILES, renderReferral } = await import(pathToFileURL(CORPUS).href)
const letter = readLetter(repo)
const manifest = JSON.parse(readFileSync(join(repo, 'packages', 'health-corpus', 'package.json'), 'utf8'))

/** A render's entry for `bytes`. */
const render = (bytes) => ({ bytes: bytes.length, sha256: sha256(bytes) })

/** A register of a plain `bytes` and a PDF/A-2b `pdfa`, well formed, for fixtures to break one field of. */
const registered = (bytes, pdfa = bytes, fields = {}) => ({
  renderedBy: { '@formancy/report-render-pdf': '0.3.0' },
  renders: { PDF: render(bytes), 'PDF/A-2b': render(pdfa) },
  ...fields,
})

/** A PDF of `text`, by its bytes alone: nothing here reads it as one. */
const bytesOf = (text) => new Uint8Array(Buffer.from(text, 'latin1'))

describe('the letter register', () => {
  // A malformed register holds no render to anything: a size that is a
  // string, or a hash in capitals, would refuse every render or none.
  test('is a size and a SHA-256 for each render, and the Report releases that rendered them', () => {
    expect(letterRegisterProblems(letter)).toEqual([])
  })

  // The renders the register holds are the ones health-corpus draws: a
  // profile the corpus draws and the register does not hold would reach
  // the gate and the demo unchecked, and one the register holds and the
  // corpus does not draw would be checked against nothing.
  test('holds exactly the renders health-corpus draws', () => {
    expect(LETTER_RENDERS).toEqual([...LETTER_PROFILES])
    expect(Object.keys(letter.renders)).toEqual([...LETTER_PROFILES])
  })

  // The register says which renderer made its bytes. A Report moved in
  // health-corpus's manifest and not here would leave it naming a release
  // that did not make them, while the next render, by the new one, is
  // refused for bytes nobody registered.
  test('names exactly the Report releases health-corpus renders with, as its manifest declares them', () => {
    const report = Object.fromEntries(Object.entries(manifest.dependencies).filter(([name]) => name.startsWith('@formancy/report-')))
    expect(Object.keys(report).length, 'health-corpus declares no Report package, so this compares nothing').toBeGreaterThan(0)
    expect(letter.renderedBy).toEqual(report)
  })

  // The letters this machine renders are the ones the register names,
  // byte for byte, so the validator judged and the demo serves the same
  // PDFs (0012), and veraPDF judged the PDF/A-2b a host is told is one
  // (0019). A Node, a zlib or a Report that renders either otherwise fails
  // here.
  test.each(['PDF', 'PDF/A-2b'])('is the %s letter health-corpus renders on this machine', async (profile) => {
    expect(letterProblems(await renderReferral(profile), letter.renders[profile])).toEqual([])
  })

  // Each refusal names what it measured and what is registered: one byte
  // more changes both, and one byte changed in place changes the hash
  // alone, which a check of the size alone would not see.
  test('refuses a render of another size or another hash, saying what each is', () => {
    const pdf = bytesOf('%PDF-1.3\n%%EOF\n')
    const register = render(pdf)
    expect(letterProblems(pdf, register)).toEqual([])
    const longer = bytesOf('%PDF-1.3\n%%EOF\n\n')
    expect(letterProblems(longer, register)).toEqual([
      `it is 16 bytes, where ${LETTER} registers 15`,
      `its SHA-256 is ${sha256(longer)}, where ${LETTER} registers ${register.sha256}`,
    ])
    const changed = bytesOf('%PDF-1.4\n%%EOF\n')
    expect(letterProblems(changed, register)).toEqual([`its SHA-256 is ${sha256(changed)}, where ${LETTER} registers ${register.sha256}`])
  })

  // A register that names no size, no hash or a renderer at a range would
  // be held to nothing, or to whatever release a range resolves to.
  test('refuses a register whose size, hash or renderer is none', () => {
    const pdf = bytesOf('%PDF-1.3\n%%EOF\n')
    const withRender = (entry) => registered(pdf, pdf, { renders: { PDF: render(pdf), 'PDF/A-2b': entry } })
    expect(letterRegisterProblems(withRender({ ...render(pdf), bytes: '15' }))).toEqual([`${LETTER}: renders.PDF/A-2b.bytes is not a size`])
    expect(letterRegisterProblems(withRender({ ...render(pdf), sha256: sha256(pdf).toUpperCase() }))).toEqual([
      `${LETTER}: renders.PDF/A-2b.sha256 is not 64 lowercase hex digits`,
    ])
    expect(letterRegisterProblems(withRender({ bytes: pdf.length }))).toEqual([`${LETTER}: renders.PDF/A-2b.sha256 is not 64 lowercase hex digits`])
    const renderer = [`${LETTER}: renderedBy is not Formancy Report's packages, each at an exact release`]
    for (const renderedBy of [undefined, {}, ['@formancy/report-render-pdf'], { '@formancy/report-render-pdf': '^0.1.0' }, { pdfmake: '0.2.20' }]) {
      expect(letterRegisterProblems(registered(pdf, pdf, { renderedBy }))).toEqual(renderer)
    }
  })

  // The register holds the plain letter and the PDF/A-2b, and nothing else:
  // one left out would let its render through unchecked, one more would
  // register a render nothing draws.
  test('refuses a register that leaves a render out, or holds another', () => {
    const pdf = bytesOf('%PDF-1.3\n%%EOF\n')
    const exactly = [`${LETTER}: renders is not exactly the letter's PDF and PDF/A-2b renders`]
    expect(letterRegisterProblems(registered(pdf, pdf, { renders: { PDF: render(pdf) } }))).toEqual(exactly)
    expect(letterRegisterProblems(registered(pdf, pdf, { renders: { PDF: render(pdf), 'PDF/A-2b': render(pdf), 'PDF/A-3b': render(pdf) } }))).toEqual(exactly)
    expect(letterRegisterProblems(registered(pdf, pdf, { renders: undefined }))).toEqual(exactly)
  })

  // What the gate and the demo's build call: the registered bytes are
  // handed over as rendered, each by its profile, and other bytes stop the
  // caller -- the gate before it writes a corpus, the build before it
  // writes a page -- saying which render, which register and what it
  // measured. A register that does not hold stops it before anything is
  // rendered.
  test('hands over the registered bytes, and stops the caller on others before anything uses them', async () => {
    const pdf = bytesOf('%PDF-1.3\n%%EOF\n')
    const pdfa = bytesOf('%PDF-1.7\n%%EOF\n')
    const drawing = (plain, twoB) => async (profile) => (profile === 'PDF/A-2b' ? twoB : plain)
    await expect(registeredLetters(drawing(pdf, pdfa), registered(pdf, pdfa))).resolves.toEqual({ PDF: pdf, 'PDF/A-2b': pdfa })
    const other = bytesOf('%PDF-1.4\n%%EOF\n')
    await expect(registeredLetters(drawing(other, pdfa), registered(pdf, pdfa))).rejects.toThrow(
      `the PDF letter health-corpus rendered here is not the one ${LETTER} registers, so it is neither judged nor served: its SHA-256 is ${sha256(other)}`,
    )
    await expect(registeredLetters(drawing(pdf, other), registered(pdf, pdfa))).rejects.toThrow(
      `the PDF/A-2b letter health-corpus rendered here is not the one ${LETTER} registers, so it is neither judged nor served: its SHA-256 is ${sha256(other)}`,
    )
    let rendered = false
    const draw = async () => {
      rendered = true
      return pdf
    }
    await expect(
      registeredLetters(draw, registered(pdf, pdfa, { renders: { PDF: { ...render(pdf), sha256: 'none' }, 'PDF/A-2b': render(pdfa) } })),
    ).rejects.toThrow(`${LETTER}: renders.PDF.sha256 is not 64 lowercase hex digits`)
    expect(rendered).toBe(false)
  })
})
