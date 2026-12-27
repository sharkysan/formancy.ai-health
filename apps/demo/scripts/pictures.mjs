// The demo's README pictures (0016): the demo scenes of
// scripts/pictures/scenes.json, taken -- or, with --check, walked and their
// text compared -- by scripts/pictures/session.mjs. Its header says the
// arguments; the camera's says what it reads from the DOM and why.
// formancy.ai-report's apps/studio/scripts/pictures.mjs, for this page: the
// built demo, answered from dist/ on an origin nothing resolves, under the
// path formancy.ai serves it at and the headers the deploy writes for that
// address, as the browser gate serves it, over the corpus's synthetic
// referral, which the build carries.
//
// One session, in Chromium (scripts/browsers.mjs's PICTURES_BROWSER): the
// acts run in their table's order, each starting where the last one left
// the page, as a person would go -- the fields as the page opens, one of
// them chosen; the question for the specialist changed; the question
// cleared, which refuses the response; an example broken on purpose; the
// sample again, compared with the draft before it; and the letter's
// document. Elements are found by role
// and accessible name, in English, the language the camera's locale opens
// the page in. Every picture is of one part, the page's work whole -- the
// verdict, the list or the form, and the result beside it, as tall as the
// window under the bar -- which has no role of its own, and is found by its
// class.
//
// The width is past every breakpoint the page's stylesheets have, read
// from them as the browser gate reads them (gate-page.mjs), so the result
// stands beside the list and the form.
//
// `node scripts/pictures.mjs` from the repository's root runs it and then
// writes README.md; `pnpm build` first.

import { createRequire } from 'node:module'
import * as playwright from 'playwright'
import { PICTURES_BROWSER } from '../../../scripts/browsers.mjs'
import { headersFor } from '../../../scripts/demo-headers.mjs'
import { demoBase, readDemoConfig } from '../../../scripts/demo.mjs'
import { pictures, untilSnapshot } from '../../../scripts/pictures/session.mjs'
import { breakpointsOf, dist, FONT_FILE, stylesheets } from './gate-page.mjs'

const ORIGIN = 'http://demo.invalid'

/** How long a step may take to answer: Playwright's default, which the demo's gate's waits run under too. */
const WITHIN = 30_000

/** What the question for the specialist is changed to: synthetic, and short enough to stand on one line of the JSON shown. */
const CHANGED = 'Geänderte synthetische Fragestellung'

/** The page's work, whole: the verdict, the list or the form, and the result beside it (0038). */
const parts = (page) => ({ Workbench: page.locator('.work') })

/**
 * The question for the specialist: its label, and the asterisk Blueprint
 * draws after a required field's as generated content, which the browser's
 * accessible name includes (gate-visitor.mjs's `named`).
 */
const question = (page) => page.getByRole('textbox', { name: /^Question for the specialist\*?$/ })

const press = (page, name) => page.getByRole('button', { name, exact: true }).click()

/** `text` as a pattern that matches it literally. */
const literally = (text) => new RegExp(text.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&'))

/** Once the page's work says `text`: a state is waited for by what the page says of it, and the comparison says whether the rest is as it was. */
const until = (page, text, what) => untilSnapshot(parts(page).Workbench, literally(text), { within: WITHIN, what })

/**
 * Once formancy has said to a screen reader how many letters are left, which
 * it does a second after the answer last changed: a picture taken before it
 * records a page that is about to say something else.
 */
const lettersSaid = (page, sentence) => until(page, `status: ${sentence}`, 'the letters left said to a screen reader')

const acts = {
  'demo-fields': async (page) => {
    await until(page, 'Everything is made', 'the sample’s resources made')
    await press(page, 'Language to interpret')
    await until(page, 'To the field in the form: Language to interpret', 'the item chosen beside the list')
    return { parts: parts(page) }
  },

  'demo-changed': async (page) => {
    await press(page, 'Fill in')
    await question(page).fill(CHANGED)
    // Made again from the answers, no longer the corpus's entry, and its new line counted.
    await until(page, 'is new from your last change', 'the response made of the changed answers')
    await lettersSaid(page, 'You have 1964 characters remaining.')
    return { parts: parts(page) }
  },

  'demo-refused': async (page) => {
    const field = question(page)
    await field.fill('')
    await field.press('Tab')
    // The state, not its words: a sentence reworded is the comparison's to say, with its diff.
    await until(page, 'No QuestionnaireResponse', 'the response refused')
    await lettersSaid(page, 'You can enter up to 2000 characters.')
    // The question it is refused for, beside the form: leaving the field chose the one after it.
    await press(page, 'Previous field')
    await until(page, 'To the field in the form: Question for the specialist', 'the question chosen beside the form')
    // The package's own words, which stand folded until a person asks for them (0050).
    await page.getByText('Technical message', { exact: true }).click()
    await until(page, 'answers.question', 'the package’s own words opened')
    return { parts: parts(page) }
  },

  'demo-on-purpose': async (page) => {
    await page.getByRole('combobox', { name: 'Example', exact: true }).selectOption('unmapped')
    await until(page, 'No Questionnaire:', 'the form refused')
    return { parts: parts(page) }
  },

  'demo-compare': async (page) => {
    // Back to the sample, as a person leaves an example.
    await page.getByRole('combobox', { name: 'Example', exact: true }).selectOption('sample')
    await until(page, 'Everything is made', 'the sample’s resources again')
    await press(page, 'Compare')
    await press(page, 'Specialty')
    await until(page, 'ophthalmology', 'the option that came')
    return { parts: parts(page) }
  },

  'demo-observation': async (page) => {
    await page.getByRole('combobox', { name: 'Example', exact: true }).selectOption('vitals')
    await until(page, '3 Observations', 'the measurements’ Observations made')
    await press(page, 'Fill in')
    const upper = page.getByLabel('Blood pressure, upper number in mmHg', { exact: true })
    await upper.focus()
    await upper.fill('141')
    await until(page, 'is new from your last change', 'the Observation made of the changed number')
    return { parts: parts(page) }
  },

  'demo-letter': async (page) => {
    // Back to the sample, whose letter it is.
    await page.getByRole('combobox', { name: 'Example', exact: true }).selectOption('sample')
    await until(page, 'Everything is made', 'the sample’s resources again')
    await press(page, 'Letter')
    await until(page, 'Made by @formancy/health-document', 'the letter’s document')
    return { parts: parts(page) }
  },
}

/**
 * The widest and the narrowest breakpoint of every stylesheet the page
 * wears, the themes as installed among them, read as the browser gate
 * reads them: a min-width counts towards the widest, since a wide picture
 * past it is of the layout both sides of it agree on.
 */
function layoutOf(sheets) {
  const max = sheets.flatMap(({ css }) => breakpointsOf(css).max)
  const min = sheets.flatMap(({ css }) => breakpointsOf(css).min)
  if (max.length === 0)
    throw new Error("found no max-width breakpoint in the page's stylesheets, so no width can be shown to be past them all, or below them all")
  return { widest: Math.max(...max, ...min), narrowest: Math.min(...max) }
}

try {
  const sheets = stylesheets()
  const base = demoBase(readDemoConfig())
  await pictures({
    app: 'demo',
    browserType: playwright[PICTURES_BROWSER],
    playwright: createRequire(import.meta.url)('playwright/package.json').version,
    // Past every breakpoint (layoutOf), which the camera holds it to: the
    // result beside the list and the form. A laptop's width, which the gate measures
    // too.
    width: 1440,
    layout: layoutOf(sheets),
    stylesheet: {
      css: sheets.map(({ path, css }) => `/* ${path} */\n${css}`).join('\n'),
      of: 'the stylesheets src/main.tsx imports, the themes as installed among them',
    },
    origin: ORIGIN,
    base,
    dist,
    headers: headersFor(`${ORIGIN}${base}`),
    fontFile: FONT_FILE,
    within: WITHIN,
    data: 'the corpus’s synthetic demo referral and measurements, as the demo’s build carries them',
    open: async (page) => {
      await page.goto(`${ORIGIN}${base}`)
      await page.getByRole('heading', { level: 1 }).waitFor()
    },
    acts,
  })
} catch (error) {
  console.error(`demo pictures: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
}
