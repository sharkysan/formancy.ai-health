import { toQuestionnaire } from '@formancy/health-questionnaire'
import type { FormSchema } from '@formancy/spec'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, test } from 'vitest'
import { intake, intakeContext } from '../../../scripts/validator/forms.mjs'
import { attempt } from './exports.js'
import { FieldList, type Placed } from './field-list.js'
import { readOut } from './read-out.js'
import { placeOf, rowsOf, type Place } from './rows.js'
import { unnamed, violations } from './test-accessible.js'
import { WORDS } from './words/index.js'

/**
 * The list of fields as the page draws it, of the corpus's intake, whose
 * fields nest, one of which has no text, and which has no English: by role
 * and accessible name, with axe. How a row comes to be is rows.test.ts's.
 */
const en = WORDS.en
const form = intake as unknown as FormSchema

const questionnaire = (() => {
  const made = attempt(
    () => toQuestionnaire(form, intakeContext as Parameters<typeof toQuestionnaire>[1]),
    ({ questionnaire: resource }) => resource,
  ).outcome
  if (made.kind !== 'made') throw new Error('the package does not make the intake’s Questionnaire')
  return readOut(made.json, 'en')
})()
const rows = rowsOf(questionnaire, form, 'en')

/** A refusal at `path`, as a package states one. */
const refusal = (rule: string, path: string): Placed => ({
  refusal: { rule, path, message: `${path}: ${rule}` } as Placed['refusal'],
  place: placeOf(path, form, 'questionnaire'),
  named: false,
})

const pressed: Place[] = []

function List({ refused = [], made = true }: { readonly refused?: readonly Placed[]; readonly made?: boolean }) {
  const read = made ? questionnaire : undefined
  const [find, setFind] = useState('')
  const [chosen, setChosen] = useState<Place>({ kind: 'field', key: rows[0]?.key ?? '' })
  return (
    <FieldList
      rows={read === undefined ? rowsOf(undefined, form, 'en') : rows}
      read={read}
      title={form.title}
      refused={refused}
      chosen={chosen}
      onChoose={setChosen}
      onPress={(place) => {
        pressed.push(place)
        setChosen(place)
      }}
      find={find}
      onFind={setFind}
      example="sample"
      gone={[]}
      words={en}
    />
  )
}

afterEach(() => {
  cleanup()
  pressed.length = 0
})

const row = (name: string) => screen.getByRole('button', { name }).closest('tr') as HTMLElement

describe('the list', () => {
  // A row that does not say its linkId, its type or whether it is required
  // sends a reader to the JSON for what the list is there to spare them.
  test('says each item’s linkId, type, whether it is required, and when it is shown, and nests what a group holds', async () => {
    render(<List />)
    expect(
      within(row('Themen'))
        .getAllByRole('cell')
        .map(({ textContent }) => textContent),
    ).toEqual(['Themen', 'topics', 'choice', en.readOut.yes, ''])
    // Two conditions say how they join: a comma alone would leave open whether one is enough.
    expect(within(row('Angaben zu den Kindern')).getAllByRole('cell').at(-1)?.textContent).toBe(
      `${en.readOut.joined.any} Anzahl Kinder (children) ${en.readOut.numbers['>']} 2, Anzahl Kinder (children) ${en.readOut.unanswered}`,
    )
    const depth = (name: string) => within(row(name)).getAllByRole('cell')[0]?.className
    expect([depth('Angaben'), depth('Adresse'), depth('Ort')]).toEqual(['depth-0', 'depth-1', 'depth-2'])
    expect([...(await violations()), ...unnamed()]).toEqual([])
  })

  // A text in another language than the page's, read as English by a screen
  // reader, is no word; and a field with no text is said to have none,
  // never named by a text it does not have.
  test('marks a text in another language with its own, and says of a field with no text that it has none', () => {
    render(<List />)
    expect(screen.getByRole('button', { name: 'Kanton' }).querySelector('[lang]')?.getAttribute('lang')).toBe('de-CH')
    expect(screen.getByRole('button', { name: en.readOut.noText })).toBeDefined()
  })

  // The keyboard goes through a long form row by row without a Tab for
  // each, and Tab leaves the list from any of them.
  test('is one stop for the keyboard, which goes from row to row by the arrows and stays within it', async () => {
    const user = userEvent.setup()
    render(<List />)
    const buttons = screen.getAllByRole('button')
    expect(buttons.filter(({ tabIndex }) => tabIndex === 0)).toEqual([buttons[0]])
    // Past the search, which a list this long has.
    await user.tab()
    await user.tab()
    await user.keyboard('{ArrowUp}')
    expect(document.activeElement).toBe(buttons[0])
    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(document.activeElement).toBe(buttons[2])
    expect(buttons.map((button) => button.getAttribute('aria-current')).indexOf('true')).toBe(2)
    expect(buttons.filter(({ tabIndex }) => tabIndex === 0)).toEqual([buttons[2]])
    // Gone to by the arrows, a row is chosen and not pressed: on a phone, pressing opens the result over the list.
    expect(pressed).toEqual([])
    await user.keyboard('{Enter}')
    expect(pressed).toEqual([{ kind: 'field', key: rows[2]?.key }])
  })
})

describe('the search', () => {
  // A form of a hundred fields is no list to scroll through for one: found by
  // its text or its linkId, whatever the case and the accents, and the arrows
  // go through what is found alone.
  test('finds a field by its text or its linkId, and says when there is none', async () => {
    const user = userEvent.setup()
    render(<List />)
    const find = screen.getByRole('searchbox', { name: en.list.find })
    const names = () =>
      within(screen.getByRole('table'))
        .queryAllByRole('button')
        .map(({ textContent }) => textContent)
    const all = names()
    await user.type(find, 'KANTON')
    expect(names()).toEqual(all.filter((name) => name?.toLowerCase().includes('kanton')))
    await user.clear(find)
    await user.type(find, 'consent_')
    expect(names()).toEqual(['Einzelheiten'])
    await user.type(find, 'xyz')
    expect(names()).toEqual([])
    expect(screen.getByText(en.list.none)).toBeDefined()
    await user.clear(find)
    expect(names()).toEqual(all)
    expect([...(await violations()), ...unnamed()]).toEqual([])
  })
})

describe('a refusal in the list', () => {
  // Two refusals of one field for one reason are one thing to read; another
  // reason is another. What no field is about stands above them all.
  test('stands under the row it is about, once for each reason, and above every row where it is about none', async () => {
    const at = form.model.fields.findIndex(({ key }) => key === rows.find(({ depth }) => depth === 0)?.key)
    const field = `form.model.fields[${String(at)}]`
    render(
      <List refused={[refusal('unmapped', `${field}.type`), refusal('unmapped', `${field}.label`), refusal('version', 'form.specVersion')]} made={false} />,
    )
    const texts = screen.getAllByRole('row').map(({ textContent }) => textContent)
    expect(texts[1]).toBe(en.places.form)
    expect(texts[2]).toBe(en.why.version)
    expect(texts.filter((text) => text === en.why.unmapped)).toHaveLength(1)
    expect(texts.indexOf(en.why.unmapped)).toBe(texts.findIndex((text) => text?.startsWith(rows[0]?.label?.text ?? '?')) + 1)
    expect([...(await violations()), ...unnamed()]).toEqual([])
  })

  // A rule the page has no words for is still a refusal: said as nothing,
  // or as another, it would mislead.
  test('says of a rule the page has no words of its own for that the package refuses', () => {
    render(<List refused={[refusal('cycle', 'form.model')]} made={false} />)
    expect(screen.getByText(en.why.other)).toBeDefined()
    // A name every object has is no rule's.
    cleanup()
    render(<List refused={[refusal('toString', 'form.model')]} made={false} />)
    expect(screen.getByText(en.why.other)).toBeDefined()
  })

  // Without a Questionnaire the types are formancy's, and the list says whose fields it shows.
  test('leaves the form’s own fields in the list, and says that they are', () => {
    render(<List refused={[refusal('version', 'form.specVersion')]} made={false} />)
    expect(screen.getByText(en.list.fromForm)).toBeDefined()
    expect(screen.getByRole('table', { name: form.title })).toBeDefined()
    // A condition is the Questionnaire's to say: an empty column of it would say that every field is always shown.
    expect(screen.queryByRole('columnheader', { name: en.readOut.shownWhen })).toBeNull()
    expect(within(row('Angaben zu den Kindern')).getAllByRole('cell')).toHaveLength(4)
  })
})
