// What a visitor takes along of the demo, in the browser, as part of the
// journey over the page's referral (gate-journey.mjs): the program that
// makes the Questionnaire with the form it reads (0041), every download and
// the clipboard (0038), and the letter's Bundle with its PDF in a Binary.
// Each is held to the bytes shown and to the validator gate's corpus, as a
// browser saves them: what the program makes, src/program.test.ts runs.

import * as core from '@formancy/health-core'
import { bring, downloaded, enter } from './gate-visitor.mjs'

const text = (bytes) => new TextDecoder().decode(bytes)
const sameBytes = (a, b) => Buffer.from(a).equals(Buffer.from(b))

/** The PDF `bundle`'s JSON carries where `placement` puts it, decoded. */
function carried(bundle, placement) {
  const entries = JSON.parse(bundle ?? '{"entry":[]}').entry.map(({ resource }) => resource)
  const data =
    placement === 'data'
      ? entries.find((resource) => resource.resourceType === 'DocumentReference')?.content?.[0]?.attachment?.data
      : entries.find((resource) => resource.resourceType === 'Binary')?.data
  return core.fromBase64Binary(data ?? '', 'data')
}

/** The program that makes the Questionnaire (0041), and the form it reads, as they are taken along; and the way to it, in view beside the others. */
async function programTaken({ check }, at) {
  const { page, w } = at
  await bring(at, 'program')
  const hidden = await page
    .getByRole('group', { name: w.results.label, exact: true })
    .evaluate((group) => ({ letters: group.scrollWidth - group.clientWidth, language: document.documentElement.lang }))
  check(
    'the way to each result and to the program is in view, with nothing to scroll',
    hidden.letters > 0 ? `${String(hidden.letters)}px are not, in ${hidden.language}` : null,
  )
  const shown = await page.getByRole('region', { name: w.program.code, exact: true }).textContent()
  const form = /from '\.\/([^']+)' with/.exec(shown)?.[1] ?? 'no form imported'
  const [program, read] = [await downloaded(page, page.getByRole('link', { name: /\.mjs/ })), await downloaded(page, at.link(form))]
  check(
    'the program downloads as it is shown, and the form it imports under the name it imports',
    text(program.bytes) === shown && read.name === form && Array.isArray(JSON.parse(text(read.bytes)).model?.fields)
      ? null
      : `${program.name} or ${read.name} is not`,
  )
}

/** Every download of a result, then the letter's PDF, whose bytes it answers; and the clipboard. */
async function downloads({ check }, at) {
  const { page, w, files, expected } = at
  const wrong = []
  for (const result of at.results) {
    await bring(at, result)
    const file = at.corpus[result]
    const got = await downloaded(page, at.link(file))
    if (got.name !== file || text(got.bytes) !== (await at.bytesOf(result)) || text(got.bytes) !== expected.files[file]) wrong.push(file)
  }
  check(
    'every resource downloads as the file of its name, holding the bytes shown, which are the corpus’s',
    wrong.length === 0 ? null : `not so: ${wrong.join(', ')}`,
  )
  await enter(at.button(w.results.copy))
  const [copied, refused] = [w.results.copied, w.results.notCopied].map((said) => page.getByText(said, { exact: true }))
  await copied.or(refused).waitFor()
  const said = (await copied.count()) === 1
  // Read back where the browser lets the gate (browser-test.mjs grants it in Chromium, the one that takes the grant).
  const held = at.readsClipboard && said ? await page.evaluate(() => navigator.clipboard.readText()) : null
  check(
    'the copy control puts the bytes shown on the clipboard, and says so',
    said && (held === null || held === (await at.bytesOf('letter')))
      ? null
      : said
        ? 'the clipboard holds other bytes'
        : 'the browser refused, and the page says so',
  )
  const letter = await downloaded(page, at.link(at.pdfFile))
  const isPdf = text(letter.bytes.subarray(0, 5)) === '%PDF-' && sameBytes(letter.bytes, expected.pdf)
  check(
    'the letter downloads as the PDF the register holds, the bytes its Bundle carries in the attachment',
    isPdf && sameBytes(carried(expected.files[files.letter.data], 'data'), letter.bytes)
      ? null
      : isPdf
        ? 'the attachment holds other bytes'
        : 'it is not the registered PDF',
  )
  return letter.bytes
}

/** The letter's PDF in a Binary beside the DocumentReference, chosen from the keyboard; `pdf` the bytes the letter downloaded as. */
async function inABinary({ check }, at, pdf) {
  const { page, w, files, expected } = at
  await page.getByRole('radio', { name: w.letter.data, exact: true }).focus()
  await page.keyboard.press('ArrowDown')
  await page.getByRole('radio', { name: w.letter.binary, exact: true, checked: true }).waitFor()
  const binary = await at.bytesOf('letter')
  const saved = await downloaded(page, at.link(files.letter.binary))
  const held = binary === expected.files[files.letter.binary] && sameBytes(carried(binary, 'binary'), pdf) && text(saved.bytes) === binary
  check(
    'in a Binary, the letter’s Bundle is the corpus entry, carries the PDF, and downloads as itself',
    held ? null : 'the Bundle, its Binary or its download is not so',
  )
}

/** All of it, after which the letter is what is shown. `measured` says the layout and axe of a state, under its name. */
export async function takenAlong(gate, at, measured) {
  await programTaken(gate, at)
  await measured('program')
  const pdf = await downloads(gate, at)
  await inABinary(gate, at, pdf)
  await measured('letter in a Binary')
}
