// A visitor's way through the demo, in the browser (0012, 0038): what the
// jsdom journey (src/journey.test.tsx) holds of the page's own logic, here
// held in Chromium, Firefox and WebKit (0014), against the page Vite built
// and the bytes the validator gate's corpus holds, made in Node from the
// packages as built. The list of fields from row to row, each with its
// lines in the JSON; each item's way to its field; the keyboard through the
// form, an answer changed in four scripts and what it brought marked, a
// language switched and back, a required answer cleared and refused and the
// way to it, the form submitted both ways, the sample back; each example
// broken on purpose; every download, the clipboard, and the letter's Bundle
// with its PDF in a Binary. In a window with no room for the result beside
// the list, the result is opened over the page and closed again, as a
// person would, by the page's own controls.
//
// Elements are found by role and accessible name, with these reads of the
// DOM, each because the accessibility tree has no answer: a JSON region's
// bytes are its `data-json`, what writeJson wrote, since its text is laid
// out for reading; the lines of the field chosen and those a change brought
// are known by their class, and where they, a focused field and its labels
// stand by their boxes; a refusal's rule is the `<code>` of its list item;
// the row chosen is the one `aria-current` names, which Playwright's roles
// do not filter by; and what the result covers is `inert`.

import { isDeepStrictEqual } from 'node:util'
import * as core from '@formancy/health-core'
import * as ch from '@formancy/health-ch'
import * as documents from '@formancy/health-corpus'
import * as questionnaire from '@formancy/health-questionnaire'
import { corpus } from '../../../scripts/validator/corpus.mjs'
import { registeredLetters } from '../../../scripts/validator/letter.mjs'
import { ownForm } from './gate-own.mjs'
import { describeFocus } from './gate-page.mjs'
import { bring, downloaded, enter, focused, inTheWindow, labelOf, linesDrawn, named, on, putAway, tabOn, view } from './gate-visitor.mjs'

/**
 * What the visitor types after the sample's question: a word in each range
 * the page's faces are split into beyond the Latin its own text is in --
 * Latin Extended, Vietnamese, Greek, Cyrillic -- so that a face asked for
 * by what is typed, which would tell the server what kind of text was
 * entered, is a request the privacy checks hear.
 */
export const TYPED = ' Geändert: Łódź, Tiếng Việt, Ελληνικά, Кириллица.'

/**
 * The validator gate's corpus as the packages, as built, make it in Node,
 * with the letters its register holds: the bytes of each file, as writeJson
 * writes them, and the PDF the page attaches, the PDF/A-2b render.
 */
export async function corpusBytes() {
  const letters = await registeredLetters(documents.renderReferral)
  // The page attaches the PDF/A-2b render (0019), and downloads it.
  const pdf = letters['PDF/A-2b']
  const entries = corpus({ core, questionnaire, documents, letters, ch })
  return { files: Object.fromEntries(entries.map((entry) => [entry.file, core.writeJson(entry.resource)])), pdf }
}

const text = (bytes) => new TextDecoder().decode(bytes)
const sameBytes = (a, b) => Buffer.from(a).equals(Buffer.from(b))

/** The rules a list of refusals shows, each its item's `<code>`, whether or not the window has room to show it. */
const rulesIn = (region) =>
  region.getByRole('listitem', { includeHidden: true }).evaluateAll((items) => items.map((item) => item.querySelector('code')?.textContent))

/** The PDF `bundle`'s JSON carries where `placement` puts it, decoded. */
function carried(bundle, placement) {
  const entries = JSON.parse(bundle ?? '{"entry":[]}').entry.map(({ resource }) => resource)
  const data =
    placement === 'data'
      ? entries.find((resource) => resource.resourceType === 'DocumentReference')?.content?.[0]?.attachment?.data
      : entries.find((resource) => resource.resourceType === 'Binary')?.data
  return core.fromBase64Binary(data ?? '', 'data')
}

/**
 * The role each field of the demo's form is drawn with, by its key: what a
 * way from an item lands on. The radio group has no way to it, since
 * formancy's renderer draws no element of the id its engine mints for it
 * (src/engine.ts, which engine.test.ts measures).
 */
const ROLES = {
  question: 'textbox',
  specialty: 'combobox',
  language: 'radio',
  interpreter: 'checkbox',
  interpreter_language: 'textbox',
  available_from: 'textbox',
  contact_phone: 'textbox',
}

/** The items of the corpus's Questionnaire, from its bytes by health-core's readJson: what the page's list is held to, and not computed from. */
const itemsOf = ({ expected, files }) => core.readJson(expected.files[files.questionnaire]).item ?? []

/**
 * The list of fields, as the corpus holds the Questionnaire: every item, by
 * the text the form gives its field in the pass's language, in the corpus
 * Questionnaire's order; and the arrows from row to row, each bringing the
 * item's own lines up in the JSON. The keyboard is on the first row.
 */
async function theList({ check }, at) {
  const { page, language } = at
  const items = itemsOf(at)
  const labels = items.map(({ linkId }) => labelOf(language, `${linkId}.label`))
  const names = await page.getByRole('table').getByRole('button').allTextContents()
  check(
    'the list names every item of the corpus’s Questionnaire, in its order, by the text the form gives its field in the page’s language',
    items.length > 0 && isDeepStrictEqual(names, labels) ? null : `the list names ${names.join(', ') || 'nothing'}`,
  )
  const astray = []
  const other = []
  for (const [index, { linkId }] of items.entries()) {
    if (index > 0) await page.keyboard.press('ArrowDown')
    const problem = await focused(page, at.row(linkId))
    if (problem !== null) {
      astray.push(`${linkId}: ${problem}`)
      break
    }
    // Beside the list it is there; else a person opens it, and Escape is the way back to the row.
    if (at.narrow) {
      await page.keyboard.press('Enter')
      const opened = await focused(page, at.detail('questionnaire').getByRole('heading', { name: labels[index], exact: true }))
      if (opened !== null) astray.push(`${linkId}, opened: ${opened}`)
    }
    const drawn = await linesDrawn(at.json('questionnaire'), 'chosen')
    if (!drawn.text.includes(`"linkId": "${linkId}"`)) other.push(`${linkId}: ${String(drawn.count)} lines, not its own`)
    else if (!drawn.inView) other.push(`${linkId}: its lines are out of view`)
    if (at.narrow) {
      await page.keyboard.press('Escape')
      const back = await focused(page, at.row(linkId))
      if (back !== null) astray.push(`${linkId}, closed: ${back}`)
    }
  }
  check(
    'the arrows take the keyboard from row to row, and where a row opens the result over the list, Escape back to it',
    astray.length === 0 ? null : astray.join('; '),
  )
  check(
    'and each row’s item stands apart in the JSON, its first line in view',
    astray.length === 0 && other.length === 0 ? null : other.join('; ') || 'not every row was reached',
  )
  if (!at.narrow)
    check(
      'and the result beside the list is headed by the item chosen',
      (await at
        .detail('questionnaire')
        .getByRole('heading', { name: labels.at(-1), exact: true })
        .count()) === 1
        ? null
        : `it is not ${String(labels.at(-1))}`,
    )
}

/** Each item's way to its field, pressed from the keyboard, putting the keyboard on that field, and the field and its label in the window. */
async function toTheFields({ check }, at) {
  const { page, language, w } = at
  const astray = []
  const unseen = []
  for (const { linkId } of itemsOf(at)) {
    await enter(at.row(linkId))
    const way = at.button(w.readOut.toFieldOf(labelOf(language, `${linkId}.label`)))
    const role = ROLES[linkId]
    if (role === undefined) astray.push(`${linkId}: no field of the form the gate knows`)
    else if (role === 'radio') {
      if ((await way.count()) !== 0) astray.push(`${linkId}: a way to a radio group, which no element of the engine's id stands for`)
      await putAway(at)
      continue
    }
    await enter(way)
    const problem = await focused(page, page.getByRole(role ?? 'textbox', { name: named(language, `${linkId}.label`) }))
    const out = problem === null ? await inTheWindow(page) : null
    if (problem !== null) astray.push(`${linkId}: ${problem}`)
    if (out !== null) unseen.push(`${linkId}: ${out}`)
    await view(at, 'fields')
  }
  check(
    'each item’s way to its field, pressed from the keyboard, puts the keyboard on the field the form drew for it',
    astray.length === 0 ? null : astray.join('; '),
  )
  check(
    'and the field and its label whole inside the window, with nothing over them',
    astray.length === 0 && unseen.length === 0 ? null : unseen.length === 0 ? 'not every way reached its field' : unseen.join('; '),
  )
}

/** From the form's first field through every field in its order to its submit control. */
async function throughTheForm({ check }, at) {
  const { page, language } = at
  await at.question().focus()
  const stops = [
    at.question(),
    page.getByRole('combobox', { name: named(language, 'specialty.label') }),
    // A group of radios is one stop, on the one checked: the sample's French.
    page.getByRole('radio', { name: named(language, 'language.fr') }),
    page.getByRole('checkbox', { name: named(language, 'interpreter.label') }),
    page.getByRole('textbox', { name: named(language, 'interpreter_language.label') }),
    page.getByRole('textbox', { name: named(language, 'available_from.label') }),
    page.getByRole('textbox', { name: named(language, 'contact_phone.label') }),
    at.submit,
  ]
  let astray = null
  const unseen = []
  for (let stop = 0; astray === null && stop < stops.length; stop += 1) {
    if (stop > 0) await tabOn(page)
    const problem = await focused(page, stops[stop])
    if (problem !== null) astray = `at stop ${String(stop + 1)} of ${String(stops.length)}: ${problem}`
    const out = problem === null ? await inTheWindow(page, { labelled: false }) : null
    if (out !== null) unseen.push(`at stop ${String(stop + 1)}: ${out}`)
  }
  check('the keyboard goes through the form’s fields in their order, and on to its submit control', astray)
  // WCAG 2.2 SC 2.4.11, Focus Not Obscured: the line at the head of a narrow window stands over what goes by under it.
  check('and each of them stands in the window, with nothing over it', unseen.length === 0 ? null : unseen.join('; '))
}

/** The sample, as the page opens: every result the corpus's, and the page saying so. */
async function fromTheSample({ check }, at) {
  const { page, w, expected } = at
  const differing = []
  const unsaid = []
  for (const result of at.results) {
    await bring(at, result)
    const file = at.corpus[result]
    if ((await at.bytesOf(result)) !== expected.files[file]) differing.push(file)
    if ((await at.detail(result).getByText(w.resources.corpus(file), { exact: false }).count()) !== 1) unsaid.push(file)
  }
  await bring(at, 'questionnaire')
  await putAway(at)
  check(
    'the page starts from the sample: every resource is the corpus entry of its name, byte for byte',
    differing.length === 0 ? null : `not the corpus's: ${differing.join(', ')}`,
  )
  const said = (await page.getByText(w.form.sample, { exact: true }).count()) === 1 && (await page.getByText(w.verdict.made, { exact: true }).count()) === 1
  check(
    'and the page says so, and offers no way back to where it already is',
    said && unsaid.length === 0 && (await at.reset.count()) === 0
      ? null
      : `the verdict, the status, the reset button or the corpus sentence of ${unsaid.join(', ') || 'none'} says otherwise`,
  )
}

/** An answer changed, typed as a person types it; the response's bytes it made. */
async function change({ check }, at) {
  const { page, w, files, expected } = at
  await at.question().focus()
  await page.keyboard.press('Control+End')
  await page.keyboard.type(TYPED)
  await at.reset.waitFor()
  const changed = await at.bytesOf('response')
  const answered = changed !== null && JSON.stringify(JSON.parse(changed)).includes(TYPED.trim())
  // The last letter typed, in the line of the answer: marked, in view, and counted.
  await bring(at, 'response')
  const fresh = await linesDrawn(at.json('response'), 'fresh')
  const counted = (await at.detail('response').getByText(w.results.fresh(fresh.count), { exact: true }).count()) === 1
  check(
    'what the last change brought is marked in the response, in view, and counted',
    fresh.text.includes(TYPED.trim()) && fresh.inView && counted
      ? null
      : `${String(fresh.count)} lines marked${fresh.inView ? '' : ', out of view'}${counted ? '' : ', and not counted'}`,
  )
  await bring(at, 'document')
  const remade = changed !== expected.files[files.response] && (await at.bytesOf('document')) !== expected.files[files.document]
  await bring(at, 'response')
  await putAway(at)
  check(
    'a change remade the response from what was typed, and the CH ORF document with it',
    answered && remade ? null : answered ? 'the response or the document is still the sample’s' : 'the response does not hold what was typed',
  )
  const said =
    (await page.getByText(w.form.changed, { exact: true }).count()) === 1 &&
    (await at.detail('response').getByText(w.resources.corpus(files.response), { exact: false }).count()) === 0
  check('and the page says the answers are changed, and no longer the corpus’s', said ? null : 'the status or the corpus sentence says otherwise')
  // Another field gone to: what the change brought is still marked, and no longer what is in view.
  await page.getByRole('textbox', { name: named(at.language, 'contact_phone.label') }).focus()
  await bring(at, 'response')
  const next = await linesDrawn(at.json('response'), 'chosen')
  await putAway(at)
  check(
    'and the field gone to after it brings its own lines into view',
    next.text.includes('"linkId": "contact_phone"') && next.inView
      ? null
      : `the ${String(next.count)} lines chosen are ${next.inView ? 'another’s' : 'out of view'}`,
  )
  return changed
}

/** Another language and back: a new engine each time, from the answers held, which are `changed`. */
async function anotherLanguage({ check }, at, changed) {
  const { page, w, words, language, languages } = at
  const other = languages[(languages.indexOf(language) + 1) % languages.length]
  await page.getByRole('combobox', { name: w.language, exact: true }).selectOption(other)
  await at.question(other).waitFor()
  const there = await at.bytesOf('response', words[other])
  const lang = await page.evaluate(() => document.documentElement.lang)
  await page.getByRole('combobox', { name: words[other].language, exact: true }).selectOption(language)
  await at.question().waitFor()
  const back = await at.bytesOf('response')
  const kept = there === changed && back === changed && lang === other
  check(
    `a change of language keeps the answers: in ${other}, and back in ${language}, the response is the same bytes`,
    kept
      ? null
      : `in ${other} (<html lang="${lang}">) ${there === changed ? 'the same' : 'other'} bytes, back ${back === changed ? 'the same' : 'other'} bytes`,
  )
}

/**
 * Null where what the answers make is seen where they are changed (0032,
 * 0038), or what is not so: with the keyboard on the form's first field and
 * on its last control, a form taller than the window between them, the
 * verdict stands whole in the window, and beside the form the refusal does
 * too.
 */
async function seenFromTheForm(at) {
  const { page, w } = at
  const said = [['the verdict', page.getByText(w.verdict.refused.response(1), { exact: true })]]
  if (!at.narrow) said.push(['the refusal', at.detail('response').getByRole('listitem')])
  for (const [name, control] of [
    ['first field', at.question()],
    ['last control', at.submit],
  ]) {
    await control.focus()
    for (const [what, part] of said) {
      const { top, bottom, height } = await part.evaluate((element) => ({
        ...Object.fromEntries(['top', 'bottom'].map((side) => [side, element.getBoundingClientRect()[side]])),
        height: document.documentElement.clientHeight,
      }))
      if (top < 0 || bottom > height) return `with the keyboard on the form's ${name}, ${what} is at ${Math.round(top)} to ${Math.round(bottom)} of ${height}`
    }
  }
  await at.question().focus()
  return null
}

/** A required answer cleared: refused for it, said to a screen reader, the way to it, and the form's submit leaving the keyboard on it. */
async function clear({ check }, at, measured) {
  const { page, w } = at
  await at.question().focus()
  await page.keyboard.press('Control+A')
  await page.keyboard.press('Backspace')
  await page.getByText(w.verdict.refused.response(1), { exact: true }).waitFor()
  const rules = await rulesIn(at.detail('response'))
  // formancy 0.15.0's renderer keeps status regions of its own in the
  // form, silent here: the page's is the only one that speaks.
  const speaking = (await page.getByRole('status').allTextContents()).filter((text) => text !== '')
  check(
    'and the page says so once, politely, to a screen reader',
    speaking.length === 1 && speaking[0] === w.verdict.refused.response(1) ? null : `the statuses say ${JSON.stringify(speaking)}`,
  )
  check('and seen from the form, from its first field to its last control', await seenFromTheForm(at))
  await measured('refused')
  await bring(at, 'document')
  const unmade = (await at.detail('document').getByText(w.document.notMade, { exact: true }).count()) === 1
  await bring(at, 'response')
  if (at.narrow) await measured('refused, the result over the form')
  await putAway(at)
  check(
    'a required answer cleared is refused for it, and the CH ORF document is not made',
    rules.join() === 'required' && unmade ? null : `the response lists ${rules.join(', ') || 'nothing'}`,
  )
  await at.submit.focus()
  await enter(at.button(w.verdict.toPlace))
  const reached = (await focused(page, at.question())) ?? (await inTheWindow(page))
  check('the verdict leads to the answer refused, in the window', reached)
  await enter(at.submit)
  check('submitted with that answer missing, the keyboard is on it', await focused(page, at.question()))
}

/** Null where Tab, pressed as often as the result has controls and more, never leaves the result for the page under it; or where it went. */
async function staysIn(at, result) {
  const inside = await at.detail(result).elementHandle()
  for (let press = 0; press < 16; press += 1) {
    await at.page.keyboard.press('Tab')
    // Past its last control the keyboard is the browser's, and in the page on nothing.
    if (!(await inside.evaluate((region) => region.contains(document.activeElement) || document.activeElement === document.body)))
      return `Tab ${String(press + 1)} went to ${await describeFocus(at.page)}`
  }
  return null
}

/** The way back to the sample, and the submit of complete answers. */
async function backToTheSample({ check }, at) {
  const { page, w, files, expected } = at
  await enter(at.reset)
  await at.reset.waitFor({ state: 'detached' })
  check('and the keyboard on the line that says so', await focused(page, page.getByText(w.form.sample, { exact: true })))
  const response = (await at.bytesOf('response')) === expected.files[files.response]
  await bring(at, 'document')
  const document_ = (await at.bytesOf('document')) === expected.files[files.document]
  await bring(at, 'response')
  await putAway(at)
  check('back to the sample, byte for byte, with no way back offered', response && document_ ? null : 'the response or the document is not the corpus’s')
  await enter(at.submit)
  check('submitted complete, the keyboard is on the response', await focused(page, at.detail('response').getByRole('heading')))
  const covered = await page.locator('[inert]').count()
  check(
    'and over the form the result keeps the keyboard until it is closed; beside it, it covers nothing',
    at.narrow
      ? covered === 0
        ? 'nothing of the page under it is inert'
        : await staysIn(at, 'response')
      : covered === 0
        ? null
        : `${String(covered)} parts of the page are inert`,
  )
  await putAway(at)
}

/** The response's JSON as it is read: the bytes, laid out. */
async function theJson({ check }, at) {
  const { files, expected } = at
  await bring(at, 'response')
  const laidOut = await at.json('response').innerText()
  check(
    'the JSON shown is the bytes, laid out for reading',
    isDeepStrictEqual(JSON.parse(laidOut), JSON.parse(expected.files[files.response])) && laidOut.includes('\n')
      ? null
      : 'its text is not the response’s JSON, or is not laid out',
  )
  await putAway(at)
}

/** The rule each example broken on purpose is refused for, and the result that is not made of it. */
const REFUSED = {
  version: ['questionnaire', 'version'],
  unmapped: ['questionnaire', 'unmapped'],
  ahv: ['document', 'check-digit'],
  gln: ['document', 'check-digit'],
  'not-pdfa': ['letter', 'mismatch'],
}

/** Each example broken on purpose, chosen by its name: refused by its package, for its rule, the row it stands at chosen; and the sample again. */
async function onPurpose({ check }, at, measured) {
  const { page, w } = at
  const chooser = page.getByRole('combobox', { name: w.example.label, exact: true })
  const wrong = []
  for (const id of at.examples.filter((each) => each !== 'sample')) {
    const [result, rule] = REFUSED[id] ?? []
    if (result === undefined) {
      wrong.push(`${id}: no rule the gate knows`)
      continue
    }
    await chooser.selectOption(id)
    await page.getByText(w.verdict.refused[result](1), { exact: true }).waitFor()
    const rules = await rulesIn(at.detail(result))
    const row = page.getByRole('table').locator('tr:has(button[aria-current="true"]) + tr')
    const why = (await row.count()) === 1 ? await row.innerText() : 'nothing'
    if (rules.join() !== rule || why.trim() !== w.why[rule])
      wrong.push(`${id}: ${rules.join(', ') || 'no rule'}, and under the row chosen ${JSON.stringify(why)}`)
    if (id !== 'unmapped') continue
    await measured('an example refused')
    await bring(at, result)
    const place = page.getByRole('region', { name: w.results.placeInForm, exact: true })
    const drawn = await linesDrawn(place, 'chosen')
    if (!drawn.text.includes('"cel":') || !drawn.inView) wrong.push(`${id}: the rule's line in the form is ${drawn.inView ? 'another' : 'out of view'}`)
    if (at.narrow) await measured('an example refused, the result over the list')
    await putAway(at)
  }
  await chooser.selectOption('sample')
  await page.getByText(w.verdict.made, { exact: true }).waitFor()
  check(
    'each example broken on purpose is refused by its package, for its rule, and the page says why at the row it is about',
    wrong.length === 0 ? null : wrong.join('; '),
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

/**
 * A window as short as 256 pixels, which is 1280 by 1024 at 400% (WCAG 2.2
 * SC 1.4.10): what stands over the letter's JSON is taller than that. The
 * JSON and what takes it along can each be brought whole into the window,
 * with nothing over them, and the JSON is tall enough to read.
 */
async function inAShortWindow({ check }, at) {
  const { page, w } = at
  const size = page.viewportSize()
  await page.setViewportSize({ width: size.width, height: 256 })
  const lost = []
  for (const [name, part] of [
    ['the JSON', at.json('letter')],
    ['the copy control', at.button(w.results.copy)],
  ]) {
    await part.scrollIntoViewIfNeeded()
    const stands = await part.evaluate((element) => {
      const { top, bottom, left, right, height } = element.getBoundingClientRect()
      const over = document.elementFromPoint((left + right) / 2, (top + bottom) / 2)
      return { top, bottom, height, clear: element.contains(over) }
    })
    const least = name === 'the JSON' ? 150 : 24
    if (stands.top < -1 || stands.bottom > 257 || stands.height < least || !stands.clear)
      lost.push(`${name} at ${Math.round(stands.top)} to ${Math.round(stands.bottom)} of 256${stands.clear ? '' : ', under something'}`)
  }
  await page.setViewportSize(size)
  check('in a window 256 pixels tall, the JSON and what takes it along can each be brought into view', lost.length === 0 ? null : lost.join('; '))
}

/**
 * The journey, in the page's `language`, held to `expected` (corpusBytes()).
 * `page` has the keyboard on the first control of <main>, the list's first
 * row. `words` are the page's (src/words), `files` and `pdfFile` the names
 * src/exports.ts downloads them as, `results` and `examples` the page's own
 * (src/results.ts, src/examples.ts), `narrow` the condition under which the
 * result covers the page (src/narrow.ts), `readsClipboard` whether the gate
 * may read what was copied, `measured` the layout and axe of a state, said
 * under its name.
 */
export async function journey(gate, page, { measured, ...options }) {
  const at = await on(page, options)
  await theList(gate, at)
  await fromTheSample(gate, at)
  await measured('start')
  await toTheFields(gate, at)
  // An item with a condition says the most of any: beside the list, or over it.
  await enter(at.row('interpreter_language'))
  await measured('a field chosen')
  await view(at, 'fill')
  await throughTheForm(gate, at)
  await measured('the form')
  const changed = await change(gate, at)
  await measured('changed')
  await anotherLanguage(gate, at, changed)
  await clear(gate, at, measured)
  await backToTheSample(gate, at)
  await theJson(gate, at)
  await view(at, 'fields')
  await onPurpose(gate, at, measured)
  const pdf = await downloads(gate, at)
  await inABinary(gate, at, pdf)
  await measured('letter in a Binary')
  await inAShortWindow(gate, at)
  await ownForm(gate, at, measured)
}
