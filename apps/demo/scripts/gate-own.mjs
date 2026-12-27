// A form of a visitor's own, in the browser (0039), after the journey over
// the page's referral (gate-journey.mjs): the dialog that takes it and the
// keyboard in it, a file chosen, a file let go on the page, a text pasted,
// what the packages make of it held to what they make in Node, a form the
// package refuses, what is said beside it, fields of it said to be
// observations (0048), and two versions compared (0040).
// The checks of what the page
// asks for, keeps and is refused (gate-privacy.mjs) come after this, so that
// they hold of a form opened as of an answer typed.
//
// The file input is the browser's, given its file by Playwright as a chooser
// would; a file let go is a DragEvent made in the page, since no browser
// lets a script move a person's file: how the window's own drag looks is a
// person's to see.

import { isDeepStrictEqual } from 'node:util'
import * as core from '@formancy/health-core'
import * as questionnaire from '@formancy/health-questionnaire'
import { demoReferral, demoResponseContext, DEMO_NAMES } from '../../../scripts/validator/demo-referral.mjs'
import { demoVitals, demoVitalsContext, DEMO_VITALS_NAMES } from '../../../scripts/validator/demo-vitals.mjs'
import { describeFocus } from './gate-page.mjs'
import { bring, enter, focused, labelOf, linesDrawn, putAway, view } from './gate-visitor.mjs'

/** The referral's form under another name: whole, and not the page's. */
const OWN = { ...demoReferral, id: 'gate-own', title: 'Eigenes Formular' }

/** With a field no Questionnaire item says, and a text that is missing in one language. */
const REFUSED = {
  ...OWN,
  specVersion: '7',
  title: 'Mit Unterschrift',
  model: { fields: [...demoReferral.model.fields, { key: 'mark', type: 'signature', label: 'Unterschrift' }] },
}

/** A question asked at some length, in every language. */
const LONG = 'Wie, womit und in welcher Lage gemessen wurde, in eigenen Worten'

/** The measurements' form under another name, of whose fields the page knows nothing, and that question in it. */
const MEASURED = {
  ...demoVitals,
  id: 'gate-measured',
  title: 'Eigene Messung',
  model: { fields: [...demoVitals.model.fields, { key: 'how', type: 'text', label: { $t: 'how.label' } }] },
  i18n: {
    ...demoVitals.i18n,
    messages: Object.fromEntries(Object.entries(demoVitals.i18n.messages).map(([language, messages]) => [language, { ...messages, 'how.label': LONG }])),
  },
}

/** What the page says of a form at first (src/own.ts). */
const FIRST = { base: 'https://forms.example.org/fhir', status: 'draft', languages: ['fr', 'it', 'en'] }

/** What the package makes of a form with that. */
function madeInNode(form) {
  const result = questionnaire.toQuestionnaire(form, FIRST)
  if (!result.ok) throw new Error(`health-questionnaire refuses the gate's own form: ${result.refusals.map(({ message }) => message).join('; ')}`)
  return core.writeJson(result.questionnaire)
}

/** Null where Tab, pressed as often as `dialog` has controls and more, stays in it or on the browser's own; or where it went. */
async function keepsTheKeyboard(page, dialog) {
  for (let press = 0; press < 12; press += 1) {
    await page.keyboard.press('Tab')
    if (!(await dialog.evaluate((element) => element.contains(document.activeElement) || document.activeElement === document.body)))
      return `Tab ${String(press + 1)} went to ${await describeFocus(page)}`
  }
  return null
}

/** Null where every one of `controls` is whole in the dialog's window with nothing over it; or which is not. */
async function inTheDialog(controls) {
  for (const [name, control] of Object.entries(controls)) {
    const seen = await control.evaluate((element) => {
      const [box, own] = [element.closest('dialog').getBoundingClientRect(), element.getBoundingClientRect()]
      const over = document.elementFromPoint((own.left + own.right) / 2, (own.top + own.bottom) / 2)
      return own.top >= box.top && own.bottom <= box.bottom && over !== null && element.contains(over)
    })
    if (!seen) return `${name} is out of view`
  }
  return null
}

/** The dialog opened, kept to, and closed again by Escape, with the keyboard back on what opened it. */
async function theDialog({ check }, at, measured) {
  const { page, w } = at
  const opener = at.button(w.open.button)
  const dialog = page.getByRole('dialog', { name: w.open.heading, exact: true })
  await enter(opener)
  await dialog.waitFor()
  await measured('the dialog for a form')
  const kept = await keepsTheKeyboard(page, dialog)
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached' })
  check('the dialog for a form keeps the keyboard, and gives it back to what opened it on Escape', kept ?? (await focused(page, opener)))
  // Closed as Escape closes it, and another control gone to before the frame in which the page is told so.
  await enter(opener)
  await dialog.waitFor()
  const chooser = page.getByRole('combobox', { name: w.example.label, exact: true })
  await chooser.evaluate(async (next) => {
    const closed = document.querySelector('dialog')
    const told = new Promise((resolve) => closed.addEventListener('close', resolve))
    closed.close()
    next.focus()
    await told
    await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)))
  })
  check('the dialog closed, the keyboard stays where its visitor has gone since', await focused(page, chooser))
}

/** Until the form of `title` is what is open, by the list's name. */
const opened = (page, title) => page.getByRole('table', { name: new RegExp(`^${title}`) }).waitFor()

/** A file chosen, and one let go on the page. */
async function fromFiles({ check }, at) {
  const { page, w } = at
  await enter(at.button(w.open.button))
  await page
    .getByRole('dialog')
    .locator('input[type="file"]')
    .setInputFiles({ name: 'form.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(OWN)) })
  await opened(page, OWN.title)
  check(
    'a form of the visitor’s own, chosen as a file, becomes the Questionnaire the package makes of it in Node, byte for byte',
    (await at.bytesOf('questionnaire')) === madeInNode(OWN) ? null : 'the bytes differ',
  )
  const said = (await page.getByText(w.verdict.own.missing(2), { exact: true }).count()) === 1
  const inProgress = await (async () => {
    await enter(at.button(w.views.fill))
    const status = JSON.parse((await at.bytesOf('response')) ?? '{}').status
    await enter(at.button(w.views.fields))
    return status
  })()
  check(
    'with no answer yet, its response is in progress, and the page counts what is missing',
    said && inProgress === 'in-progress' ? null : `its status is ${String(inProgress)}${said ? '' : ', and the count is not said'}`,
  )
  const other = { ...OWN, title: 'Losgelassen' }
  const held = await page.evaluate((text) => {
    const files = new DataTransfer()
    files.items.add(new File([text], 'form.json', { type: 'application/json' }))
    const drag = (type) => document.body.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: files }))
    // Not cancelled, the browser would leave the page for the file.
    return { over: !drag('dragover'), dropped: !drag('drop') }
  }, JSON.stringify(other))
  await opened(page, other.title)
  check('and one let go on the page is opened, not gone to', held.over && held.dropped ? null : `the page let the browser have ${JSON.stringify(held)}`)
}

/** A text pasted that is no form, and one the package refuses, and the dialog of what is said beside it. */
async function refusedAndDescribed({ check }, at, measured) {
  const { page, w } = at
  await enter(at.button(w.open.button))
  const paste = page.getByRole('textbox', { name: w.open.paste, exact: true })
  await paste.fill('{"model":')
  await enter(at.button(w.open.go))
  const why = (await page.getByRole('alert').textContent()) ?? ''
  await measured('no form, in the dialog')
  await paste.fill(JSON.stringify(REFUSED))
  await enter(at.button(w.open.go))
  await opened(page, REFUSED.title)
  const landed = await focused(page, page.getByRole('table').getByRole('button', { name: 'Unterschrift', exact: true }))
  check(
    'what is no form is said to be none, and a form refused opens at the field it is refused for',
    why === w.open.why.json ? landed : `the dialog says ${JSON.stringify(why)}`,
  )
  await measured('a form of the visitor’s own, refused')
  await enter(at.button(w.details.change))
  const base = page.getByRole('textbox', { name: w.details.base, exact: true })
  await base.waitFor()
  await measured('what is said beside a form')
  await page.keyboard.press('Escape')
  await base.waitFor({ state: 'detached' })
}

/** What a visitor says beside a form of their own reaches its Questionnaire. */
async function described({ check }, at) {
  const { page, w } = at
  await enter(at.button(w.open.button))
  await page.getByRole('textbox', { name: w.open.paste, exact: true }).fill(JSON.stringify(OWN))
  await enter(at.button(w.open.go))
  await opened(page, OWN.title)
  await enter(at.button(w.details.change))
  await page.getByRole('textbox', { name: w.details.base, exact: true }).fill('https://praxis.example/fhir')
  await enter(at.button(w.details.apply))
  await page.getByRole('dialog').waitFor({ state: 'detached' })
  const { url } = JSON.parse((await at.bytesOf('questionnaire')) ?? '{}')
  check('what is said beside it reaches its Questionnaire', url === 'https://praxis.example/fhir/Questionnaire/gate-own' ? null : `its url is ${String(url)}`)
}

/** The Observation the package makes in Node of `answers` to the measurements, where the field `key` alone is said to be one, as the measurements' own host says it. */
function observedInNode(key, answers) {
  const context = {
    questionnaire: { ...FIRST, observations: { [key]: demoVitalsContext.observations[key] } },
    status: 'completed',
    authored: demoResponseContext.authored,
    subject: { reference: DEMO_VITALS_NAMES.patient },
  }
  const made = questionnaire.toObservations(MEASURED, answers, context, { reference: DEMO_NAMES.response })
  if (!made.ok) throw new Error(`health-questionnaire refuses the gate's own Observation: ${made.refusals.map(({ message }) => message).join('; ')}`)
  return core.writeJson(made.observations[0].observation)
}

/** Fields of a visitor's form said to be observations: a group with its components, by the keyboard, and what the package refuses of it. */
async function named({ check }, at, measured) {
  const { page, w, language } = at
  const words = demoVitals.i18n.messages[language]
  await enter(at.button(w.open.button))
  await page.getByRole('textbox', { name: w.open.paste, exact: true }).fill(JSON.stringify(MEASURED))
  await enter(at.button(w.open.go))
  await opened(page, MEASURED.title)
  await enter(page.getByRole('table').getByRole('button', { name: words['pressure.label'], exact: true }))
  await bring(at, 'observations')
  await measured('a field nobody says is an observation')
  await enter(at.button(w.naming.start))
  const dialog = page.getByRole('dialog', { name: `${w.naming.heading} ${words['pressure.label']}`, exact: true })
  await dialog.waitFor()
  const always = {
    'what it is about': dialog.getByRole('heading', { level: 2 }),
    'the way out': dialog.getByRole('button', { name: w.results.close, exact: true }),
    'the way to finish': dialog.getByRole('button', { name: w.details.apply, exact: true }),
  }
  check('a dialog longer than the window shows what it is about, the way out and the way to finish', await inTheDialog(always))
  const { pressure } = demoVitalsContext.observations
  const inputs = (name) => dialog.getByRole('textbox', { name: w.naming[name], exact: true })
  for (const [index, { code, unit }] of [pressure, ...Object.values(pressure.components)].entries()) {
    await inputs('code').nth(index).fill(code[0].code)
    await inputs('display').nth(index).fill(code[0].display)
    // The group has no unit of its own; the last is forgotten first, which the package refuses.
    if (unit !== undefined && index === 1) await inputs('unit').nth(0).fill(unit.code)
    if (unit !== undefined)
      await inputs('unitText')
        .nth(index - 1)
        .fill(index === 1 ? unit.text : '')
  }
  await dialog.getByRole('combobox', { name: w.naming.category, exact: true }).selectOption(pressure.category)
  await enter(dialog.getByRole('button', { name: w.details.apply, exact: true }))
  await dialog.getByText(w.resources.technical(1), { exact: true }).waitFor()
  const unit = inputs('unit').nth(1)
  const led = await focused(page, unit)
  const asItSays = dialog.getByText(w.naming.needs.unit, { exact: true })
  check(
    'a unit forgotten keeps the dialog open, with the keyboard at its input, that in view and what is wrong under it',
    led ?? (await inTheDialog({ 'its input': unit, 'what is wrong': asItSays, ...always })),
  )
  await measured('what the package refuses of an observation')
  await unit.fill(pressure.components.diastolic.unit.code)
  await inputs('unitText').nth(1).fill(pressure.components.diastolic.unit.text)
  await enter(dialog.getByRole('button', { name: w.details.apply, exact: true }))
  await dialog.waitFor({ state: 'detached' })
  check(
    'a field said to be an observation leaves the keyboard on what was said of it',
    await focused(page, at.detail('observations').getByRole('heading', { name: words['pressure.label'], exact: true })),
  )
  await measured('an observation with no answer yet')
  await view(at, 'fill')
  const inset = await page.locator('.pane > .banner').evaluate((notice) => {
    const [pane, own] = [notice.parentElement.getBoundingClientRect(), notice.getBoundingClientRect()]
    return Math.min(own.left - pane.left, pane.right - own.right)
  })
  check('the notice over the form stands off the edge of the window', inset >= 8 ? null : `it stands ${String(Math.round(inset))}px off`)
  const field = (key) => page.locator('.paper').getByLabel(words[`${key}.label`])
  await field('weight').fill('80.5')
  await field('systolic').fill('141')
  await bring(at, 'observations')
  const [bytes, expected] = [await at.bytesOf('observations'), observedInNode('pressure', { weight: 80.5, pressure: { systolic: 141 } })]
  await measured('an Observation of the visitor’s own form')
  check('and its answers become the Observation the package makes of them in Node, byte for byte', bytes === expected ? null : 'the bytes differ')
  await view(at, 'fields')
  const past = await page.locator('.pane').evaluate((pane) => pane.scrollWidth - pane.clientWidth)
  check('a long question wraps in the list, and pushes no code out of it', past <= 0 ? null : `the list is ${String(past)}px wider than its place`)
}

/** The rows of the comparison, each by its linkId and how it differs, in the page's words. */
const differences = (page) =>
  page
    .getByRole('table')
    .locator('tbody tr')
    .evaluateAll((rows) => rows.map((row) => [row.querySelector('.key')?.textContent ?? '', row.querySelector('.how')?.textContent ?? '']))

/** Two versions compared (0040): the page's own to begin with, then the visitor's form opened twice, the second time changed. */
async function twoVersions({ check }, at, measured) {
  const { page, w } = at
  await page.getByRole('combobox', { name: w.example.label, exact: true }).selectOption('sample')
  await enter(at.button(w.views.compare))
  await page.getByText(w.compare.example, { exact: true }).waitFor()
  await measured('two versions compared')
  // The specialty has one option more: its line stands in the JSON, in view, beside the list or over it.
  await enter(page.getByRole('table').getByRole('button', { name: labelOf(at.language, 'specialty.label'), exact: true }))
  const json = page.getByRole('region', { name: w.compare.asJson, exact: true })
  const came = await linesDrawn(json, 'came')
  if (at.narrow) await measured('a difference over the list')
  await putAway(at)
  check(
    'a field that differs brings up the lines that came, in view',
    came.text.includes('ophthalmology') && came.inView ? null : `${String(came.count)} lines came${came.inView ? '' : ', out of view'}`,
  )
  const open = async (form) => {
    await enter(at.button(w.open.button))
    await page.getByRole('textbox', { name: w.open.paste, exact: true }).fill(JSON.stringify(form))
    await enter(at.button(w.open.go))
    await opened(page, form.title)
  }
  await open(OWN)
  const [first, ...rest] = OWN.model.fields
  await open({ ...OWN, title: 'Zweite Fassung', model: { fields: [{ ...first, required: false }, ...rest.slice(0, -1)] } })
  await enter(at.button(w.views.compare))
  const found = await differences(page)
  const { kinds } = w.compare
  const expected = [
    ['', kinds.changed],
    [first.key, kinds.changed],
    [rest.at(-1).key, kinds.removed],
  ]
  check(
    'a form opened again is compared with the version before it, field by field',
    isDeepStrictEqual(found, expected) ? null : `it says ${JSON.stringify(found)}`,
  )
  await enter(at.button(w.views.fields))
}

/** The whole of it; the page is left on its own referral, as the checks after it expect. */
export async function ownForm(gate, at, measured) {
  const { page, w } = at
  await putAway(at)
  await enter(at.button(w.views.fields))
  await theDialog(gate, at, measured)
  await fromFiles(gate, at)
  await refusedAndDescribed(gate, at, measured)
  await described(gate, at)
  await named(gate, at, measured)
  await twoVersions(gate, at, measured)
  await page.getByRole('combobox', { name: w.example.label, exact: true }).selectOption('sample')
  await page.getByText(w.verdict.made, { exact: true }).waitFor()
}
