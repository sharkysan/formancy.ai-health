import { fromBase64Binary, writeJson } from '@formancy/health-core'
import { toObservations, type QuestionnaireContext } from '@formancy/health-questionnaire'
import type { FormSchema } from '@formancy/spec'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import facts from 'virtual:formancy-health-demo/facts'
import letter from 'virtual:formancy-health-demo/letter'
import sample from 'virtual:formancy-health-demo/sample'
import { Demo } from './demo.js'
import { unnamed, violations } from './test-accessible.js'
import { blobAt } from './test-setup.js'
import { LANGUAGES, WORDS, type Language } from './words/index.js'

/**
 * A visitor's way to the Observations of their own form (0048), by role and
 * accessible name, in jsdom: a field said to be one, a group with its
 * components, what the package refuses of it, changed and taken back, and
 * what of it stands in the next version of the form. Which fields it can be
 * said of is naming.test.ts's, and what an Observation is made of
 * health-questionnaire's.
 */
const en = WORDS.en
const pdf = fromBase64Binary(letter.pdfa2b, 'letter')
const plain = fromBase64Binary(letter.plain, 'plain letter')

/** The measurements' form under another name, and what the package makes of its answers with what a visitor says of it. */
const mine = { ...sample.vitals.form, id: 'my-form', title: 'Meine Werte' }
const theirs = sample.vitals.questionnaireContext.observations ?? {}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  document.documentElement.lang = ''
})

const label = (key: string, language: Language = 'en') => String(mine.i18n?.messages?.[language]?.[`${key}.label`])
const button = (name: string) => screen.getByRole('button', { name })
const row = (key: string, language: Language = 'en') => within(screen.getByRole('table')).getByRole('button', { name: label(key, language) })
const pane = (words = en) => within(screen.getByRole('region', { name: words.observations.heading }))
const dialog = () => within(screen.getByRole('dialog'))
const box = (name: string, within_ = dialog()) => within_.getByRole<HTMLInputElement>('textbox', { name })
const part = (key: string) => within(dialog().getByRole('group', { name: new RegExp(`^${label(key)}`) }))
const verdict = () =>
  screen
    .getAllByRole('status')
    .map(({ textContent }) => textContent)
    .filter((text) => text !== '')
const shown = (name = en.resources.asJson(en.observations.heading)) => screen.queryByRole('region', { name })?.getAttribute('data-json') ?? undefined

/** The page with `form` opened as a visitor's own, at its Observations. */
async function open(user: UserEvent, form: unknown = mine, language: Language = 'en') {
  const words = WORDS[language]
  render(<Demo sample={sample} pdf={pdf} plain={plain} facts={facts} language={language} />)
  await paste(user, form, words)
  await user.click(button(words.results.tabs.observations))
}
async function paste(user: UserEvent, form: unknown, words = en) {
  await user.click(button(words.open.button))
  fireEvent.change(screen.getByRole('textbox', { name: words.open.paste }), { target: { value: JSON.stringify(form) } })
  await user.click(button(words.open.go))
}

const OPTIONS = ['a', 'b'].map((value) => ({ value, label: `Option ${value}` }))

const type = (input: HTMLElement, value: string) => fireEvent.change(input, { target: { value } })

/** `key` answered with `value`, in the form. */
async function answer(user: UserEvent, key: string, value: string) {
  await user.click(button(en.views.fill))
  type(
    screen.getByLabelText((name) => name.startsWith(label(key)), { selector: 'input' }),
    value,
  )
}

/** The weight said to be one, by its code in LOINC and in kilograms. */
async function nameWeight(user: UserEvent) {
  await user.click(row('weight'))
  await user.click(button(en.naming.start))
  type(box(en.naming.code), '29463-7')
  type(box(en.naming.display), 'Body weight')
  type(box(en.naming.unit), 'kg')
  await user.selectOptions(dialog().getByRole('combobox', { name: en.naming.category }), 'vital-signs')
  await user.click(button(en.details.apply))
}

/** What the package makes, asked of it here, of `answers` with `observations` said. */
function inNode(observations: NonNullable<QuestionnaireContext['observations']>, answers: unknown): string[] {
  const questionnaire = { base: 'https://forms.example.org/fhir', status: 'draft' as const, languages: ['fr', 'it', 'en'], observations }
  const { subject } = sample.vitals.responseContext
  const made = toObservations(
    mine,
    answers,
    { questionnaire, status: 'completed', authored: sample.responseContext.authored, ...(subject === undefined ? {} : { subject }) },
    { reference: sample.names.response },
  )
  if (!made.ok) throw new Error(made.refusals.map(({ message }) => message).join('; '))
  return made.observations.map(({ observation }) => writeJson(observation))
}

describe('a field of one’s own form', () => {
  // The whole way: what a developer comes to see is what becomes of their own
  // question once their application says what it measures.
  test('said to be an observation, becomes the one the package makes of its answer, and says so in the list', async () => {
    const user = userEvent.setup()
    await open(user)
    expect(pane().getByText((text) => text.startsWith(en.observations.unnamed))).toBeDefined()
    expect(screen.queryByRole('columnheader', { name: en.readOut.code })).toBeNull()
    await user.click(button(en.naming.start))
    expect(screen.getByRole('dialog', { name: `${en.naming.heading} ${label('weight')}` })).toBeDefined()
    expect(box(en.naming.system).value).toBe('http://loinc.org')
    // On what is typed first, and not on what closes the dialog.
    expect(document.activeElement).toBe(box(en.naming.code))
    await user.keyboard('{Escape}')
    await nameWeight(user)
    expect(screen.queryByRole('dialog')).toBeNull()
    // The control that led to it is gone, and the keyboard is where what was said stands.
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: label('weight') }))
    const cells = within(row('weight').closest('tr') as HTMLElement)
      .getAllByRole('cell')
      .map(({ textContent }) => textContent)
    expect(cells.slice(4)).toEqual(['29463-7', 'kg'])
    // The weight is required and not answered yet: there is nothing to take one out of, and nothing is wrong.
    // What was said of it stands there all the same.
    expect(pane().getByText(en.observations.unfinished(1))).toBeDefined()
    expect(
      pane()
        .getAllByRole('definition')
        .map(({ textContent }) => textContent),
    ).toEqual(['29463-7 Body weight (LOINC)', 'kg'])
    expect(verdict()).toEqual([en.verdict.own.missing(1)])
    await answer(user, 'weight', '80.5')
    expect(shown()).toBe(inNode({ weight: theirs['weight']! }, { weight: 80.5 })[0])
    expect(verdict()).toEqual([en.verdict.observed(1)])
    expect(pane().getByText('80.5 kg')).toBeDefined()
    expect(pane().getByText((text) => text.startsWith(en.observations.madeOfYours('@formancy/health-questionnaire')))).toBeDefined()
    expect(await screen.findByRole('link', { name: en.resources.download('observation-my-form-weight.json') })).toBeDefined()
    expect([...(await violations()), ...unnamed()]).toEqual([])
  })

  // Its code is not the visitor's own invention for every one of the page's
  // languages: each says the same of the same field.
  test.each(LANGUAGES)('is asked for in %s, with nothing unnamed', async (language) => {
    const user = userEvent.setup()
    const words = WORDS[language]
    await open(user, mine, language)
    await user.click(row('pressure', language))
    await user.click(button(words.naming.start))
    expect(dialog().getAllByRole('textbox', { name: words.naming.code })).toHaveLength(3)
    expect([...(await violations()), ...unnamed()]).toEqual([])
  })

  // Before anything is answered, and before anything is said, nothing is wrong
  // and nothing is counted; a response that is refused is no reason either to
  // say of a field why it is no observation.
  test('is counted among what is made once there is one, and is not refused before it is said to be one', async () => {
    const user = userEvent.setup()
    const fields = [
      { key: 'a', type: 'number', label: 'A', max: 5 },
      { key: 'b', type: 'text', label: 'B' },
    ]
    await open(user, { specVersion: '7', id: 'free', title: 'Free', model: { fields } })
    await user.click(button(en.views.fill))
    await user.click(button(en.results.tabs.observations))
    type(screen.getByLabelText('A'), '9')
    await user.click(screen.getByLabelText('B'))
    expect(verdict()).toEqual([en.verdict.refused.response.one(en.why.bound)])
    expect(pane().getByText((text) => text.startsWith(en.observations.unnamed))).toBeDefined()
    await user.click(button(en.form.reset))
    await user.click(button(en.naming.start))
    type(box(en.naming.code), 'b')
    await user.click(button(en.details.apply))
    expect(verdict()).toEqual([en.verdict.own.made])
    type(screen.getByLabelText('B'), 'x')
    expect(verdict()).toEqual([en.verdict.observed(1)])
  })

  // While a required answer is missing the way leads to that, whichever field is
  // chosen: back at the one already answered, nobody would find what it waits for.
  test('waits for the required answer that is missing, and leads to it', async () => {
    const user = userEvent.setup()
    const fields = [
      { key: 'a', type: 'text', label: 'A' },
      { key: 'more', type: 'text', label: 'More' },
      { key: 'kind', type: 'radio', label: 'Kind', required: true, options: OPTIONS },
    ]
    await open(user, { specVersion: '7', id: 'later', title: 'Later', model: { fields } })
    await user.click(button(en.naming.start))
    type(box(en.naming.code), 'a')
    await user.click(button(en.details.apply))
    await user.click(button(en.views.fill))
    type(screen.getByLabelText('A'), 'x')
    await user.click(screen.getByLabelText('A'))
    expect(pane().getByText(en.observations.unfinished(1))).toBeDefined()
    await user.click(button(en.observations.toMissing))
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Option a' }))
  })

  // Hidden by a rule, a field has nowhere to lead to, and the page says that it
  // is hidden: a way to another field in its place would be a wrong one.
  test('that the form does not show offers no way to its answer', async () => {
    const user = userEvent.setup()
    const fields = [
      { key: 'a', type: 'checkbox', label: 'A' },
      { key: 'b', type: 'text', label: 'B' },
    ]
    const logic = { rules: [{ target: 'b', kind: 'visible', cel: 'a == true' }] }
    await open(user, { specVersion: '7', id: 'hidden', title: 'Hidden', model: { fields }, logic })
    await user.click(within(screen.getByRole('table')).getByRole('button', { name: 'B' }))
    await user.click(button(en.naming.start))
    type(box(en.naming.code), 'b')
    await user.click(button(en.details.apply))
    expect(pane().getByText(en.observations.unanswered)).toBeDefined()
    expect(screen.queryByRole('button', { name: en.observations.answer })).toBeNull()
  })

  // Changed from kilograms to grams, the number is in grams everywhere.
  test('has the unit it was changed to, to read as well as by its code', async () => {
    const user = userEvent.setup()
    await open(user)
    await nameWeight(user)
    await user.click(button(en.naming.change))
    expect(box(en.naming.unitText).value).toBe('')
    type(box(en.naming.unit), 'g')
    await user.click(button(en.details.apply))
    await answer(user, 'weight', '300')
    expect(pane().getByText('300 g')).toBeDefined()
    expect(shown()).not.toContain('kg')
  })

  // The keyboard a phone brings up with an input would cover the dialog.
  test('is asked for on a phone without the keyboard in the way', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }))
    const user = userEvent.setup()
    await open(user)
    await user.click(button(en.naming.start))
    expect(document.activeElement).not.toBe(box(en.naming.code))
  })

  // An answer nobody can be shown an Observation of has a reason, and a
  // dialog for it would only be filled in to be refused.
  test('that can be none says why, and is not asked for', async () => {
    const user = userEvent.setup()
    const fields = [
      { key: 'note', type: 'static', label: 'Note' },
      { key: 'set', type: 'text', label: 'Set', default: 'x' },
      { key: 'rows', type: 'repeater', label: 'Rows', fields: [{ key: 'each', type: 'text', label: 'Each' }] },
    ]
    await open(user, { specVersion: '7', id: 'none', title: 'None', model: { fields } })
    for (const [name, why] of [
      ['Note', 'answerless'],
      ['Set', 'default'],
      ['Each', 'repeated'],
    ] as const) {
      await user.click(within(screen.getByRole('table')).getByRole('button', { name }))
      expect(pane().getByText((text) => text.startsWith(en.observations.cannot[why]))).toBeDefined()
      expect(screen.queryByRole('button', { name: en.naming.start })).toBeNull()
    }
  })

  // The examples' codes are the example's: nothing of them is a visitor's to change.
  test('is asked for of a visitor’s own form alone', async () => {
    const user = userEvent.setup()
    render(<Demo sample={sample} pdf={pdf} plain={plain} facts={facts} language="en" />)
    await user.selectOptions(screen.getByRole('combobox', { name: en.example.label }), 'vitals')
    await user.click(button(en.results.tabs.observations))
    for (const key of ['weight', 'remark']) {
      await user.click(row(key))
      for (const name of [en.naming.start, en.naming.change]) expect(screen.queryByRole('button', { name })).toBeNull()
    }
  })

  /** What the page says at a glance of the one field of a form, said to be an observation and answered: with no unit asked of it, since it is no number. */
  async function glanceAt(user: UserEvent, field: Readonly<Record<string, unknown>>, answered: () => void): Promise<(string | null | undefined)[]> {
    await open(user, { specVersion: '7', id: 'kinds', title: 'Kinds', model: { fields: [{ key: 'one', label: 'One', ...field }] } })
    await user.click(button(en.naming.start))
    expect(dialog().queryByRole('textbox', { name: en.naming.unit })).toBeNull()
    type(box(en.naming.code), 'one')
    await user.click(button(en.details.apply))
    await user.click(button(en.views.fill))
    answered()
    const [terms, values] = [pane().getAllByRole('term'), pane().getAllByRole('definition')]
    return terms.flatMap(({ textContent }, index) => (textContent === en.observations.value ? [values[index]?.textContent] : []))
  }

  // Every kind of answer an Observation has a value for is read at a glance.
  test.each([
    [{ type: 'checkbox' }, () => fireEvent.click(screen.getByLabelText('One')), en.readOut.yes],
    [{ type: 'date' }, () => type(screen.getByLabelText('One'), '2020-02-03'), '2020-02-03'],
    [{ type: 'select', options: OPTIONS }, () => type(screen.getByLabelText('One'), 'b'), 'Option b'],
    [{ type: 'text' }, () => type(screen.getByLabelText('One'), 'as typed'), 'as typed'],
  ] as const)('says its answer at a glance: %o', async (field, answered, said) => {
    expect(await glanceAt(userEvent.setup(), field, answered)).toEqual([said])
  })

  // Several answers are an Observation each, told apart by name and file.
  test('of several answers has one for each, and each leaves by itself', async () => {
    const said = await glanceAt(userEvent.setup(), { key: 'signs', type: 'selectboxes', options: OPTIONS }, () => {
      for (const { label: name } of OPTIONS) fireEvent.click(screen.getByRole('checkbox', { name }))
    })
    expect(said).toEqual(['Option a', 'Option b'])
    for (const [which, file] of [
      ['1/2', 'observation-kinds-signs-1.json'],
      ['2/2', 'observation-kinds-signs-2.json'],
    ] as const) {
      const json = shown(en.resources.asJson(`${en.observations.heading} ${which}`))
      const link = await screen.findByRole('link', { name: en.resources.download(file) })
      expect(await blobAt(link.getAttribute('href') ?? '')?.text(), which).toBe(json)
    }
    expect([...(await violations()), ...unnamed()]).toEqual([])
  })
})

describe('a group of one’s own form', () => {
  // A blood pressure is one Observation, and its two numbers are given their
  // codes where the group is given its own.
  test('is one Observation of the fields given a code, changed from any of them', async () => {
    const user = userEvent.setup()
    await open(user)
    await user.click(row('pressure'))
    await user.click(button(en.naming.start))
    type(box(en.naming.code, within(dialog().getAllByRole('textbox', { name: en.naming.code })[0]?.closest('.pair') as HTMLElement)), '85354-9')
    type(dialog().getAllByRole('textbox', { name: en.naming.display })[0]!, 'Blood pressure panel with all children optional')
    for (const [key, code, name] of [
      ['systolic', '8480-6', 'Systolic blood pressure'],
      ['diastolic', '8462-4', 'Diastolic blood pressure'],
    ] as const) {
      type(part(key).getByRole('textbox', { name: en.naming.code }), code)
      type(part(key).getByRole('textbox', { name: en.naming.display }), name)
      type(part(key).getByRole('textbox', { name: en.naming.unit }), 'mm[Hg]')
      type(part(key).getByRole('textbox', { name: en.naming.unitText }), 'mmHg')
    }
    await user.selectOptions(dialog().getByRole('combobox', { name: en.naming.category }), 'vital-signs')
    await user.click(button(en.details.apply))
    await answer(user, 'weight', '80')
    await answer(user, 'systolic', '141')
    await user.click(screen.getByLabelText((name) => name.startsWith(label('systolic')), { selector: 'input' }))
    expect(shown()).toBe(inNode({ pressure: theirs['pressure']! }, { weight: 80, pressure: { systolic: 141 } })[0])
    // From a number of it, the way leads to the group's dialog, which holds what was said.
    await user.click(button(en.naming.change))
    expect(screen.getByRole('dialog', { name: `${en.naming.heading} ${label('pressure')}` })).toBeDefined()
    expect(part('systolic').getByRole<HTMLInputElement>('textbox', { name: en.naming.unitText }).value).toBe('mmHg')
    for (const name of [en.naming.code, en.naming.display, en.naming.unit, en.naming.unitText]) type(part('diastolic').getByRole('textbox', { name }), '')
    await user.click(button(en.details.apply))
    // Still a control of the field chosen, it keeps the keyboard.
    expect(document.activeElement).toBe(button(en.naming.change))
    const { diastolic: _, ...components } = theirs['pressure']?.components ?? {}
    expect(shown()).toBe(inNode({ pressure: { ...theirs['pressure']!, components } }, { weight: 80, pressure: { systolic: 141 } })[0])
  })
})

describe('a group, and what is in it', () => {
  /** A page of three, as a group is one: a count, one a rule hides, and one that starts with an answer. */
  const grouped = {
    specVersion: '7',
    id: 'grouped',
    title: 'Grouped',
    model: {
      fields: [
        {
          key: 'home',
          type: 'page',
          label: 'Home',
          fields: [
            { key: 'children', type: 'number', label: 'Children', step: 1, min: 0 },
            { key: 'youngest', type: 'number', label: 'Youngest', step: 1, min: 0 },
            { key: 'pets', type: 'text', label: 'Pets', default: 'none' },
          ],
        },
      ],
    },
    logic: { rules: [{ target: 'youngest', kind: 'visible', cel: 'children > 0' }] },
  }
  const partOf = (name: string) => within(dialog().getByRole('group', { name: new RegExp(`^${name}`) }))
  const inList = (name: string) => within(screen.getByRole('table')).getByRole('button', { name })
  async function nameHome(user: UserEvent, ...parts: string[]) {
    await user.click(inList('Home'))
    await user.click(button(en.naming.start))
    type(dialog().getAllByRole('textbox', { name: en.naming.code })[0]!, 'home')
    for (const name of parts) {
      type(partOf(name).getByRole('textbox', { name: en.naming.code }), name.toLowerCase())
      type(partOf(name).getByRole('textbox', { name: en.naming.unit }), '1')
    }
    await user.click(button(en.details.apply))
  }

  // A field that is missing among them without a word would be looked for.
  test('names the fields that can be no component', async () => {
    const user = userEvent.setup()
    await open(user, grouped)
    await user.click(button(en.naming.start))
    expect(dialog().getByText((_, element) => element?.className === 'aside' && element.textContent === `${en.naming.left} Pets`)).toBeDefined()
    expect(dialog().queryByRole('group', { name: /^Pets/ })).toBeNull()
  })

  // One component or two, each is said by its own code, and a count is a
  // number and no more; of one a rule hid nobody left anything out.
  test('says each component by its name, a count as a number, and of one nobody was asked for that', async () => {
    const user = userEvent.setup()
    await open(user, grouped)
    await nameHome(user, 'Children')
    // The way to the answer, of a group whose own control there is none.
    await user.click(button(en.observations.answer))
    expect(document.activeElement).toBe(screen.getByLabelText('Children'))
    // Of a field the form does not show, there is no way to it.
    await user.click(button(en.views.fields))
    await user.click(button(en.results.tabs.observations))
    await user.click(inList('Youngest'))
    await user.click(button(en.naming.start))
    // Asked from a field of the group, the dialog opens at it.
    expect(document.activeElement).toBe(partOf('Youngest').getByRole('textbox', { name: en.naming.code }))
    type(partOf('Youngest').getByRole('textbox', { name: en.naming.code }), 'youngest')
    type(partOf('Youngest').getByRole('textbox', { name: en.naming.unit }), 'a')
    await user.click(button(en.details.apply))
    expect(button(en.observations.answer)).toBeDefined()
    await user.click(button(en.views.fill))
    await user.click(screen.getByLabelText('Children'))
    type(screen.getByLabelText('Children'), '0')
    const glance = () =>
      pane()
        .getAllByRole('term')
        .map(({ textContent }, index) => [textContent, pane().getAllByRole('definition')[index]?.textContent])
    // By its code where it was given no name, and that once.
    expect(glance().slice(-2)).toEqual([
      ['children', '0'],
      ['youngest', en.observations.unasked],
    ])
  })

  // Called a value, the one component would read as the group's own.
  test('says the one component it has by its name too', async () => {
    const user = userEvent.setup()
    await open(user, grouped)
    await nameHome(user, 'Children')
    await user.click(button(en.observations.answer))
    type(screen.getByLabelText('Children'), '2')
    expect(pane().getByText('2')).toBeDefined()
    expect(pane().getAllByRole('term').at(-1)?.textContent).toBe('children')
  })

  // Forgotten, a component is given its code where the others have theirs, and
  // no second Observation of its own beside them.
  test('is asked for again from a field of it that is no component yet', async () => {
    const user = userEvent.setup()
    await open(user, grouped)
    await nameHome(user, 'Children')
    await user.click(inList('Youngest'))
    await user.click(button(en.naming.start))
    expect(screen.getByRole('dialog', { name: `${en.naming.heading} Home` })).toBeDefined()
    expect(partOf('Children').getByRole<HTMLInputElement>('textbox', { name: en.naming.code }).value).toBe('children')
  })
})

describe('what the package refuses of it', () => {
  // Said behind a dialog already closed, a unit forgotten would turn the
  // whole form red, and what was typed would have to be found again.
  test('stands at its input with the dialog open, and the page behind stays as it was', async () => {
    const user = userEvent.setup()
    await open(user)
    await user.click(row('weight'))
    await user.click(button(en.naming.start))
    type(box(en.naming.code), '29463-7')
    await user.click(button(en.details.apply))
    const unit = box(en.naming.unit)
    expect(unit.getAttribute('aria-invalid')).toBe('true')
    expect(document.activeElement).toBe(unit)
    expect(dialog().getByRole('textbox', { name: en.naming.unit, description: (said) => said.startsWith(en.naming.needs.unit) })).toBe(unit)
    expect(box(en.naming.code).getAttribute('aria-invalid')).toBeNull()
    // In the package's own words too, folded, which name where and nothing typed.
    const technical = dialog().getByText(en.resources.technical(1)).closest('details')
    expect(technical?.open).toBe(false)
    expect(technical?.textContent).toContain('context.observations.weight.unit')
    expect(technical?.textContent).not.toContain('29463-7')
    // It is said at the input the keyboard is at, and not a second time over it.
    expect(dialog().queryByRole('alert')).toBeNull()
    expect([...(await violations()), ...unnamed()]).toEqual([])
    expect(verdict()).toEqual([en.verdict.own.missing(1)])
    type(unit, 'kg')
    await user.click(button(en.details.apply))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(cellsOf('weight').slice(4)).toEqual(['29463-7', 'kg'])
  })
  const cellsOf = (key: string) =>
    within(row(key).closest('tr') as HTMLElement)
      .getAllByRole('cell')
      .map(({ textContent }) => textContent)

  test('says of a group that it has no component, and of two components that they are one', async () => {
    const user = userEvent.setup()
    await open(user)
    await user.click(row('pressure'))
    await user.click(button(en.naming.start))
    type(dialog().getAllByRole('textbox', { name: en.naming.code })[0]!, 'p')
    await user.click(button(en.details.apply))
    // At the first field that could be one, with what to do.
    expect(document.activeElement).toBe(part('systolic').getByRole('textbox', { name: en.naming.code }))
    expect(part('systolic').getByText(en.naming.needs.components)).toBeDefined()
    for (const key of ['systolic', 'diastolic']) {
      type(part(key).getByRole('textbox', { name: en.naming.code }), 'same')
      type(part(key).getByRole('textbox', { name: en.naming.unit }), '1')
    }
    await user.click(button(en.details.apply))
    expect(part('diastolic').getByText(en.naming.twice)).toBeDefined()
    expect(part('systolic').queryByText(en.naming.twice)).toBeNull()
  })
})

describe('what was said of a field', () => {
  test('is taken back, and there is no Observation any more', async () => {
    const user = userEvent.setup()
    await open(user)
    await nameWeight(user)
    await user.click(button(en.naming.change))
    expect(box(en.naming.code).value).toBe('29463-7')
    await user.click(button(en.naming.remove))
    expect(pane().getByText((text) => text.startsWith(en.observations.unnamed))).toBeDefined()
    expect(screen.queryByRole('columnheader', { name: en.readOut.code })).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: label('weight') }))
    // Nothing there to take back, nothing offers to.
    await user.click(button(en.naming.start))
    expect(screen.queryByRole('button', { name: en.naming.remove })).toBeNull()
  })

  // The other dialog holds the rest of what is said beside the form: what it
  // does not ask it must not lose.
  test('stands when the details of the Questionnaire are changed', async () => {
    const user = userEvent.setup()
    await open(user)
    await nameWeight(user)
    await user.click(button(en.details.change))
    type(box(en.details.base), 'https://praxis.example/fhir')
    await user.click(button(en.details.apply))
    expect(screen.getByRole('columnheader', { name: en.readOut.code })).toBeDefined()
  })

  // Changed in an editor and opened again, the form keeps its codes where it
  // keeps the fields; a field that is another kind of question now is
  // refused at its row, as the call would be, and put right from there.
  test('stands for the next version of the form, and is put right where the field has changed', async () => {
    const user = userEvent.setup()
    await open(user)
    await nameWeight(user)
    const [weight, ...rest] = mine.model.fields
    await paste(user, { ...mine, model: { fields: [weight, ...rest.slice(1)] } })
    expect(verdict()).toEqual([en.verdict.own.missing(1)])
    expect(screen.getByRole('columnheader', { name: en.readOut.code })).toBeDefined()
    const { min: _min, max: _max, ...typeless } = weight as unknown as Record<string, unknown>
    const asText = { ...mine, model: { fields: [{ ...typeless, type: 'text' }, ...rest] } } as unknown as FormSchema
    await paste(user, asText)
    expect(verdict()).toEqual([en.verdict.refused.questionnaire.one(en.naming.unfit)])
    expect(document.activeElement).toBe(screen.getByRole('button', { name: label('weight'), description: en.naming.unfit }))
    await user.click(button(en.results.tabs.observations))
    expect(screen.getByText(en.response.notMade)).toBeDefined()
    await user.click(button(en.naming.change))
    await user.click(button(en.details.apply))
    expect(verdict()).toEqual([en.verdict.own.missing(1)])
    await user.click(button(en.program.tab))
    expect(screen.getByRole('region', { name: en.program.code }).textContent).not.toContain('kg')
  })

  // Renamed, a field is another one to the page: said with a word, half a blood
  // pressure is no surprise, and unsaid it would go out under a green line.
  test('is said to be gone with a field the next version does not have, by its key', async () => {
    const user = userEvent.setup()
    await open(user)
    await nameWeight(user)
    const [weight, ...rest] = mine.model.fields
    await paste(user, { ...mine, model: { fields: [{ ...weight, key: 'body_weight' }, ...rest] } })
    expect(screen.getByText(en.naming.gone('weight'))).toBeDefined()
    // The examples have nothing to do with it; back at the form, it still stands.
    const choice = screen.getByRole('combobox', { name: en.example.label })
    await user.selectOptions(choice, 'sample')
    expect(screen.queryByText(en.naming.gone('weight'))).toBeNull()
    await user.selectOptions(choice, 'own')
    expect(screen.getByText(en.naming.gone('weight'))).toBeDefined()
    // Said again of the field under its new key, there is nothing left to say.
    await user.click(row('weight'))
    await user.click(button(en.results.tabs.observations))
    await nameWeightFromHere(user)
    expect(screen.queryByText(en.naming.gone('weight'))).toBeNull()
  })

  // An answer the field starts with now is in the way, and the page says that,
  // in the list and in the dialog, which does not close on it.
  test('is refused for an answer the field starts with in the next version, in so many words', async () => {
    const user = userEvent.setup()
    await open(user)
    await nameWeight(user)
    const [weight, ...rest] = mine.model.fields
    await paste(user, { ...mine, specVersion: '7', model: { fields: [{ ...weight, default: 70 }, ...rest] } })
    expect(screen.getByRole('button', { name: label('weight'), description: en.observations.cannot.default })).toBeDefined()
    await user.click(button(en.naming.change))
    await user.click(button(en.details.apply))
    expect(dialog().getByText(en.observations.cannot.default)).toBeDefined()
    await user.click(button(en.naming.remove))
    expect(verdict()).toEqual([en.verdict.own.made])
  })

  // An earlier version may have had another kind of question there: what is
  // said now does not keep the two from being compared.
  test('does not keep an earlier version from being compared', async () => {
    const user = userEvent.setup()
    await open(user)
    await nameWeight(user)
    const [weight, ...rest] = mine.model.fields
    const { min: _min, max: _max, ...typeless } = weight as unknown as Record<string, unknown>
    await user.click(button(en.views.compare))
    await user.click(button(en.compare.openBefore))
    fireEvent.change(screen.getByRole('textbox', { name: en.open.paste }), {
      target: { value: JSON.stringify({ ...mine, model: { fields: [{ ...typeless, type: 'text' }, ...rest] } }) },
    })
    await user.click(button(en.open.go))
    expect(screen.queryByText(en.compare.unmade.before)).toBeNull()
    expect(within(screen.getByRole('table')).getByRole('button', { name: label('weight') })).toBeDefined()
  })

  // The program goes on to what the page shows, once there is something to
  // go on to; and it holds none of the answers, which leave by themselves.
  test('is in the program, which reads the answers from a file of their own', async () => {
    const user = userEvent.setup()
    await open(user)
    await user.click(button(en.program.tab))
    expect(screen.getByText(en.program.intro)).toBeDefined()
    expect(screen.queryByRole('link', { name: /answers/ })).toBeNull()
    await user.click(button(en.results.tabs.observations))
    await nameWeight(user)
    await answer(user, 'weight', '80.5')
    await user.click(button(en.program.tab))
    expect(screen.getByText(en.program.own)).toBeDefined()
    const code = screen.getByRole('region', { name: en.program.code }).textContent
    expect(code).toContain('29463-7')
    expect(code).not.toContain('80.5')
    const link = await screen.findByRole('link', { name: en.resources.download('my-form-answers.json') })
    expect(JSON.parse((await blobAt(link.getAttribute('href') ?? '')?.text()) ?? '')).toEqual({ weight: 80.5 })
  })

  // Over the page in a narrow window, the list under it takes no keyboard:
  // sent to its row, the keyboard would be nowhere.
  test('leaves the keyboard on what was said, where the result covers the page', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }))
    const user = userEvent.setup()
    render(<Demo sample={sample} pdf={pdf} plain={plain} facts={facts} language="en" />)
    await paste(user, mine)
    await user.click(row('weight'))
    await user.click(button(en.results.tabs.observations))
    await nameWeightFromHere(user)
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: label('weight') }))
  })

  // Left covered, the form would take no keyboard and show nothing: the way to the answer would end at the result.
  test('uncovers the form on the way to its answer, where the result covers the page', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }))
    const user = userEvent.setup()
    render(<Demo sample={sample} pdf={pdf} plain={plain} facts={facts} language="en" />)
    await paste(user, mine)
    await user.click(row('weight'))
    await user.click(button(en.results.tabs.observations))
    await nameWeightFromHere(user)
    expect(row('weight').closest('[inert]')).not.toBeNull()
    await user.click(button(en.observations.toMissing))
    const weight = screen.getByLabelText((name) => name.startsWith(label('weight')), { selector: 'input' })
    expect(document.activeElement).toBe(weight)
    expect(weight.closest('[inert]')).toBeNull()
  })
  async function nameWeightFromHere(user: UserEvent) {
    await user.click(button(en.naming.start))
    type(box(en.naming.code), 'w')
    type(box(en.naming.unit), 'kg')
    await user.click(button(en.details.apply))
  }

  // The remark is no observation: beside the form, once a field of it is one,
  // stand the Observations, and what is none says so.
  test('has its Observation beside the form, and before anything is said the answers', async () => {
    const user = userEvent.setup()
    render(<Demo sample={sample} pdf={pdf} plain={plain} facts={facts} language="en" />)
    await paste(user, mine)
    await user.click(button(en.views.fill))
    expect(button(en.results.tabs.response).getAttribute('aria-pressed')).toBe('true')
    await user.click(button(en.views.fields))
    await user.click(button(en.results.tabs.observations))
    await nameWeight(user)
    await user.click(button(en.views.fields))
    await user.click(button(en.views.fill))
    expect(button(en.results.tabs.observations).getAttribute('aria-pressed')).toBe('true')
  })
})
