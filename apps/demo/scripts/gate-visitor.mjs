// How the demo's browser gate reads the page and goes about in it, as a
// person with a keyboard would (0038): what a step of the journey
// (gate-journey.mjs) finds the page's parts by, where the keyboard is and
// what of it is in the window, a file downloaded, and the result brought up
// and put away again where the window has no room for it beside the list.
// What it reads from the DOM, and why, the journey's header says.

import { readFileSync } from 'node:fs'
import { demoReferral } from '../../../scripts/validator/demo-referral.mjs'
import { describeFocus } from './gate-page.mjs'

/** The demo form's label `id` in `language`, as the form's own catalogue gives it. */
export const labelOf = (language, id) => demoReferral.i18n.messages[language][id]

/**
 * A field's accessible name in a browser: its label, and the asterisk
 * Blueprint draws after a required field's as generated content, which a
 * browser's name includes and jsdom's, which applies no stylesheet, does
 * not.
 */
export const named = (language, id) => new RegExp(`^${labelOf(language, id).replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\*?$`)

/** Null once the element `locator` finds has the keyboard's focus, within a second, or where the focus is. */
export async function focused(page, locator) {
  const deadline = Date.now() + 1_000
  for (;;) {
    if ((await locator.count()) === 1 && (await locator.evaluate((element) => element === document.activeElement))) return null
    if (Date.now() > deadline) return `the focus is on ${await describeFocus(page)}`
    await page.waitForTimeout(50)
  }
}

/**
 * Tab, until the keyboard leaves the element it is on: a date field takes
 * a Tab for each of its parts, and stays the element with the focus.
 */
export async function tabOn(page) {
  const handle = await page.evaluateHandle(() => document.activeElement)
  for (let press = 0; press < 6; press += 1) {
    await page.keyboard.press('Tab')
    if (!(await page.evaluate((before) => before === document.activeElement, handle))) return
  }
}

/** Enter on `pressed`, as a keyboard user presses it. */
export async function enter(pressed) {
  await pressed.focus()
  await pressed.press('Enter')
}

/** The name and bytes of the download `link` gives, read from the file the browser saved. */
export async function downloaded(page, link) {
  const saved = page.waitForEvent('download')
  await enter(link)
  const download = await saved
  return { name: download.suggestedFilename(), bytes: new Uint8Array(readFileSync(await download.path())) }
}

/** What every step reads the page with, in the pass's language. */
export async function on(page, { language, words, languages, files, pdfFile, results, examples, narrow, readsClipboard, expected }) {
  const w = words[language]
  const button = (name) => page.getByRole('button', { name, exact: true })
  const detail = (result, those = w) => page.getByRole('region', { name: those[result].heading, exact: true, includeHidden: true })
  return {
    page,
    language,
    words,
    languages,
    files,
    pdfFile,
    results,
    examples,
    readsClipboard,
    expected,
    w,
    // Whether the result covers the page while it is looked at: the page's own condition, asked of the browser.
    narrow: await page.evaluate((query) => matchMedia(query).matches, narrow),
    button,
    detail,
    json: (result) => page.getByRole('region', { name: w.resources.asJson(w[result].heading), exact: true }),
    // Null at once for a resource not made, or not the one shown, rather than a wait for a region that will not come.
    bytesOf: async (result, those = w) => {
      const json = page.getByRole('region', { name: those.resources.asJson(those[result].heading), exact: true, includeHidden: true })
      return (await json.count()) === 1 ? json.getAttribute('data-json') : null
    },
    row: (key) => page.getByRole('table').getByRole('button', { name: labelOf(language, `${key}.label`), exact: true }),
    question: (tag = language) => page.getByRole('textbox', { name: named(tag, 'question.label') }),
    submit: button(String(w.formancy['form.submit'])),
    reset: button(w.form.reset),
    link: (file) => page.getByRole('link', { name: w.resources.download(file), exact: true }),
    // The corpus file each result is before anything is changed.
    corpus: { questionnaire: files.questionnaire, response: files.response, document: files.document, letter: files.letter.data },
  }
}

/** The group of the results' controls: in view where the result is. */
const tabs = ({ page, w }) => page.getByRole('group', { name: w.results.label, exact: true })

/** `result`, or the program, brought up as a person brings it: where the window has no room for it beside the page, opened over it first, from the row chosen or from the form. */
export async function bring(at, result) {
  const { page, w } = at
  if (!(await tabs(at).isVisible())) {
    const show = at.button(w.results.show)
    await enter((await show.count()) === 1 ? show : page.getByRole('table').locator('button[aria-current="true"]'))
    await tabs(at).waitFor()
  }
  await enter(tabs(at).getByRole('button', { name: result === 'program' ? w.program.tab : w.results.tabs[result], exact: true }))
}

/** The result closed again, where it covers the page. */
export async function putAway(at) {
  const close = at.button(at.w.results.close)
  if (at.narrow && (await close.isVisible())) await enter(close)
}

/** The list or the form, by the control that shows it. */
export async function view(at, name) {
  await putAway(at)
  await enter(at.button(at.w.views[name]))
}

/** The lines of `region` drawn as `className`, as text, and whether the first of them stands in the region's own view and the window's. */
export const linesDrawn = (region, className) =>
  region.evaluate((pre, name) => {
    const lines = [...pre.querySelectorAll(`.${name}`)]
    const [box, first] = [pre.getBoundingClientRect(), lines[0]?.getBoundingClientRect()]
    return {
      text: lines.map((line) => line.textContent).join(''),
      count: lines.length,
      inView: first !== undefined && first.top >= box.top - 1 && first.bottom <= Math.min(box.bottom, document.documentElement.clientHeight) + 1,
    }
  }, className)

/** Where the element with the keyboard's focus and, `labelled`, every label of it are not whole inside the window, its layout viewport, or are under something; null where they are. */
const outOfTheWindow = (page, labelled) =>
  page.evaluate((withLabels) => {
    const control = document.activeElement
    const labels = withLabels ? [...(control?.labels ?? [])] : []
    if (control === null || (withLabels && labels.length === 0)) return 'the control has no label'
    const { clientWidth: width, clientHeight: height } = document.documentElement
    const out = [control, ...labels].flatMap((part) => {
      const { top, bottom, left, right } = part.getBoundingClientRect()
      const name = part === control ? 'the control' : 'its label'
      if (top < 0 || bottom > height || left < 0 || right > width)
        return [`${name} at ${Math.round(left)},${Math.round(top)} to ${Math.round(right)},${Math.round(bottom)} of ${width} by ${height}`]
      const over = document.elementFromPoint((left + right) / 2, (top + bottom) / 2)
      return over !== null && (part.contains(over) || over.contains(part)) ? [] : [`${name} is under a ${over?.localName ?? 'part of the window'}`]
    })
    return out.length === 0 ? null : out.join(', ')
  }, labelled)

/**
 * Null once the element with the keyboard's focus and every label of it
 * stand whole inside the window, with nothing drawn over their middle --
 * the line at the head of the page stays in view while the page scrolls
 * under it -- within a second, as `focused` waits, or which do not and
 * where: a browser may scroll to what it focused in a later frame than it
 * focuses it. `labelled` false asks of the control alone.
 */
export async function inTheWindow(page, { labelled = true } = {}) {
  const deadline = Date.now() + 1_000
  for (;;) {
    const out = await outOfTheWindow(page, labelled)
    if (out === null || Date.now() > deadline) return out
    await page.waitForTimeout(50)
  }
}
