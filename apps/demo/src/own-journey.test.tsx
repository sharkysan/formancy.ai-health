import { fromBase64Binary } from '@formancy/health-core'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { StrictMode } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import facts from 'virtual:formancy-health-demo/facts'
import letter from 'virtual:formancy-health-demo/letter'
import sample from 'virtual:formancy-health-demo/sample'
import { intake } from '../../../scripts/validator/forms.mjs'
import { Demo } from './demo.js'
import { LARGEST } from './own.js'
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
    expect(results.getAllByRole('button').map(({ textContent }) => textContent)).toEqual([
      en.results.tabs.questionnaire,
      en.results.tabs.response,
      en.results.tabs.observations,
      en.program.tab,
    ])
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

  // A file larger than any form the page takes is not read at all. A paste
  // that long sat in the field until Open, and the tab held it meanwhile.
  test('pasted past the largest the page takes, is refused at once, and does not sit in the field', async () => {
    const user = userEvent.setup()
    open()
    await user.click(button(en.open.button))
    const field = screen.getByRole<HTMLTextAreaElement>('textbox', { name: en.open.paste })
    fireEvent.change(field, { target: { value: 'x'.repeat(LARGEST) } })
    expect(field.value).toHaveLength(LARGEST)
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.change(field, { target: { value: 'x'.repeat(LARGEST + 1) } })
    expect(field.value).toHaveLength(LARGEST)
    expect(screen.getByRole('alert').textContent).toBe(en.open.why.long)
    expect(screen.getByRole('dialog')).toBeDefined()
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

  // The browser closes a dialog on Escape at once and tells the page a frame
  // later, and by then somebody quick is on another control: given the
  // keyboard back once more, the control that opened the dialog took the next
  // Enter, and the dialog just closed stood open again.
  test('closed by the browser, leaves the keyboard where its visitor has gone since', async () => {
    const user = userEvent.setup()
    open()
    await paste(user, mine)
    await user.click(button(en.details.change))
    const dialog = screen.getByRole<HTMLDialogElement>('dialog')
    dialog.close()
    expect(document.activeElement).toBe(button(en.details.change))
    button(en.open.button).focus()
    await waitFor(() => expect(dialog.isConnected).toBe(false))
    expect(document.activeElement).toBe(button(en.open.button))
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
    expect(verdict()).toEqual([en.verdict.refused.questionnaire.one(en.why.invalid)])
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

  // Whatever a file holds where a form's member should be, the page stands:
  // it says what the package says, or that formancy cannot draw it. Each
  // member of the form in turn, given each kind of value JSON has, and the
  // list and the form drawn over it; one that stopped the page would show
  // the sentence for that, in place of everything.
  const ODD: readonly unknown[] = [null, true, 7, '', 'a b', 'constructor', [], [7], {}, { $t: 'question.label' }, { __proto__: null, toString: 1 }]
  const MEMBERS = [
    'id',
    'title',
    'specVersion',
    'model',
    'logic',
    'i18n',
    'fields',
    'key',
    'type',
    'label',
    'required',
    'options',
    'option',
    'rules',
    'target',
    'cel',
    'messages',
    'locale',
  ]
  const broken = (member: string, value: unknown): unknown => {
    const { model, logic, i18n, ...rest } = structuredClone(mine) as unknown as Record<string, Record<string, unknown>>
    const fields = model?.['fields'] as Record<string, unknown>[]
    const rules = logic?.['rules'] as Record<string, unknown>[]
    const form: Record<string, unknown> = { ...rest, model, logic, i18n }
    if (member === 'fields') model!['fields'] = value
    else if (['key', 'type', 'label', 'required', 'options'].includes(member)) fields[1]![member] = value
    else if (member === 'option') (fields[1]!['options'] as unknown[])[0] = value
    else if (member === 'rules') logic!['rules'] = value
    else if (member === 'target' || member === 'cel') rules[0]![member] = value
    else if (member === 'messages') i18n!['messages'] = value
    else if (member === 'locale') i18n!['defaultLocale'] = value
    else form[member] = value
    return form
  }
  test.each(MEMBERS)('with anything at all for its %s, does not stop the page', (member) => {
    for (const value of ODD) {
      const said = `${member}: ${JSON.stringify(value)}`
      const { unmount } = open()
      fireEvent.click(button(en.open.button))
      fireEvent.change(screen.getByRole('textbox', { name: en.open.paste }), { target: { value: JSON.stringify(broken(member, value)) } })
      fireEvent.click(button(en.open.go))
      expect(screen.queryByText(en.broken), said).toBeNull()
      // What is no form at all stays in the dialog, which says so.
      if (screen.queryByRole('dialog') === null) {
        fireEvent.click(button(en.views.fill))
        expect(screen.queryByText(en.broken), `${said}, drawn`).toBeNull()
      }
      unmount()
    }
  })

  // formancy fills in a form's defaults when it opens one, and so does a
  // vendor's application: without them the page would count an answer as
  // missing that no application would, and offer a way back to where it is.
  test('starts from the defaults it states, and offers no way back to them until one is changed', async () => {
    const user = userEvent.setup()
    open()
    const fields = [
      { key: 'urgency', type: 'select', label: 'Urgency', required: true, default: 'b', options: ['a', 'b'].map((value) => ({ value, label: value })) },
      { key: 'why', type: 'text', label: 'Why', required: true },
    ]
    await paste(user, { specVersion: '7', id: 'defaults', title: 'Defaults', model: { fields } })
    expect(verdict()).toEqual([en.verdict.own.missing(1)])
    expect(screen.queryByRole('button', { name: en.form.reset })).toBeNull()
    await user.click(button(en.views.fill))
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'Urgency' }).selectedOptions[0]?.textContent).toBe('b')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Urgency' }), 'a')
    await user.click(button(en.form.reset))
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'Urgency' }).selectedOptions[0]?.textContent).toBe('b')
  })

  // A search is of the list it was typed over: kept for the next form it
  // would hide that one's fields, with no box to clear where the form is short.
  test('is listed whole, whatever was looked for in the one before it, and a refusal is led to through a search', async () => {
    const user = userEvent.setup()
    open()
    const many = Array.from({ length: 30 }, (_, at) => ({ key: `f${String(at)}`, type: at === 3 ? 'signature' : 'text', label: `Frage ${String(at)}` }))
    await paste(user, { specVersion: '7', id: 'many', title: 'Many', model: { fields: many } })
    await user.type(screen.getByRole('searchbox', { name: en.list.find }), 'frage 29')
    expect(within(screen.getByRole('table')).getAllByRole('button')).toHaveLength(1)
    await user.click(button(en.verdict.toPlace))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Frage 3', description: en.why.unmapped }))
    await user.type(screen.getByRole('searchbox', { name: en.list.find }), 'frage 29')
    await user.selectOptions(screen.getByRole('combobox', { name: en.example.label }), 'sample')
    expect(within(screen.getByRole('table')).getAllByRole('button')).toHaveLength(sample.form.model.fields.length)
  })

  // A file on a slow drive is read long after the person gave it up: opened
  // then, it would take the place of what they went on to.
  test('is not opened once its reader has moved on', async () => {
    const user = userEvent.setup()
    open()
    const slow = file(JSON.stringify(mine))
    let read: (text: string) => void = () => undefined
    Object.defineProperty(slow, 'text', { value: () => new Promise<string>((resolve) => (read = resolve)) })
    await user.click(button(en.open.button))
    await user.upload(screen.getByLabelText(new RegExp(en.open.file)), slow)
    await user.keyboard('{Escape}')
    await act(async () => {
      read(JSON.stringify(mine))
      await Promise.resolve()
    })
    expect(verdict()).toEqual([en.verdict.made])
    // Let go on the page, and an example chosen meanwhile.
    fireEvent.drop(document.body, { dataTransfer: { types: ['Files'], files: [slow] } })
    await user.selectOptions(screen.getByRole('combobox', { name: en.example.label }), 'gln')
    await act(async () => {
      read(JSON.stringify(mine))
      await Promise.resolve()
    })
    expect(verdict()).toEqual([en.verdict.refused.document.one(en.wrongDigit.gln)])
  })

  // Gone to an example to compare, a person's own form is a choice away and
  // not a file to look for again, and neither are the answers they gave it.
  test('stays in the choice beside the examples', async () => {
    const user = userEvent.setup()
    open()
    const choice = () => screen.getByRole('combobox', { name: en.example.label })
    expect(within(choice()).queryByRole('option', { name: /Your form/ })).toBeNull()
    await paste(user, mine)
    await user.selectOptions(choice(), 'gln')
    expect(verdict()).toEqual([en.verdict.refused.document.one(en.wrongDigit.gln)])
    await user.selectOptions(choice(), 'own')
    expect(json(en.questionnaire.heading)).toMatchObject({ title: 'Mein Formular' })
    await user.click(button(en.views.fill))
    await user.type(screen.getByRole('textbox', { name: label('question') }), 'x')
    await user.selectOptions(choice(), 'sample')
    await user.selectOptions(choice(), 'own')
    expect(verdict()).toEqual([en.verdict.own.missing(1)])
  })
})

describe('a dialog', () => {
  /** The browser as it is: a dialog closed is hidden at once, and says so a task later. */
  function lateToSay(): () => void {
    const late: HTMLDialogElement[] = []
    vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(function (this: HTMLDialogElement) {
      if (!this.open) return
      this.open = false
      late.push(this)
    })
    return () => act(() => late.splice(0).forEach((dialog) => dialog.dispatchEvent(new Event('close'))))
  }
  afterEach(() => vi.restoreAllMocks())

  // Closed and opened again before the browser had said so, it was closed by
  // what the browser said of the one before it: found by CI's gate, one time
  // in eight, on 24 December 2026.
  test('opened again before the browser says the last one closed, stays open', async () => {
    const say = lateToSay()
    open()
    fireEvent.click(button(en.open.button))
    fireEvent.keyDown(document.body, { key: 'Escape' })
    screen.getByRole<HTMLDialogElement>('dialog', { hidden: true }).close()
    fireEvent.click(button(en.open.button))
    say()
    expect(screen.getByRole<HTMLDialogElement>('dialog').open).toBe(true)
  })

  // React runs an effect, its cleanup and the effect again as it develops a
  // page: the closing in between is not the visitor's.
  test('stays open under React’s strict mode, as `pnpm dev` runs the page', () => {
    const say = lateToSay()
    render(
      <StrictMode>
        <Demo sample={sample} pdf={pdf} plain={plain} facts={facts} language="en" />
      </StrictMode>,
    )
    fireEvent.click(button(en.open.button))
    say()
    expect(screen.getByRole<HTMLDialogElement>('dialog').open).toBe(true)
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
    expect(verdict()).toEqual([en.verdict.refused.questionnaire.one(en.why['language-tag'])])
    await user.click(button(en.verdict.toPlace))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: en.places.details, description: en.why['language-tag'] }))
    await user.click(within(screen.getByRole('region', { name: en.questionnaire.heading })).getByRole('button', { name: en.details.change }))
    await user.clear(field(en.details.languages))
    await user.click(button(en.details.apply))
    expect(verdict()).toEqual([en.verdict.own.missing(1)])
  })

  // The row of what is said beside the form goes when nothing of it is
  // refused any more: a keyboard sent back to it would be nowhere.
  test('put right in a narrow window, leaves the keyboard on a row that is there', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }))
    const user = userEvent.setup()
    open()
    await paste(user, mine)
    await user.click(button(en.details.change))
    await user.clear(field(en.details.languages))
    await user.type(field(en.details.languages), 'de_CH')
    await user.click(button(en.details.apply))
    // Its row in the list, and not the way there from the refusal beside it.
    await user.click(within(screen.getByRole('table')).getByRole('button', { name: en.places.details }))
    await user.click(within(screen.getByRole('region', { name: en.questionnaire.heading })).getByRole('button', { name: en.details.change }))
    await user.clear(field(en.details.languages))
    await user.click(button(en.details.apply))
    await user.click(button(en.results.close))
    // In no language but the form's own now, the page's list is in German.
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /^Fragestellung an die Fachperson/ }))
    vi.unstubAllGlobals()
  })
})
