// The referral letter's PDFs by the bytes docs/release/letter.json
// registers (0008, 0012, 0019): what `@formancy/health-corpus` renders with
// Formancy Report, plain and as PDF/A-2b, which the validator gate judges
// inside the corpus's document Bundles, veraPDF judges as PDF/A-2b, and the
// demo's build carries into its page.
//
// The PDFs are rendered on whatever machine runs the gate or builds the
// demo -- GitHub's runner, Cloudflare's build image, a desktop -- by
// Report's renderer and the zlib of that machine's Node, and health-corpus's
// own tests prove the same bytes only within one process. So every reader
// takes the letters through `registeredLetters`, which refuses a render
// that is not the registered one, by its size and SHA-256: a machine that
// renders one otherwise stops the gate or the build, rather than one PDF
// being judged and another served. Held by scripts/validator/letter.test.mjs.

import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..')

export const LETTER = 'docs/release/letter.json'

const SHA256 = /^[0-9a-f]{64}$/
/** A released version and nothing else, as health-corpus's manifest names Report's. */
const EXACT = /^\d+\.\d+\.\d+$/

/** What the register holds a render of, as health-corpus draws the letter: `LETTER_PROFILES`, which the test holds this to. */
export const LETTER_RENDERS = Object.freeze(['PDF', 'PDF/A-2b'])

/** The register, parsed. */
export const readLetter = (root = repo) => JSON.parse(readFileSync(join(root, LETTER), 'utf8'))

/** The SHA-256 of `bytes`, as 64 lowercase hex digits. */
export const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex')

/**
 * What is wrong with the register, as sentences: renders other than the
 * letter's PDF and PDF/A-2b, a size that is none, a hash that is not one,
 * or a renderer not named as Formancy Report's packages, each at an exact
 * release.
 */
export function letterRegisterProblems(letter) {
  const problems = []
  const renders = letter?.renders
  const held = typeof renders === 'object' && renders !== null && !Array.isArray(renders) ? Object.keys(renders) : []
  if (held.length !== LETTER_RENDERS.length || LETTER_RENDERS.some((profile) => !held.includes(profile))) {
    problems.push(`${LETTER}: renders is not exactly the letter's PDF and PDF/A-2b renders`)
  } else {
    for (const profile of LETTER_RENDERS) {
      const render = renders[profile]
      if (!Number.isSafeInteger(render?.bytes) || render.bytes <= 0) problems.push(`${LETTER}: renders.${profile}.bytes is not a size`)
      if (typeof render?.sha256 !== 'string' || !SHA256.test(render.sha256))
        problems.push(`${LETTER}: renders.${profile}.sha256 is not 64 lowercase hex digits`)
    }
  }
  const by = letter?.renderedBy
  const named = typeof by === 'object' && by !== null && !Array.isArray(by) ? Object.entries(by) : []
  if (named.length === 0 || named.some(([name, version]) => !name.startsWith('@formancy/report-') || typeof version !== 'string' || !EXACT.test(version))) {
    problems.push(`${LETTER}: renderedBy is not Formancy Report's packages, each at an exact release`)
  }
  return problems
}

/** What is wrong with `pdf`, a render of the letter, against `render`, its entry in the register: its size, then its SHA-256, each as measured. */
export function letterProblems(pdf, render) {
  const problems = []
  if (pdf.length !== render.bytes) problems.push(`it is ${String(pdf.length)} bytes, where ${LETTER} registers ${String(render.bytes)}`)
  const hash = sha256(pdf)
  if (hash !== render.sha256) problems.push(`its SHA-256 is ${hash}, where ${LETTER} registers ${String(render.sha256)}`)
  return problems
}

/**
 * The letters `renderReferral` renders -- health-corpus's, as built, called
 * with each profile -- by profile, once each is shown to be the registered
 * bytes; throws, before anything uses them, when the register does not
 * hold or a render is another, naming which.
 *
 * @param {(profile: 'PDF' | 'PDF/A-2b') => Promise<Uint8Array>} renderReferral
 * @returns {Promise<{ readonly PDF: Uint8Array, readonly 'PDF/A-2b': Uint8Array }>}
 */
export async function registeredLetters(renderReferral, letter = readLetter()) {
  const wrong = letterRegisterProblems(letter)
  if (wrong.length > 0) throw new Error(`the letter's register does not hold:\n  - ${wrong.join('\n  - ')}`)
  /** @type {Record<string, Uint8Array>} */
  const letters = {}
  for (const profile of LETTER_RENDERS) {
    const pdf = await renderReferral(profile)
    const problems = letterProblems(pdf, letter.renders[profile])
    if (problems.length > 0) {
      throw new Error(
        `the ${profile} letter health-corpus rendered here is not the one ${LETTER} registers, so it is neither judged nor served: ${problems.join('; ')}. A letter rendered otherwise is measured where the gate runs and registered in a commit of its own`,
      )
    }
    letters[profile] = pdf
  }
  return /** @type {{ readonly PDF: Uint8Array, readonly 'PDF/A-2b': Uint8Array }} */ (letters)
}
