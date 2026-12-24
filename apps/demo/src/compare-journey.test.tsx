import { fromBase64Binary } from '@formancy/health-core'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import facts from 'virtual:formancy-health-demo/facts'
import letter from 'virtual:formancy-health-demo/letter'
import sample from 'virtual:formancy-health-demo/sample'
import { Demo } from './demo.js'
import { unnamed, violations } from './test-accessible.js'
import { LANGUAGES, WORDS, type Language } from './words/index.js'

/**
 * Two versions of a form compared on the page (0040), by role and accessible
 * name, in jsdom: the referral with the draft before it, a form of the
 * visitor's own with the one they opened before, and what cannot be
 * compared. What differs is compare.test.ts's.
 */
const en = WORDS.en
const pdf = fromBase64Binary(letter.pdfa2b, 'letter')
const plain = fromBase64Binary(letter.plain, 'plain letter')

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const open = (language: Language = 'en') => render(<Demo sample={sample} pdf={pdf} plain={plain} facts={facts} language={language} />)
const button = (name: string) => screen.getByRole('button', { name })
const mine = (title: string, fields: readonly object[], more: object = {}) => ({ specVersion: '7', id: 'mine', title, model: { fields }, ...more })
const name = { key: 'name', type: 'text', label: 'Name' }
const born = { key: 'born', type: 'date', label: 'Born' }
const note = { key: 'note', type: 'text', label: 'Note' }

async function paste(user: UserEvent, opener: string, form: unknown): Promise<void> {
  await user.click(button(opener))
  fireEvent.change(screen.getByRole('textbox', { name: en.open.paste }), { target: { value: JSON.stringify(form) } })
  await user.click(button(en.open.go))
}

/** The rows of the comparison: the field, how it differs, and in what. */
const rows = () =>
  within(screen.getByRole('table'))
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole('cell')
        .map(({ textContent }) => textContent),
    )
const lines = (tag: 'ins' | 'del') =>
  [...screen.getByRole('region', { name: en.compare.asJson }).querySelectorAll(tag)].map(({ textContent }) => textContent.trim().replace(/,$/, ''))

describe('the referral compared with the draft before it', () => {
  // The page shows what a comparison is before anybody brings two forms.
  test.each(LANGUAGES)('is there to see at once, in %s', async (language) => {
    const user = userEvent.setup()
    open(language)
    const w = WORDS[language]
    await user.click(button(w.views.compare))
    expect(screen.getByText(w.compare.example, { normalizer: (text) => text })).toBeDefined()
    const kinds = rows().map(([, kind]) => kind)
    for (const kind of ['added', 'removed', 'changed'] as const) expect(kinds, kind).toContain(w.compare.kinds[kind])
    expect([...(await violations()), ...unnamed()]).toEqual([])
  })

  // Each row brings up its own difference, the line that went and the line
  // that came marked as such, and the keys go from row to row.
  test('shows each difference in the JSON, line by line, gone through by the arrows', async () => {
    const user = userEvent.setup()
    open()
    await user.click(button(en.views.compare))
    // The field chosen in the list stays chosen, where it is one that differs.
    expect(screen.getByRole('heading', { name: 'Question for the specialist' })).toBeDefined()
    await user.click(button(en.compare.whole))
    expect(lines('del')).toContain('"status": "draft"')
    expect(lines('ins')).toEqual(expect.arrayContaining(['"version": "1"', '"status": "active"']))
    await user.keyboard('{ArrowDown}')
    const heading = screen.getByRole('region', { name: en.compare.detail }).querySelector('h2')
    expect(heading?.textContent).toBe(document.activeElement?.textContent)
    await user.click(button('Specialty'))
    expect(lines('ins')).toContain('"code": "ophthalmology"')
    expect(lines('del')).toEqual([])
    // What is the same is folded, or the one option new would stand under a hundred lines that are not; unfolded, the JSON is whole.
    const region = screen.getByRole('region', { name: en.compare.asJson })
    expect(region.textContent).not.toContain('dermatology')
    const fold = within(region).getAllByRole('button', { name: /lines the same$/ })[0] as HTMLElement
    await user.click(fold)
    expect(region.textContent).toContain('dermatology')
    expect(document.activeElement).toBe(region)
  })
})

describe('a field chosen that is the same in both', () => {
  // It has no row to be chosen by: kept, the pane would say that nothing
  // differs beside a list of what does.
  test('gives way to the first difference', async () => {
    const user = userEvent.setup()
    open()
    await user.click(button('An interpreter is needed'))
    await user.click(button(en.views.compare))
    expect(screen.getByRole('heading', { name: en.compare.whole })).toBeDefined()
    expect(button(en.compare.whole).getAttribute('aria-current')).toBe('true')
  })
})

describe('a field only the version before had', () => {
  // The form has none of that name to fill in, and the response no lines of it.
  test('is not what is chosen once the form is filled in', async () => {
    const user = userEvent.setup()
    open()
    await user.click(button(en.views.compare))
    await user.click(button('Practice fax'))
    await user.click(button(en.views.fill))
    expect(screen.queryByRole('heading', { name: /fax/i })).toBeNull()
    expect(screen.getByRole('heading', { name: 'Question for the specialist' })).toBeDefined()
  })
})

describe('a form of the visitor’s own', () => {
  // The day's work: the form changed in an editor and opened again. What it
  // was is what was open, and nobody has to look for the older file.
  test('opened again, is compared with the version open before it', async () => {
    const user = userEvent.setup()
    open()
    await paste(user, en.open.button, mine('First', [name, born]))
    await user.click(button(en.views.compare))
    expect(screen.getByText(en.compare.none)).toBeDefined()
    expect(screen.getByText(en.compare.nothingBeside)).toBeDefined()
    await paste(user, en.open.button, mine('Second', [{ ...name, required: true }, note]))
    await user.click(button(en.views.compare))
    expect(rows()).toEqual([
      [en.compare.whole, en.compare.kinds.changed, '', en.compare.members.title],
      ['Name', en.compare.kinds.changed, 'name', en.compare.members.required],
      ['Born', en.compare.kinds.removed, 'born', ''],
      ['Note', en.compare.kinds.added, 'note', ''],
    ])
    expect(screen.getByText(en.compare.same(0))).toBeDefined()
  })

  test('is compared with an earlier version asked for, and stays what is open', async () => {
    const user = userEvent.setup()
    open()
    await paste(user, en.open.button, mine('Now', [name, born]))
    await user.click(button(en.views.compare))
    await paste(user, en.compare.openBefore, mine('Now', [name]))
    expect(rows()).toEqual([['Born', en.compare.kinds.added, 'born', '']])
    await user.click(button(en.views.fields))
    expect(screen.getByRole('table', { name: /^Now/ })).toBeDefined()
    expect(within(screen.getByRole('table')).getAllByRole('button')).toHaveLength(2)
    await user.click(button(en.views.compare))
    await paste(user, en.compare.openBefore, mine('Now', [name, born]))
    expect(screen.getByText(en.compare.nothing)).toBeDefined()
  })

  // Opened to compare with, a version changes what differs under what was
  // chosen: kept, the pane would say that nothing does beside a list of what
  // does, and the keyboard would be on a control that is gone.
  test('goes to the first difference once an earlier version is opened, the keyboard with it', async () => {
    const user = userEvent.setup()
    open()
    await paste(user, en.open.button, mine('Now', [name, born, note]))
    await user.click(button(en.views.compare))
    await paste(user, en.compare.openBefore, mine('Now', [name, born]))
    expect(document.activeElement).toBe(button('Note'))
    expect(button('Note').getAttribute('aria-current')).toBe('true')
    expect(within(screen.getByRole('region', { name: en.compare.detail })).getByRole('heading', { name: 'Note' })).toBeDefined()
    // Nothing differs, or nothing can be compared: the keyboard is on what asked for it.
    for (const same of [mine('Now', [name, born, note]), mine('Now', [{ key: 'mark', type: 'signature', label: 'Mark' }])]) {
      await paste(user, en.compare.openBefore, same)
      expect(document.activeElement).toBe(button(en.compare.openBefore))
    }
  })

  // The version somebody wants to compare with is the last that was another
  // and was whole: a mistake opened and put right, or the same file opened
  // twice, is none.
  test('is compared with the last version that was another and made a Questionnaire', async () => {
    const user = userEvent.setup()
    open()
    const second = mine('Now', [name, born])
    await paste(user, en.open.button, mine('Now', [name]))
    await paste(user, en.open.button, mine('Now', [name, { ...born, type: 'signature' }]))
    await paste(user, en.open.button, second)
    await user.click(button(en.views.compare))
    expect(rows()).toEqual([['Born', en.compare.kinds.added, 'born', '']])
    await paste(user, en.open.button, second)
    await user.click(button(en.views.compare))
    expect(rows()).toEqual([['Born', en.compare.kinds.added, 'born', '']])
  })

  // Another form is no version of this one: compared, every field of the one
  // would be gone and every field of the other new. What was said beside
  // each stands when it comes back.
  test('is not compared with another form, and finds what was said beside it again', async () => {
    const user = userEvent.setup()
    open()
    await paste(user, en.open.button, mine('Mine', [name]))
    await user.click(button(en.details.change))
    fireEvent.change(screen.getByRole('textbox', { name: en.details.base }), { target: { value: 'https://praxis.example/fhir' } })
    await user.click(button(en.details.apply))
    await paste(user, en.open.button, { ...mine('Other', [born]), id: 'other' })
    await user.click(button(en.views.compare))
    expect(screen.getByText(en.compare.none)).toBeDefined()
    await paste(user, en.open.button, mine('Mine', [name, note]))
    expect(screen.getByRole('region', { name: en.resources.asJson(en.questionnaire.heading) }).getAttribute('data-json')).toContain(
      'https://praxis.example/fhir/Questionnaire/mine',
    )
    await user.click(button(en.views.compare))
    expect(rows()).toEqual([['Note', en.compare.kinds.added, 'note', '']])
  })

  // The base is what both versions stand under: changed for one of them, it
  // would read as a change of every list of options. A version is one's own.
  test('is not said to differ in the base its visitor changed, but in its version', async () => {
    const user = userEvent.setup()
    open()
    const pick = { key: 'pick', type: 'select', label: 'Pick', options: [{ value: 'a', label: 'A' }] }
    await paste(user, en.open.button, mine('Now', [pick]))
    await paste(user, en.open.button, mine('Now', [pick, note]))
    await user.click(button(en.details.change))
    fireEvent.change(screen.getByRole('textbox', { name: en.details.base }), { target: { value: 'https://praxis.example/fhir' } })
    fireEvent.change(screen.getByRole('textbox', { name: en.details.version }), { target: { value: '2' } })
    await user.click(button(en.details.apply))
    await user.click(button(en.views.compare))
    expect(rows().map(([field, , , members]) => [field, members])).toEqual([
      [en.compare.whole, expect.stringContaining(en.compare.members.version)],
      ['Note', ''],
    ])
  })

  // Where one of the two is refused there is nothing to compare, and which
  // of them it is decides where a person looks.
  test('says which of the two makes no Questionnaire', async () => {
    const user = userEvent.setup()
    open()
    const refused = { key: 'mark', type: 'signature', label: 'Mark' }
    await paste(user, en.open.button, mine('A', [name, refused]))
    await paste(user, en.open.button, mine('B', [name]))
    await user.click(button(en.views.compare))
    expect(screen.getByText(en.compare.unmade.before)).toBeDefined()
    await paste(user, en.open.button, mine('C', [refused]))
    await user.click(button(en.views.compare))
    expect(screen.getByText(en.compare.unmade.after)).toBeDefined()
    expect([...(await violations()), ...unnamed()]).toEqual([])
  })

  // On a phone the difference comes up over the list, and goes back to its row.
  test('has its difference over the list in a narrow window, and the keyboard back on the row', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }))
    const user = userEvent.setup()
    open()
    await user.click(button(en.views.compare))
    await user.click(button('Specialty'))
    const detail = screen.getByRole('region', { name: en.compare.detail })
    expect(detail.closest('[inert]')).toBeNull()
    expect(document.querySelectorAll('[inert]').length).toBeGreaterThan(0)
    expect(document.activeElement).toBe(within(detail).getByRole('heading', { name: 'Specialty' }))
    await user.keyboard('{Escape}')
    expect(document.activeElement).toBe(button('Specialty'))
  })
})
