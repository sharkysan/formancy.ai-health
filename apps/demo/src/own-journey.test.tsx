import { fromBase64Binary } from '@formancy/health-core'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { afterEach, describe, expect, test } from 'vitest'
import facts from 'virtual:formancy-health-demo/facts'
import letter from 'virtual:formancy-health-demo/letter'
import sample from 'virtual:formancy-health-demo/sample'
import { intake } from '../../../scripts/validator/forms.mjs'
import { Demo } from './demo.js'
import { unnamed, violations } from './test-accessible.js'
import { WORDS } from './words/index.js'

/**
 * A visitor's way through the page with a form of their own (0039), by role
 * and accessible name, in jsdom: opened each way there is, what is no form,
 * a form formancy refuses, what is said beside it, and the way back to it.
 * What the packages make of such a form is own.test.ts's.
 */
const en = WORDS.en
const pdf = fromBase64Binary(letter.pdfa2b, 'letter')
const plain = fromBase64Binary(letter.plain, 'plain letter')

/** The referral's form under another title and id: a form that is whole, and not the page's. */
const mine = { ...sample.form, id: 'my-form', title: 'Mein Formular' }

afterEach(cleanup)

const open = () => render(<Demo sample={sample} pdf={pdf} plain={plain} facts={facts} language="en" />)
const button = (name: string) => screen.getByRole('button', { name })
const label = (key: string): string => String(sample.form.i18n?.messages?.['en']?.[`${key}.label`])
const verdict = () =>
  screen
    .getAllByRole('status')
    .map(({ textContent }) => textContent)
    .filter((text) => text !== '')
const json = (heading: string): Record<string, unknown> =>
  JSON.parse(screen.getByRole('region', { name: en.resources.asJson(heading) }).getAttribute('data-json') ?? '') as Record<string, unknown>

async function paste(user: UserEvent, form: unknown): Promise<void> {
  await user.click(button(en.open.button))
  fireEvent.change(screen.getByRole('textbox', { name: en.open.paste }), { target: { value: typeof form === 'string' ? form : JSON.stringify(form) } })
  await user.click(button(en.open.go))
}

const file = (text: string, name = 'form.json') => new File([text], name, { type: 'application/json' })

describe('a form of one’s own', () => {
  // The first thing a developer does here: the form in, and what is made of
  // it, with nothing of the page's own referral left beside it.
  test('pasted, is what the page shows: its fields, its Questionnaire and its answers, and no referral or letter', async () => {
    const user = userEvent.setup()
    open()
    await paste(user, mine)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(verdict()).toEqual([en.verdict.own.missing(2)])
    expect(screen.getByText(en.form.own)).toBeDefined()
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: en.example.label }).selectedOptions[0]?.textContent).toBe(en.example.own('Mein Formular'))
    expect(json(en.questionnaire.heading)).toMatchObject({
      url: 'https://forms.example.org/fhir/Questionnaire/my-form',
      status: 'draft',
      title: 'Mein Formular',
    })
    const results = within(screen.getByRole('group', { name: en.results.label }))
    expect(results.getAllByRole('button').map(({ textContent }) => textContent)).toEqual([en.results.tabs.questionnaire, en.results.tabs.response])
    expect(screen.getByRole('link', { name: en.resources.download('questionnaire-my-form.json') })).toBeDefined()
    expect(within(screen.getByRole('region', { name: en.questionnaire.heading })).queryByText(/corpus/)).toBeNull()
    // The keyboard is on the first field, and not on the page where the dialog was.
    expect(document.activeElement).toBe(button(label('question')))
    expect([...(await violations()), ...unnamed()]).toEqual([])
  })

  // The answers are the visitor's from the first on, and complete once
  // every required one is given.
  test('answered, has a response in progress until every required answer is given', async () => {
    const user = userEvent.setup()
    open()
    await paste(user, mine)
    await user.click(button(en.views.fill))
    expect(json(en.response.heading)).toMatchObject({ status: 'in-progress' })
    await user.type(screen.getByRole('textbox', { name: label('question') }), 'x')
    expect(verdict()).toEqual([en.verdict.own.missing(1)])
    await user.selectOptions(screen.getByRole('combobox', { name: label('specialty') }), 'Cardiology')
    expect(verdict()).toEqual([en.verdict.own.made])
    expect(json(en.response.heading)).toMatchObject({ status: 'completed', questionnaire: 'https://forms.example.org/fhir/Questionnaire/my-form' })
    await user.click(button(en.form.reset))
    expect(verdict()).toEqual([en.verdict.own.missing(2)])
  })

  test('is opened from a file chosen, and from one let go on the page', async () => {
    const user = userEvent.setup()
    open()
    await user.click(button(en.open.button))
    await user.upload(screen.getByLabelText(new RegExp(en.open.file)), file(JSON.stringify(mine)))
    await waitFor(() => expect(verdict()).toEqual([en.verdict.own.missing(2)]))
    expect(screen.queryByRole('dialog')).toBeNull()
    const other = { ...mine, title: 'Ein anderes' }
    const dataTransfer = { types: ['Files'], files: [file(JSON.stringify(other))] }
    fireEvent.dragOver(document.body, { dataTransfer })
    expect(screen.getByText(en.open.letGo)).toBeDefined()
    fireEvent.drop(document.body, { dataTransfer })
    await waitFor(() => expect(screen.getByRole('table', { name: /^Ein anderes/ })).toBeDefined())
    expect(screen.queryByText(en.open.letGo)).toBeNull()
  })

  // Text dragged within the page is no file, and formancy's own to take.
  test('is not looked for in what is dragged that is no file', () => {
    open()
    expect(fireEvent.dragOver(document.body, { dataTransfer: { types: ['text/plain'], files: [] } })).toBe(true)
    expect(screen.queryByText(en.open.letGo)).toBeNull()
  })

  // Any file a person has may be let go here. What was open stays, and what
  // is wrong is said where the next try is.
  test('is told from what is none, and the page behind stays as it was', async () => {
    const user = userEvent.setup()
    open()
    await paste(user, '{"model":')
    expect(screen.getByRole('alert').textContent).toBe(en.open.why.json)
    expect([...(await violations()), ...unnamed()]).toEqual([])
    fireEvent.change(screen.getByRole('textbox', { name: en.open.paste }), { target: { value: '{"resourceType":"Questionnaire"}' } })
    await user.click(button(en.open.go))
    expect(screen.getByRole('alert').textContent).toBe(en.open.why.form)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(verdict()).toEqual([en.verdict.made])
    // Opened again, nothing is wrong yet.
    await user.click(button(en.open.button))
    expect(screen.queryByRole('alert')).toBeNull()
    await user.keyboard('{Escape}')
    fireEvent.drop(document.body, { dataTransfer: { types: ['Files'], files: [file('no json')] } })
    expect((await screen.findByRole('alert')).textContent).toBe(en.open.why.json)
  })

  // The two states an own form is opened in most: refused, and refused so
  // early that formancy cannot even draw it.
  test('refused, stands at its place, and is drawn wherever formancy can', async () => {
    const user = userEvent.setup()
    open()
    const fields = [
      { key: 'a', type: 'text', label: 'Anna' },
      { key: 'b', type: 'signatur', label: 'Berta' },
    ]
    await paste(user, { specVersion: '7', id: 'broken', title: 'Kaputt', model: { fields } })
    expect(verdict()).toEqual([en.verdict.refused.questionnaire(1)])
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Berta', description: en.why.invalid }))
    await user.click(button(en.views.fill))
    expect(screen.getByText(en.form.undrawn)).toBeDefined()
    // The broken form is no reason for the next to stay undrawn.
    await paste(user, mine)
    await user.click(button(en.views.fill))
    expect(screen.getByRole('textbox', { name: label('question') })).toBeDefined()
  })

  // The corpus's intake has every field type the package maps, groups, and a
  // list whose options a named source gives, which nothing here answers for:
  // formancy says so where the list would be, and the rest is drawn.
  test('is drawn with every field it has, but a list whose source nothing here answers for', async () => {
    const user = userEvent.setup()
    open()
    await paste(user, intake)
    await user.click(button(en.views.fill))
    expect(screen.queryByText(en.form.undrawn)).toBeNull()
    const site = document.querySelector<HTMLElement>('[data-formancy-field-path="site"]')
    expect(site?.textContent).toMatch(/^Gewünschter Standort.*sites/)
    expect(site?.querySelector('select, input')).toBeNull()
  })

  // Gone to an example to compare, a person's own form is a choice away and
  // not a file to look for again.
  test('stays in the choice beside the examples', async () => {
    const user = userEvent.setup()
    open()
    const choice = () => screen.getByRole('combobox', { name: en.example.label })
    expect(within(choice()).queryByRole('option', { name: /Your form/ })).toBeNull()
    await paste(user, mine)
    await user.selectOptions(choice(), 'gln')
    expect(verdict()).toEqual([en.verdict.refused.document(1)])
    await user.selectOptions(choice(), 'own')
    expect(json(en.questionnaire.heading)).toMatchObject({ title: 'Mein Formular' })
  })
})

describe('what is said beside it', () => {
  const field = (name: string) => screen.getByRole('textbox', { name })

  // In a vendor's application the call hands these over: what they do to
  // the Questionnaire is what the developer is here to see.
  test('is the visitor’s to change, and the Questionnaire follows', async () => {
    const user = userEvent.setup()
    open()
    expect(screen.queryByRole('button', { name: en.details.change })).toBeNull()
    await paste(user, mine)
    await user.click(button(en.details.change))
    expect(field(en.details.base).getAttribute('value')).toBe('https://forms.example.org/fhir')
    expect(field(en.details.languages).getAttribute('value')).toBe('fr, it, en')
    expect([...(await violations()), ...unnamed()]).toEqual([])
    await user.clear(field(en.details.base))
    await user.type(field(en.details.base), 'https://praxis.example/fhir')
    await user.type(field(en.details.version), '3')
    await user.selectOptions(screen.getByRole('combobox', { name: en.details.status }), 'active')
    await user.click(button(en.details.apply))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(json(en.questionnaire.heading)).toMatchObject({ url: 'https://praxis.example/fhir/Questionnaire/my-form', version: '3', status: 'active' })
  })

  // Asked for a language the form has no texts in, each text is a refusal
  // of its own, at its field; a tag that is none is about what is said here,
  // and its way leads back here. The answers given are kept throughout.
  test('refused, leads to the texts that are missing, or back to what was said', async () => {
    const user = userEvent.setup()
    open()
    await paste(user, mine)
    await user.click(button(en.views.fill))
    await user.type(screen.getByRole('textbox', { name: label('question') }), 'x')
    await user.click(button(en.views.fields))
    await user.click(button(en.details.change))
    await user.type(field(en.details.languages), ', es')
    await user.click(button(en.details.apply))
    expect(within(screen.getByRole('table')).getAllByText('A text is missing in a language asked for: Spanish.')).toHaveLength(sample.form.model.fields.length)
    await user.click(button(en.details.change))
    await user.clear(field(en.details.languages))
    await user.type(field(en.details.languages), 'deutsch!')
    await user.click(button(en.details.apply))
    expect(verdict()).toEqual([en.verdict.refused.questionnaire(1)])
    await user.click(button(en.verdict.toPlace))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: en.places.details, description: en.why['language-tag'] }))
    await user.click(within(screen.getByRole('region', { name: en.questionnaire.heading })).getByRole('button', { name: en.details.change }))
    await user.clear(field(en.details.languages))
    await user.click(button(en.details.apply))
    expect(verdict()).toEqual([en.verdict.own.missing(1)])
  })
})
