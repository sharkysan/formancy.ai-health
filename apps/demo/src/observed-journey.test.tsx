import { fromBase64Binary } from '@formancy/health-core'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import facts from 'virtual:formancy-health-demo/facts'
import letter from 'virtual:formancy-health-demo/letter'
import sample from 'virtual:formancy-health-demo/sample'
import { Demo } from './demo.js'
import { byFile, FILES, firstOf } from './exports.js'
import { unnamed, violations } from './test-accessible.js'
import { blobAt } from './test-setup.js'
import { LANGUAGES, WORDS, type Language } from './words/index.js'

/**
 * The measurements, the page's second example (0047), by role and
 * accessible name, in jsdom: that they are the corpus's, which Observation
 * a field's answer is in and what it says at a glance, an answer changed,
 * cleared and refused, and a field that is none. What an Observation is
 * made of is health-questionnaire's suite's.
 */
const en = WORDS.en
const pdf = fromBase64Binary(letter.pdfa2b, 'letter')
const plain = fromBase64Binary(letter.plain, 'plain letter')
const first = byFile(firstOf(sample, pdf))

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  document.documentElement.lang = ''
})

const label = (key: string, language: Language = 'en') => String(sample.vitals.form.i18n?.messages?.[language]?.[`${key}.label`])
const button = (name: string) => screen.getByRole('button', { name })
const row = (key: string) => within(screen.getByRole('table')).getByRole('button', { name: label(key) })
const status = () =>
  screen
    .getAllByRole('status')
    .map(({ textContent }) => textContent)
    .filter((text) => text !== '')

/** The page with the measurements open. */
async function open(user: UserEvent, language: Language = 'en') {
  render(<Demo sample={sample} pdf={pdf} plain={plain} facts={facts} language={language} />)
  await user.selectOptions(screen.getByRole('combobox', { name: WORDS[language].example.label }), 'vitals')
}
const toObservations = (user: UserEvent, language: Language = 'en') => user.click(button(WORDS[language].results.tabs.observations))

/** The Observation shown: its bytes, and the lines of it drawn apart. */
const shown = (language: Language = 'en') => {
  const words = WORDS[language]
  const region = screen.queryByRole('region', { name: words.resources.asJson(words.observations.heading) })
  const lines = (kind: string) => [...(region?.querySelectorAll(`.line.${kind}`) ?? [])].map(({ textContent }) => textContent.trim().replace(/,$/, ''))
  return { json: region?.getAttribute('data-json') ?? undefined, chosen: lines('chosen'), fresh: lines('fresh') }
}

/** What it says at a glance: each term and its definition. */
const glance = () => {
  const pane = screen.getByRole('region', { name: en.observations.heading })
  const said = within(pane).getAllByRole('definition')
  return within(pane)
    .getAllByRole('term')
    .map(({ textContent }, index) => [textContent, said[index]?.textContent])
}
const corpus = (linkId: string) => {
  const outcome = first.get(FILES.vitals.observation(linkId))
  return outcome?.kind === 'made' ? outcome.json : 'none'
}

describe('the measurements, as they open', () => {
  // The page says of them what it says of the referral: that the validator
  // gate judged these very bytes.
  test.each(LANGUAGES)('are made whole, and every Observation is the corpus entry of its name, in %s', async (language) => {
    const user = userEvent.setup()
    await open(user, language)
    const words = WORDS[language]
    expect(status()).toEqual([words.verdict.observed(3)])
    expect(screen.getByText(words.form.sample, { normalizer: (text) => text })).toBeDefined()
    // At the Observations, which they are there for: at the Questionnaire a visitor would read of everything but them (0050).
    expect(shown(language).json).toBe(corpus('weight'))
    for (const key of ['weight', 'height', 'pressure']) {
      await user.click(within(screen.getByRole('table')).getByRole('button', { name: label(key, language) }))
      expect(shown(language).json, key).toBe(corpus(key))
      expect(
        screen.getByText((text) => text.includes(words.resources.corpus(FILES.vitals.observation(key))), { normalizer: (text) => text }),
        key,
      ).toBeDefined()
    }
    expect([...(await violations()), ...unnamed()]).toEqual([])
  })

  // What a form does not say of itself stands with its field: a developer
  // who sees a code there knows that somebody has to give it.
  test('say of each field its code, its unit and what becomes of its answer', async () => {
    const user = userEvent.setup()
    await open(user)
    await user.click(screen.getByRole('button', { name: en.results.tabs.questionnaire }))
    const said = async (key: string) => {
      await user.click(row(key))
      const pane = screen.getByRole('region', { name: en.questionnaire.heading })
      const definitions = within(pane).getAllByRole('definition')
      return Object.fromEntries(
        within(pane)
          .getAllByRole('term')
          .map(({ textContent }, index) => [textContent, definitions[index]?.textContent]),
      )
    }
    expect(await said('weight')).toMatchObject({
      [en.readOut.code]: '29463-7 Body weight (LOINC)',
      [en.readOut.unit]: 'kg',
      [en.readOut.observed.label]: en.readOut.observed.own,
    })
    expect(await said('systolic')).toMatchObject({ [en.readOut.unit]: 'mmHg', [en.readOut.observed.label]: en.readOut.observed.component })
    // Of the one that is none, that it is, and not nothing.
    expect(await said('remark')).toMatchObject({ [en.readOut.observed.label]: en.readOut.observed.none })
    expect(await said('remark')).not.toHaveProperty(en.readOut.code)
    await user.selectOptions(screen.getByRole('combobox', { name: en.example.label }), 'sample')
    expect(within(screen.getByRole('region', { name: en.questionnaire.heading })).queryByText(en.readOut.observed.label)).toBeNull()
  })

  // The list says at a glance which fields are measurements and which are
  // not, and has no column that stands empty: of a condition no field has,
  // or, of the referral, of a code.
  test('are told apart in the list from what is none, by code and unit', async () => {
    const user = userEvent.setup()
    await open(user)
    const headings = () => screen.getAllByRole('columnheader').map(({ textContent }) => textContent)
    const { field } = en.list
    const { type, required, code, unit, shownWhen } = en.readOut
    expect(headings()).toEqual([field, 'linkId', type, required, code, unit])
    const cells = (key: string) =>
      within(row(key).closest('tr') as HTMLElement)
        .getAllByRole('cell')
        .map(({ textContent }) => textContent)
    expect(cells('systolic').slice(4)).toEqual(['8480-6', 'mmHg'])
    expect(cells('pressure').slice(4)).toEqual(['85354-9', ''])
    expect(cells('remark').slice(4)).toEqual(['', ''])
    await user.selectOptions(screen.getByRole('combobox', { name: en.example.label }), 'sample')
    expect(headings()).toEqual([field, 'linkId', type, required, shownWhen])
  })

  // Nobody is referred with them: a tab that leads to a CH ORF document or
  // a letter would stand empty, and the referral has no Observations.
  test('offer the Observations, and no document and no letter; the referral the other way round', async () => {
    const user = userEvent.setup()
    await open(user)
    const tabs = () =>
      within(screen.getByRole('group', { name: en.results.label }))
        .getAllByRole('button')
        .map(({ textContent }) => textContent)
    expect(tabs()).toEqual([en.results.tabs.questionnaire, en.results.tabs.response, en.results.tabs.observations, en.program.tab])
    await toObservations(user)
    await user.selectOptions(screen.getByRole('combobox', { name: en.example.label }), 'sample')
    expect(tabs()).toEqual([en.results.tabs.questionnaire, en.results.tabs.response, en.results.tabs.document, en.results.tabs.letter, en.program.tab])
    expect(status()).toEqual([en.verdict.made])
  })
})

describe('the Observation of a field', () => {
  // The page leads from a question to where its answer went: a number of a
  // blood pressure to its component, and the group to both.
  test('is the one its answer is in, at the lines that say it, and says it at a glance', async () => {
    const user = userEvent.setup()
    await open(user)
    await toObservations(user)
    await user.click(row('weight'))
    expect(glance()).toEqual([
      [en.readOut.code, '29463-7 Body weight (LOINC)'],
      [en.observations.value, '72.5 kg'],
    ])
    expect(shown().chosen).toContain('"value": 72.5')
    await user.click(row('diastolic'))
    expect(shown().json).toBe(corpus('pressure'))
    expect(glance()).toEqual([
      [en.readOut.code, '85354-9 Blood pressure panel with all children optional (LOINC)'],
      ['Systolic blood pressure', '128 mmHg (8480-6)'],
      ['Diastolic blood pressure', '82 mmHg (8462-4)'],
    ])
    expect(shown().chosen).toContain('"value": 82')
    expect(shown().chosen).not.toContain('"value": 128')
    await user.click(row('pressure'))
    expect(shown().chosen).toEqual(expect.arrayContaining(['"value": 128', '"value": 82']))
  })

  // An empty place would leave open whether something went wrong, and what is
  // meant to be none is no failure: it leads to where the answer is.
  test('is none for a field the host does not name, which says so and leads to its answer', async () => {
    const user = userEvent.setup()
    await open(user)
    await toObservations(user)
    await user.click(row('remark'))
    expect(screen.getByText((text) => text.startsWith(en.observations.none)).className).not.toContain('unmade')
    expect(shown().json).toBeUndefined()
    expect(screen.queryByRole('link', { name: /observation/ })).toBeNull()
    await user.click(button(en.observations.toAnswers))
    expect(button(en.results.tabs.response).getAttribute('aria-pressed')).toBe('true')
    // The control went with what it stood in, and the keyboard is not lost with it.
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: label('remark') }))
    const lines = [...document.querySelectorAll('.json .line.chosen')].map(({ textContent }) => textContent)
    expect(lines.join('')).toContain('"linkId": "remark"')
  })

  // The other two results of the measurements are theirs too, by name and by
  // bytes, and their comparison is with a draft of their own.
  test('stands beside a Questionnaire, a response and a draft that are the measurements’ own', async () => {
    const user = userEvent.setup()
    await open(user)
    for (const [result, file] of [
      ['questionnaire', FILES.vitals.questionnaire],
      ['response', FILES.vitals.response],
    ] as const) {
      await user.click(button(en.results.tabs[result]))
      const link = await screen.findByRole('link', { name: en.resources.download(file) })
      const outcome = first.get(file)
      expect(await blobAt(link.getAttribute('href') ?? '')?.text()).toBe(outcome?.kind === 'made' ? outcome.json : 'none')
    }
    await user.click(button(en.views.compare))
    const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1)
    const said = rows.map((each) =>
      within(each)
        .getAllByRole('cell')
        .map(({ textContent }) => textContent),
    )
    expect(said).toContainEqual([
      label('height'),
      en.compare.kinds.changed,
      'height',
      [en.compare.members.unit, en.compare.members.observed, en.compare.members.code].join(', '),
    ])
    expect(said.map(([name]) => name)).toContain(label('systolic'))
  })

  // Its bytes leave as they were made, under a name of their own.
  test('is taken along by itself', async () => {
    const user = userEvent.setup()
    await open(user)
    await toObservations(user)
    await user.click(row('height'))
    const link = await screen.findByRole('link', { name: en.resources.download('observation-demo-height.json') })
    expect(await blobAt(link.getAttribute('href') ?? '')?.text()).toBe(corpus('height'))
    await user.click(button(en.results.copy))
    expect(await navigator.clipboard.readText()).toBe(corpus('height'))
  })
})

describe('an answer to a measurement', () => {
  const field = (key: string) => screen.getByLabelText((name) => name.startsWith(label(key)), { selector: 'input' })
  const type = async (user: UserEvent, key: string, text: string) => {
    await user.clear(field(key))
    if (text !== '') await user.type(field(key), text)
  }

  // Beside the form stands what typing changes, at the field typed in, with
  // its lines marked: that is what the page is for.
  test('changes its Observation beside the form, and nothing says any more that a gate judged it', async () => {
    const user = userEvent.setup()
    await open(user)
    await user.click(button(en.views.fill))
    await type(user, 'systolic', '141')
    expect(glance()).toContainEqual(['Systolic blood pressure', '141 mmHg (8480-6)'])
    expect(shown().fresh).toContain('"value": 141')
    expect(shown().fresh).not.toContain('"value": 82')
    expect(screen.getByText(en.form.remeasured)).toBeDefined()
    expect(screen.queryByText((text) => text.includes(en.resources.corpus(FILES.vitals.observation('pressure'))))).toBeNull()
    // The others stand as they were.
    await user.click(field('height'))
    expect(shown().json).toBe(corpus('height'))
    expect(shown().fresh).toEqual([])
    // Back to the first answers, which no change of the visitor's brought.
    await user.click(field('systolic'))
    await user.click(button(en.form.reset))
    expect(shown().json).toBe(corpus('pressure'))
    expect(shown().fresh).toEqual([])
  })

  // A number typed over another is made again at each digit, and none of them
  // refused on the way, or the page would say that nothing is made of a
  // number that is right in the end.
  test('typed over a digit at a time is never refused on the way', async () => {
    const user = userEvent.setup()
    await open(user)
    await user.click(button(en.views.fill))
    for (const [key, digits] of [
      ['weight', ['8', '80']],
      ['height', ['1', '18', '180']],
      ['systolic', ['1', '14', '141']],
      ['diastolic', ['9', '91']],
    ] as const)
      for (const value of digits) {
        fireEvent.change(field(key), { target: { value } })
        expect(status(), `${key} ${value}`).toEqual([en.verdict.observed(3)])
      }
  })

  // One that is refused leaves nothing to compare with: what stood before it
  // is what the next is compared with, or nothing would be marked, or all.
  test('is compared with what stood before it, past what was refused or left out on the way', async () => {
    const user = userEvent.setup()
    await open(user)
    await user.click(button(en.views.fill))
    await user.click(field('systolic'))
    fireEvent.change(field('systolic'), { target: { value: '1410' } })
    expect(status()).toEqual([en.verdict.refused.response.one(en.why.bound)])
    fireEvent.change(field('systolic'), { target: { value: '141' } })
    expect(shown().fresh).toEqual(['"value": 141'])
    expect(screen.getByText(en.results.fresh(1))).toBeDefined()
    await user.click(field('height'))
    for (const value of ['', '180']) fireEvent.change(field('height'), { target: { value } })
    expect(shown().fresh).toEqual(['"value": 180'])
  })

  // Submitted, the form leads to where the answer last given is: in its
  // Observation, or, of the remark, which is the last a person comes to, in
  // the response, and not to a place that says there is none.
  test.each([
    ['systolic', 'observations'],
    ['remark', 'response'],
  ] as const)('submitted from %s leads to the %s', async (key, result) => {
    const user = userEvent.setup()
    await open(user)
    await user.click(button(en.views.fill))
    await user.click(screen.getByLabelText((name) => name.startsWith(label(key)), { selector: 'input, textarea' }))
    await user.click(button(en.formancy['form.submit'] as string))
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { name: label(key) })))
    expect(button(en.results.tabs[result]).getAttribute('aria-pressed')).toBe('true')
    // Back at a number, its Observation stands beside it again, whichever it was, and by way of the remark too.
    await user.click(screen.getByLabelText((name) => name.startsWith(label('remark')), { selector: 'textarea' }))
    await user.click(field('height'))
    expect(button(en.results.tabs.observations).getAttribute('aria-pressed')).toBe('true')
  })

  // But not where somebody asked for the answers, before or after they submitted
  // the form: the page would take away what they look at.
  test.each([false, true])('leaves the answers beside the form where they were asked for, submitted before: %s', async (submitted) => {
    const user = userEvent.setup()
    await open(user)
    await user.click(button(en.views.fill))
    if (submitted) {
      await user.click(screen.getByLabelText((name) => name.startsWith(label('remark')), { selector: 'textarea' }))
      await user.click(button(en.formancy['form.submit'] as string))
    }
    await user.click(button(en.results.tabs.response))
    await user.click(field('height'))
    expect(button(en.results.tabs.response).getAttribute('aria-pressed')).toBe('true')
  })

  // Half a blood pressure says what is missing, and none of one is none.
  test('left out says that its value is missing, and all of a group left out that there is none', async () => {
    const user = userEvent.setup()
    await open(user)
    await user.click(button(en.views.fill))
    await type(user, 'diastolic', '')
    expect(glance()).toContainEqual(['Diastolic blood pressure', `${en.observations.missing} (8462-4)`])
    expect(status()).toEqual([en.verdict.observed(3)])
    await type(user, 'systolic', '')
    expect(screen.getByText(en.observations.unanswered)).toBeDefined()
    expect(status()).toEqual([en.verdict.observed(2)])
  })

  // A response refused has no Observations, and the page leads to why.
  test('that is refused leaves no Observation, and leads to its field', async () => {
    const user = userEvent.setup()
    await open(user)
    await user.click(button(en.views.fill))
    await type(user, 'weight', '')
    expect(status()).toEqual([en.verdict.refused.response.one(en.why.required)])
    // Where somebody typing looks stands why, and not only that there is none.
    expect(screen.getByText(en.why.required)).toBeDefined()
    expect(screen.getByText(en.observations.notMade)).toBeDefined()
    // At the field it is about, it needs no name; under another's, it would be read as that one's.
    expect(screen.queryByRole('button', { name: label('weight') })).toBeNull()
    await user.click(field('systolic'))
    const pane = within(screen.getByRole('region', { name: en.observations.heading }))
    expect(pane.getAllByRole('listitem')[0]?.textContent).toContain(`${label('weight')}: ${en.why.required}`)
    await user.click(pane.getByRole('button', { name: label('weight') }))
    expect(document.activeElement).toBe(pane.getByRole('heading', { name: label('weight') }))
    await user.click(button(en.verdict.toPlace))
    expect(document.activeElement).toBe(field('weight'))
  })

  // Nobody weighs less than nothing, and a green line over -1 kg would say so.
  test('below nothing is refused', async () => {
    const user = userEvent.setup()
    await open(user)
    await user.click(button(en.views.fill))
    for (const key of ['weight', 'height', 'systolic', 'diastolic']) {
      fireEvent.change(field(key), { target: { value: '-1' } })
      expect(status(), key).toEqual([en.verdict.refused.response.one(en.why.bound)])
      expect(screen.getByText(en.why.bound)).toBeDefined()
      await user.click(button(en.form.reset))
    }
  })
})
