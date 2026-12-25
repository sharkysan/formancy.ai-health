// The measurements in the browser (0047), the page's second example, after
// the examples broken on purpose (gate-journey.mjs): the Observation of each
// field as the validator gate's corpus holds it, at the lines of the field
// chosen; a number typed over, a letter at a time, and what it brought
// marked; and a number cleared, which says that its value is missing. What
// jsdom cannot say of them: that the lines stand in view, that formancy's
// number fields take what a person types, and how it is laid out.

import { demoVitals } from '../../../scripts/validator/demo-vitals.mjs'
import { bring, enter, linesDrawn, putAway, view } from './gate-visitor.mjs'

/** The measurements' label of `key` in the pass's language, as the form's own catalogue gives it. */
const labelOf = ({ language }, key) => demoVitals.i18n.messages[language][`${key}.label`]

/** The field of `key`, by its label, which a required one's asterisk follows. */
const fieldOf = (at, key) => at.page.locator('.paper').getByLabel(labelOf(at, key))

const row = (at, key) => at.page.getByRole('table').getByRole('button', { name: labelOf(at, key), exact: true })

/** Each Observation as the page opens: its bytes the corpus's, and the lines that say the field chosen in view. */
async function eachAsJudged({ check }, at, measured) {
  const { files, expected } = at
  const wrong = []
  for (const [key, holder, said] of [
    ['weight', 'weight', '"value": 72.5'],
    ['height', 'height', '"value": 178'],
    ['diastolic', 'pressure', '"value": 82'],
  ]) {
    await enter(row(at, key))
    await bring(at, 'observations')
    const bytes = await at.bytesOf('observations')
    const drawn = await linesDrawn(at.json('observations'), 'chosen')
    if (bytes !== expected.files[files.vitals.observation(holder)]) wrong.push(`${key}: other bytes than the corpus's ${holder}`)
    if (!drawn.text.includes(said) || !drawn.inView) wrong.push(`${key}: its lines are ${drawn.inView ? 'another’s' : 'out of view'}`)
    if (key === 'diastolic') await measured('an Observation')
    await putAway(at)
  }
  check('each measurement’s Observation is the corpus’s, byte for byte, at the lines of the field chosen', wrong.length === 0 ? null : wrong.join('; '))
}

/** A number of the blood pressure typed over, and the other cleared. */
async function typedOver({ check }, at, measured) {
  const { page, w } = at
  await view(at, 'fill')
  await fieldOf(at, 'systolic').focus()
  await page.keyboard.press('Control+A')
  await page.keyboard.type('141')
  await bring(at, 'observations')
  const fresh = await linesDrawn(at.json('observations'), 'fresh')
  await measured('a measurement changed')
  await putAway(at)
  check(
    'a number typed over a letter at a time changes its component, and that line alone is marked, in view',
    fresh.count === 1 && fresh.text.includes('"value": 141') && fresh.inView
      ? null
      : `${String(fresh.count)} lines marked${fresh.inView ? '' : ', out of view'}: ${fresh.text.trim().slice(0, 80)}`,
  )
  await fieldOf(at, 'diastolic').focus()
  await page.keyboard.press('Control+A')
  await page.keyboard.press('Delete')
  await bring(at, 'observations')
  const missing = await at.detail('observations').getByText(w.observations.missing, { exact: false }).count()
  const absent = ((await at.bytesOf('observations')) ?? '').includes('"dataAbsentReason"')
  await putAway(at)
  check('and a number cleared says that its value is missing', missing === 1 && absent ? null : 'the page or the Observation does not say it')
}

/** The whole of it; the page is left on its referral, in the list. */
export async function theMeasurements(gate, at, measured) {
  const { page, w } = at
  const chooser = page.getByRole('combobox', { name: w.example.label, exact: true })
  await chooser.selectOption('vitals')
  await page.getByText(w.verdict.observed(3), { exact: true }).waitFor()
  await measured('the measurements')
  await eachAsJudged(gate, at, measured)
  await typedOver(gate, at, measured)
  await view(at, 'fields')
  await chooser.selectOption('sample')
  await page.getByText(w.verdict.made, { exact: true }).waitFor()
}
