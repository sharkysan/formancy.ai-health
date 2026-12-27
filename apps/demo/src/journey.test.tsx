import { FORM_WORDS } from '@formancy/core/words'
import { fromBase64Binary, readJson } from '@formancy/health-core'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import facts from 'virtual:formancy-health-demo/facts'
import letter from 'virtual:formancy-health-demo/letter'
import sample from 'virtual:formancy-health-demo/sample'
import { Demo } from './demo.js'
import { EXAMPLES, isOnPurpose, type ExampleId, type OnPurpose } from './examples.js'
import { byFile, FILES, firstOf, PDF_FILE } from './exports.js'
import { LINKS } from './links.js'
import { MAKERS, OF_REFERRAL, type ResultId } from './results.js'
import { unnamed, violations } from './test-accessible.js'
import { blobAt, scrolled } from './test-setup.js'
import { LANGUAGES, WORDS, type Language, type Words } from './words/index.js'

/**
 * A visitor's way through the page, by role and accessible name, in jsdom,
 * with the modules the build hands the page: the fields and what is made of
 * them, an answer changed, a required answer cleared and refused, the way to
 * the place, the example's answers back, a language switched, the form
 * submitted, each example broken on purpose, every download, and a window
 * too narrow for the list and the result at once. axe and every control's
 * name at each state.
 *
 * Where the accessibility tree cannot answer, it reads the DOM, and says
 * so: a JSON region's bytes are its `data-json`, what writeJson wrote,
 * since its text is laid out for reading; a link's bytes are the Blob its
 * address names (src/test-setup.ts), as a browser would save them; a
 * text in another language than the page's is known by its `lang`; and what
 * the result covers by its `inert`, which jsdom's tree does not read.
 */
const pdf = fromBase64Binary(letter.pdfa2b, 'letter')
const plain = fromBase64Binary(letter.plain, 'plain letter')
const first = byFile(firstOf(sample, pdf))
const en = WORDS.en
/** formancy's submit button, which the page words as plain text. */
const SUBMIT = en.formancy['form.submit']
if (typeof SUBMIT !== 'string') throw new Error('the page does not word the submit button as plain text')

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  document.documentElement.lang = ''
})

function open(language: Language = 'en', { of = sample, stating = facts } = {}) {
  return render(<Demo sample={of} pdf={pdf} plain={plain} facts={stating} language={language} />)
}

/** The demo form's label of `key` in `language`, as its catalogue gives it, which the Questionnaire translates. */
const label = (language: Language, key: string): string => String(sample.form.i18n?.messages?.[language]?.[`${key}.label`])
const keys = sample.form.model.fields.map(({ key }) => key)

/** To the form, which the page shows in place of the list. */
const fill = (user: UserEvent, language: Language = 'en') => user.click(screen.getByRole('button', { name: WORDS[language].views.fill }))

/** To one of the results: the control that shows it, within the group that offers them. */
const show = (user: UserEvent, result: ResultId, language: Language = 'en') =>
  user.click(within(screen.getByRole('group', { name: WORDS[language].results.label })).getByRole('button', { name: WORDS[language].results.tabs[result] }))

const choose = (user: UserEvent, id: ExampleId, language: Language = 'en') =>
  user.selectOptions(screen.getByRole('combobox', { name: WORDS[language].example.label }), id)

/** The bytes the result shown holds: what writeJson wrote; null where none is made. */
const bytesOf = (result: ResultId, language: Language = 'en'): string | null =>
  screen.queryByRole('region', { name: WORDS[language].resources.asJson(WORDS[language][result].heading) })?.getAttribute('data-json') ?? null

/** What the page says of everything made: its one status that speaks. */
const verdict = (): (string | null)[] =>
  screen
    .getAllByRole('status')
    .map(({ textContent }) => textContent)
    .filter((text) => text !== '')

/** The bytes a link downloads, by its name. */
async function downloaded(name: string): Promise<Uint8Array> {
  const link = await screen.findByRole('link', { name })
  const blob = blobAt(link.getAttribute('href') ?? '')
  return new Uint8Array((await blob?.arrayBuffer()) ?? new ArrayBuffer(0))
}

const json = (file: string): string | undefined => {
  const outcome = first.get(file)
  return outcome?.kind === 'made' ? outcome.json : undefined
}

/** The corpus file each result is as the page opens. */
const CORPUS: Readonly<Record<(typeof OF_REFERRAL)[number], string>> = {
  questionnaire: FILES.questionnaire,
  response: FILES.response,
  document: FILES.document,
  letter: FILES.letter.data,
}

const question = () => screen.getByRole('textbox', { name: label('en', 'question') })

/** axe, and every control named. */
async function audited(): Promise<string[]> {
  return [...(await violations()), ...unnamed()]
}

describe('the page, as it opens', () => {
  // What the page claims before anything is changed rests on the bytes it
  // shows being the corpus's: the sample's status, each resource said to
  // be its corpus entry, and the very bytes in each region.
  test('starts from the referral: everything made, and every result the corpus entry of its name', async () => {
    const user = userEvent.setup()
    open()
    expect(verdict()).toEqual([en.verdict.made])
    expect(screen.getByText(en.form.sample)).toBeDefined()
    expect(screen.queryByRole('button', { name: en.form.reset })).toBeNull()
    for (const result of OF_REFERRAL) {
      await show(user, result)
      expect(screen.getByRole('region', { name: en[result].heading })).toBeDefined()
      expect(bytesOf(result), result).toBe(json(CORPUS[result]))
      expect(screen.getByText(en.resources.corpus(CORPUS[result]), { exact: false })).toBeDefined()
      expect(await audited(), result).toEqual([])
    }
  })

  // HL7's and LOINC's notices are theirs, word for word, and the sentence
  // of what the product is not is CLAUDE.md's: each stands in English on
  // every page, and is marked English for a reader that speaks it.
  test("carries HL7's and LOINC's notices and the product's purpose, word for word and in English, in every language", () => {
    open('fr')
    for (const text of [facts.notices.hl7, facts.notices.loinc, facts.purpose])
      expect(screen.getByText(text).closest('[lang]')?.getAttribute('lang')).toBe('en')
    expect(document.documentElement.lang).toBe('fr')
    expect(document.title).toBe(WORDS.fr.title)
  })

  // The banner is the page's one statement of what its data is and what it
  // does with what is typed: synthetic, no place for a real patient's, sent
  // nowhere and kept nowhere. It stands under the list a visitor reads and
  // over the form they type into, once in each, in every language; dropped
  // from either, nothing else on the page says it.
  test.each(LANGUAGES)('says what its data is and what it does with what is typed, once, beside the list and before the form, in %s', async (language) => {
    const user = userEvent.setup()
    open(language)
    // As written: French sets a no-break space before its colon, which the
    // default normalizer would read as a space in the page and not in the words.
    const banners = () => screen.getAllByText(WORDS[language].banner, { normalizer: (text) => text })
    expect(banners()).toHaveLength(1)
    await fill(user, language)
    expect(banners()).toHaveLength(1)
    const typed = screen.getByRole('textbox', { name: label(language, 'question') })
    expect((banners()[0]?.compareDocumentPosition(typed) ?? 0) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  // The notices of what the page bundles travel with it as a file of its
  // build, linked from the foot of every page, in its language: the
  // licences of React, formancy and the faces ask for no less. So do
  // formancy.ai's legal notice and privacy notice, named by LINKS: they were
  // once two English literals outside it.
  test.each(LANGUAGES)("links the notices of what it bundles, and formancy.ai's legal and privacy notices, from its foot, in %s", (language) => {
    open(language)
    const foot = within(screen.getByRole('contentinfo'))
    for (const each of ['notices', 'legal', 'privacy'] as const)
      expect(foot.getByRole('link', { name: WORDS[language].footer[each] }).getAttribute('href')).toBe(LINKS[each])
    expect(screen.getByRole('link', { name: WORDS[language].home }).getAttribute('href')).toBe(LINKS.home)
  })
})

describe('the fields', () => {
  // "Questionnaire ist kein Formular?": a reader who sees the Questionnaire
  // as JSON alone cannot tell it is the form. The list names every item by
  // the text the form gives its field, in the page's language and the
  // form's order.
  test.each(LANGUAGES)('are every item of the Questionnaire shown, in the form’s order, in %s', async (language) => {
    open(language)
    const names = within(screen.getByRole('table'))
      .getAllByRole('button')
      .map(({ textContent }) => textContent)
    expect(names).toEqual(keys.map((key) => label(language, key)))
    expect(await audited()).toEqual([])
  })

  // The engine and the page change language together; a list that stayed in
  // the first would name the items in a language the page no longer reads in.
  test('follow a change of language', async () => {
    const user = userEvent.setup()
    open()
    await user.selectOptions(screen.getByRole('combobox', { name: en.language }), 'it')
    expect(
      within(screen.getByRole('table'))
        .getAllByRole('button')
        .map(({ textContent }) => textContent),
    ).toEqual(keys.map((key) => label('it', key)))
  })

  // What an item asks, beyond its row: its options by their displays, and
  // the condition that shows it, the question named by its text and linkId.
  test('each say, chosen, what the item asks, beside the list', async () => {
    const user = userEvent.setup()
    open()
    await user.click(screen.getByRole('button', { name: label('en', 'specialty') }))
    const result = within(screen.getByRole('region', { name: en.questionnaire.heading }))
    expect(result.getByRole('heading', { name: label('en', 'specialty') })).toBeDefined()
    expect(result.getByText(en.readOut.types.choice, { exact: false })).toBeDefined()
    const options = result.getByRole('list', { name: en.readOut.options })
    expect(
      within(options)
        .getAllByRole('listitem')
        .map(({ textContent }) => textContent),
    ).toEqual(['Dermatology', 'Cardiology', 'Orthopaedics', 'Ophthalmology'])
    await user.click(screen.getByRole('button', { name: label('en', 'interpreter_language') }))
    const conditions = within(result.getByRole('list', { name: en.readOut.shownWhen })).getAllByRole('listitem')
    expect(conditions.map(({ textContent }) => textContent)).toEqual([`${label('en', 'interpreter')} (interpreter) ${en.readOut.is} ${en.readOut.yes}`])
  })

  // The form's title is written untranslated (0006): on a French page it
  // is the resource's own German, marked so for a screen reader to read
  // it in German, and said to be.
  test("stand under the Questionnaire's own title, which says it is untranslated and in which language", () => {
    open('fr')
    const caption = screen.getByRole('table').querySelector('caption') as HTMLElement
    expect(within(caption).getByText('Zuweisung').getAttribute('lang')).toBe('de-CH')
    // As written: the default normalizer would read French's no-break space as a space.
    expect(within(caption).getByText(`(${WORDS.fr.readOut.untranslated('de-CH')})`, { normalizer: (text) => text })).toBeDefined()
  })

  // Each item leads back to the field it came from, by the keyboard: a
  // way that left the keyboard elsewhere would tie the item to the wrong
  // field. The radio group has none, since formancy's renderer draws no
  // element of the id its engine mints for it (engine.test.ts). The field
  // is scrolled to the middle of the window first and then focused
  // without a scroll of the browser's own, which left the field's label
  // above the window, in WebKit at every width (0013); where it then
  // stands, jsdom, which lays nothing out, cannot say, and the browser
  // gate measures.
  test('each lead to the field the form drew for it, by the keyboard, scrolled to the middle of the window', async () => {
    const user = userEvent.setup()
    const focus = vi.spyOn(HTMLElement.prototype, 'focus')
    open()
    for (const key of keys.filter((each) => each !== 'language')) {
      await user.click(screen.getByRole('button', { name: en.views.fields }))
      await user.click(screen.getByRole('button', { name: label('en', key) }))
      screen.getByRole('button', { name: en.readOut.toFieldOf(label('en', key)) }).focus()
      focus.mockClear()
      await user.keyboard('{Enter}')
      const control = screen.getByLabelText(label('en', key), { selector: 'input, select, textarea' })
      expect(document.activeElement, key).toBe(control)
      expect(scrolled().at(-1), key).toEqual({ element: control, options: { block: 'center' } })
      expect(focus.mock.calls, key).toEqual([[{ preventScroll: true }]])
    }
    await user.click(screen.getByRole('button', { name: en.views.fields }))
    await user.click(screen.getByRole('button', { name: label('en', 'language') }))
    expect(screen.queryByRole('button', { name: en.readOut.toFieldOf(label('en', 'language')) })).toBeNull()
    focus.mockRestore()
  })

  // A field a rule hides is not drawn, and a way to it would lead nowhere:
  // the page says the form does not show it, and leads to it again once
  // the form does.
  test('say when the form does not show one, and lead to it once it does', async () => {
    const user = userEvent.setup()
    open()
    const toIt = () => screen.queryByRole('button', { name: en.readOut.toFieldOf(label('en', 'interpreter_language')) })
    const chosen = async () => {
      await user.click(screen.getByRole('button', { name: en.views.fields }))
      await user.click(screen.getByRole('button', { name: label('en', 'interpreter_language') }))
    }
    await fill(user)
    await user.click(screen.getByRole('checkbox', { name: label('en', 'interpreter') }))
    await chosen()
    expect(toIt()).toBeNull()
    expect(screen.getByText(en.readOut.notShown)).toBeDefined()
    expect(await audited()).toEqual([])
    await fill(user)
    await user.click(screen.getByRole('checkbox', { name: label('en', 'interpreter') }))
    await chosen()
    expect(toIt()).not.toBeNull()
  })
})

describe('a visitor changing the answers', () => {
  // A change must reach the result beside the form, mark what it brought,
  // say the answers are no longer the sample's, and offer the way back;
  // going back must give the sample's bytes again, and leave the keyboard on
  // the line that says so.
  test('remakes the response beside the form, marks what is new in it, and goes back to the sample byte for byte', async () => {
    const user = userEvent.setup()
    open()
    await fill(user)
    // The form in, the response is what is shown: no answer changes the Questionnaire.
    expect(bytesOf('response')).toBe(json(FILES.response))
    await user.selectOptions(screen.getByRole('combobox', { name: label('en', 'specialty') }), 'Cardiology')
    expect(screen.getByText(en.form.changed)).toBeDefined()
    expect(bytesOf('response')).not.toBe(json(FILES.response))
    expect(screen.getByText(en.results.fresh(2))).toBeDefined()
    expect([...document.querySelectorAll('.fresh')].map(({ textContent }) => textContent.trim())).toEqual(['"code": "cardiology",', '"display": "Kardiologie"'])
    expect(screen.queryByText(en.resources.corpus(FILES.response), { exact: false })).toBeNull()
    expect(await audited()).toEqual([])
    // The Questionnaire and the letter's Bundle do not depend on the
    // answers, and still say they are the corpus's: the line at the head
    // names the response and the document, not every result.
    for (const result of ['questionnaire', 'letter'] as const) {
      await show(user, result)
      expect(screen.getByText(en.resources.corpus(CORPUS[result]), { exact: false })).toBeDefined()
      expect(screen.queryByText(en.results.fresh(2))).toBeNull()
    }
    await show(user, 'response')
    await user.click(screen.getByRole('button', { name: en.form.reset }))
    expect(bytesOf('response')).toBe(json(FILES.response))
    expect(screen.queryByRole('button', { name: en.form.reset })).toBeNull()
    await waitFor(() => expect(document.activeElement?.textContent).toBe(en.form.sample))
  })

  // What a visitor changes shows beside where they change it (0032), at the
  // lines of the field they are in: further off, the form looked as if it
  // did nothing.
  test('has the result beside the form, at the field the keyboard is in', async () => {
    const user = userEvent.setup()
    open()
    await fill(user)
    const form = screen.getByRole('region', { name: en.form.heading })
    const result = screen.getByRole('region', { name: en.response.heading })
    expect(form.parentElement).toBe(result.parentElement)
    expect(form.compareDocumentPosition(result)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    await user.click(screen.getByRole('radio', { name: 'Italiano' }))
    expect(within(result).getByRole('heading', { name: label('en', 'language') })).toBeDefined()
    expect([...result.querySelectorAll('.chosen')].map(({ textContent }) => textContent.trim())).toContain('"linkId": "language",')
  })

  // The refusal a visitor can make by hand, said once, politely, to a
  // screen reader; where the response stands; and the document that would
  // carry the refused answers is not made.
  test('clearing a required answer is refused in the page’s words, with what to do and the package’s own folded under them, and the document is not made', async () => {
    const user = userEvent.setup()
    open()
    await fill(user)
    await user.clear(question())
    // formancy 0.15.0's renderer keeps status regions of its own in the
    // form, silent here; the page's says the refusal, and is the only one
    // that speaks.
    expect(verdict()).toEqual([en.verdict.refused.response.one(en.why.required)])
    const response = within(screen.getByRole('region', { name: en.response.heading }))
    expect(response.getByText(en.why.required)).toBeDefined()
    expect(response.getByText(en.todo.required)).toBeDefined()
    expect(response.getByText('required').tagName).toBe('CODE')
    expect(
      response
        .getByText(/answers\.question/)
        .closest('[lang]')
        ?.getAttribute('lang'),
    ).toBe('en')
    expect(await audited()).toEqual([])
    await show(user, 'document')
    expect(screen.getByText(en.document.notMade)).toBeDefined()
    expect(bytesOf('document')).toBeNull()
  })

  // The verdict leads to what it is about: in the form, to the field; in
  // the list, to its row, where the reason stands.
  test('leads from the verdict to the field that is refused, in the form and in the list', async () => {
    const user = userEvent.setup()
    open()
    await fill(user)
    await user.clear(question())
    await user.click(screen.getByRole('button', { name: en.verdict.toPlace }))
    expect(document.activeElement).toBe(question())
    await user.click(screen.getByRole('button', { name: en.views.fields }))
    await user.click(screen.getByRole('button', { name: en.verdict.toPlace }))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: label('en', 'question') }))
    expect(within(screen.getByRole('table')).getByText(en.why.required)).toBeDefined()
    // The result went with it: the response, which says what the package said.
    expect(screen.getByText(/answers\.question/)).toBeDefined()
  })

  // A date input takes a year of five digits, and R4 has none: a refusal a
  // visitor can type has words of the page's, as every one they can has.
  test('says in its own words why a date that is none of the standard’s is refused', async () => {
    const user = userEvent.setup()
    open()
    await fill(user)
    fireEvent.change(screen.getByLabelText(label('en', 'available_from')), { target: { value: '12026-01-01' } })
    expect(verdict()).toEqual([en.verdict.refused.response.one(en.why.grammar)])
    const response = within(screen.getByRole('region', { name: en.response.heading }))
    expect(response.getByText('grammar').tagName).toBe('CODE')
    expect(response.queryByText(en.why.other)).toBeNull()
  })

  // A refusal between two responses is no text to compare with: the change
  // that mends it is marked against the one before it.
  test('marks a mended answer against the last response made', async () => {
    const user = userEvent.setup()
    open()
    await fill(user)
    await user.clear(question())
    await user.type(question(), 'x')
    expect([...document.querySelectorAll('.fresh')].map(({ textContent }) => textContent.trim())).toEqual(['"valueString": "x"'])
  })

  // The engine's language is fixed for its life, so a switch is a new
  // engine: started from anything but the answers held, it would lose
  // what the visitor typed.
  test('keeps the answers across a change of language', async () => {
    const user = userEvent.setup()
    open()
    await fill(user)
    await user.type(question(), ' Geändert.')
    const changed = bytesOf('response')
    await user.selectOptions(screen.getByRole('combobox', { name: en.language }), 'fr')
    expect(screen.getByRole('textbox', { name: label('fr', 'question') })).toBeDefined()
    expect(bytesOf('response', 'fr')).toBe(changed)
    expect(document.documentElement.lang).toBe('fr')
  })

  // The submit control moves the keyboard to the result it made, so a
  // keyboard user is not left at the foot of the form.
  test('submitting complete answers takes the keyboard to the response', async () => {
    const user = userEvent.setup()
    open()
    await fill(user)
    await show(user, 'letter')
    await user.click(screen.getByRole('button', { name: SUBMIT }))
    expect(screen.getByRole('region', { name: en.response.heading }).contains(document.activeElement)).toBe(true)
    // Beside the form, the result covers nothing.
    expect(document.querySelectorAll('[inert]')).toHaveLength(0)
  })

  // An incomplete form keeps the keyboard where formancy puts it, on the
  // first answer missing: taken to the response, it would leave a
  // keyboard user far from what is to be fixed.
  test('submitting with a required answer missing leaves the keyboard on it', async () => {
    const user = userEvent.setup()
    open()
    await fill(user)
    await user.clear(question())
    await user.click(screen.getByRole('button', { name: SUBMIT }))
    expect(document.activeElement).toBe(question())
  })
})

describe('an example', () => {
  // Seven names in one list say nothing of which of them are meant to fail:
  // a visitor who opens one that is wrong on purpose takes the page for
  // broken, or the product.
  test.each(LANGUAGES)('is chosen among those that work, or among those wrong on purpose, in %s', (language) => {
    open(language)
    const { example } = WORDS[language]
    const chooser = screen.getByRole('combobox', { name: example.label })
    const offered = within(chooser)
      .getAllByRole('group')
      .map((group) => [
        group.getAttribute('label'),
        within(group)
          .getAllByRole('option')
          .map(({ textContent }) => textContent),
      ])
    expect(offered).toEqual([
      [example.works, EXAMPLES.filter((id) => !isOnPurpose(id)).map((id) => example.each[id].name)],
      [example.onPurpose, EXAMPLES.filter(isOnPurpose).map((id) => example.each[id].name)],
    ])
  })

  // What is open says nothing by its fields: over the list and over the
  // form stands what it shows, and nothing of the one before it. What is made
  // of it and what to look at stand over the fields alone: over the form they
  // would push it out of a phone's window.
  test.each([
    ['fields', EXAMPLES],
    ['fill', ['sample', 'vitals', 'version'] as const],
  ] as const)('says what it shows, in the view %s', async (view, examples) => {
    const user = userEvent.setup()
    open()
    for (const id of examples) {
      await choose(user, id)
      // One opened starts at its fields, wherever the one before was left.
      await user.click(screen.getByRole('button', { name: en.views[view] }))
      const notes = [...document.querySelectorAll('.note:not(.undrawn)')]
      const { shows, makes, look }: Words['example']['each'][ExampleId] = en.example.each[id]
      const said = [shows, ...(view === 'fields' ? [makes, look].filter((text) => text !== undefined) : [])]
      // What the list says of itself comes after it.
      expect(
        notes.slice(0, said.length).map(({ textContent }) => textContent),
        id,
      ).toEqual(said)
      expect(
        notes.slice(said.length).map(({ textContent }) => textContent),
        id,
      ).toEqual(view === 'fields' && (id === 'version' || id === 'unmapped') ? [en.list.fromForm] : [])
      const under = screen.queryByRole('table') ?? document.querySelector('.paper') ?? screen.getByText(en.form.undrawn)
      expect((notes[0]?.compareDocumentPosition(under) ?? 0) & Node.DOCUMENT_POSITION_FOLLOWING, id).not.toBe(0)
    }
  })
})

describe('an example broken on purpose', () => {
  /** Where each is refused: its result, its rule, the row its reason stands at, the reason, and what to do. */
  const REFUSED: Readonly<
    Record<OnPurpose, { readonly result: ResultId; readonly rule: string; readonly at: string; readonly why: string; readonly todo: string }>
  > = {
    version: { result: 'questionnaire', rule: 'version', at: en.places.form, why: en.why.version, todo: en.todo.version('1', '7') },
    // Of the rule, and not of the field it shows, which has nothing wrong with it.
    unmapped: { result: 'questionnaire', rule: 'unmapped', at: label('en', 'interpreter_language'), why: en.formRule.why, todo: en.formRule.todo },
    // Two numbers go wrong by one rule: said alike, neither says which.
    ahv: { result: 'document', rule: 'check-digit', at: en.places.context, why: en.wrongDigit.ahvn13, todo: en.todo['check-digit'] },
    gln: { result: 'document', rule: 'check-digit', at: en.places.context, why: en.wrongDigit.gln, todo: en.todo['check-digit'] },
    'not-pdfa': { result: 'letter', rule: 'mismatch', at: en.places.letter, why: en.why.mismatch, todo: en.todo.mismatch },
  }

  // A visitor sees a refusal without breaking anything of their own: what
  // is wrong, what to do, that nothing is made of it, the package's own
  // words for who asks for them, and the row it stands at, chosen.
  test.each(Object.entries(REFUSED))('%s: opens at its refusal, says what is wrong, and stands at its row', async (id, { result, rule, at, why, todo }) => {
    const user = userEvent.setup()
    open()
    await choose(user, id as OnPurpose)
    expect(verdict()).toEqual([en.verdict.refused[result].one(why)])
    expect(screen.getByText(en.form.broken)).toBeDefined()
    const shown = within(screen.getByRole('region', { name: en[result].heading }))
    expect(shown.getByRole('heading', { name: at })).toBeDefined()
    // What is wrong, and what to do about it, and nothing else in sight: the package's own words are there for who opens them.
    expect(shown.getByText(why, { selector: 'strong' })).toBeDefined()
    expect(shown.getByText(todo)).toBeDefined()
    const technical = shown.getByText(en.resources.technical(1))
    const its = shown.getByText(rule, { selector: 'code' })
    expect(its.closest('details')?.open).toBe(false)
    await user.click(technical)
    expect(its.closest('details')?.open).toBe(true)
    expect(its.closest('details')?.textContent).toContain(en.resources.refusedBy(MAKERS[result]))
    // Whole: the place, which the page's words do not name, and what is wrong with it.
    expect(its.closest('li')?.textContent).toMatch(new RegExp(`^${rule} (?:form|context|pdf)\\.\\S+: .{20}`))
    const row = within(screen.getByRole('table')).getByRole('button', { name: at })
    expect(row.getAttribute('aria-current')).toBe('true')
    // The reason stands in the row under it: a screen reader the verdict led here hears it with the field's name.
    expect(screen.getByRole('button', { name: at, description: why })).toBe(row)
    expect(row.closest('tr')?.nextElementSibling?.textContent).toBe(why)
    expect(await audited()).toEqual([])
  })

  // A rule refused stands in the form's own text, at its line, and nowhere
  // in what the packages made, of which there is nothing.
  test('shows the place in the form a refusal of the form is about', async () => {
    const user = userEvent.setup()
    open()
    await choose(user, 'unmapped')
    const form = screen.getByRole('region', { name: en.results.placeInForm })
    expect([...form.querySelectorAll('.chosen')].map(({ textContent }) => textContent.trim())).toEqual([`"cel": "interpreter == true && language != 'de'"`])
    // Under a control that says Questionnaire, the form's own text would pass for one: it is said to be the form's, and its fields are known by their key.
    expect(screen.getByText(en.results.placeInForm)).toBeDefined()
    expect(screen.getByRole('columnheader', { name: 'key' })).toBeDefined()
    expect(screen.queryByRole('columnheader', { name: 'linkId' })).toBeNull()
    await show(user, 'response')
    expect(screen.getByText(en.response.notMade)).toBeDefined()
  })

  // Two refusals of one field are one place to go to: gone through one by
  // one, the way to the next would never leave it.
  test('is led through place by place, a place with two refusals once', async () => {
    const user = userEvent.setup()
    const cel = "interpreter == true && language != 'de'"
    const rules = [
      { target: 'interpreter_language', kind: 'visible' as const, cel },
      { target: 'interpreter_language', kind: 'required' as const, cel },
      { target: 'contact_phone', kind: 'visible' as const, cel },
    ]
    open('en', { of: { ...sample, form: { ...sample.form, logic: { rules } } } })
    expect(verdict()).toEqual([en.verdict.refused.questionnaire.several(3)])
    // What to do is said once of what is refused for one reason, and the package's words in one fold, which stays as a person left it.
    expect(screen.getAllByText(en.formRule.todo)).toHaveLength(1)
    await user.click(screen.getByText(en.resources.technical(3)))
    const visited: (string | null | undefined)[] = []
    for (let press = 0; press < 3; press += 1) {
      await user.click(screen.getByRole('button', { name: en.verdict.toNextPlace }))
      visited.push(document.activeElement?.textContent)
    }
    expect(visited).toEqual(['interpreter_language', 'contact_phone', 'interpreter_language'].map((key) => label('en', key)))
    expect(screen.getByText(en.resources.technical(3)).closest('details')?.open).toBe(true)
  })

  // Every package's own words stand in English on a page in another
  // language, and are marked so.
  test('says the package’s own words in English, marked so, on a German page', async () => {
    const user = userEvent.setup()
    open('de-CH')
    for (const id of EXAMPLES.filter(isOnPurpose)) {
      await choose(user, id, 'de-CH')
      const rule = REFUSED[id].rule
      expect(screen.getByText(rule, { selector: 'code' }).closest('[lang]')?.getAttribute('lang'), id).toBe('en')
    }
  })

  // The plain letter was said to be drawn as PDF/A-2b, right over the refusal
  // that it is not: whoever read both understood neither.
  test('says of the letter what the PDF is that goes with it', async () => {
    const user = userEvent.setup()
    open()
    await show(user, 'letter')
    expect(screen.getByText(en.letter.is.pdf(facts.report))).toBeDefined()
    expect(await downloaded(en.resources.download(PDF_FILE))).toEqual(new Uint8Array(pdf))
    await choose(user, 'not-pdfa')
    expect(screen.queryByText(en.letter.is.pdf(facts.report))).toBeNull()
    expect(screen.getByText(en.letter.is.plain(facts.report))).toBeDefined()
    // Where no document is made, where its bytes would go is nothing to choose, and looks like what is wrong.
    expect(screen.queryByRole('group', { name: en.letter.placement })).toBeNull()
    expect(await downloaded(en.resources.download(PDF_FILE))).toEqual(new Uint8Array(plain))
  })

  // What was typed into one example is not another's, and the referral
  // comes back as the corpus holds it.
  test('leaves nothing behind when the referral is chosen again', async () => {
    const user = userEvent.setup()
    open()
    await fill(user)
    await user.clear(question())
    await choose(user, 'gln')
    await choose(user, 'sample')
    expect(verdict()).toEqual([en.verdict.made])
    expect(screen.getByText(en.form.sample)).toBeDefined()
    expect(bytesOf('questionnaire')).toBe(json(FILES.questionnaire))
  })
})

describe('the page in Italian', () => {
  /** A placeholder in one of formancy's words, which its renderer fills: `{count}`, `{label}`. */
  const PLACEHOLDER = /\{[^}]*\}/g

  /**
   * formancy's English words, each plural form of one on its own, but
   * those with no letter outside their placeholders -- an error's
   * "{label}: {problems}" -- which say nothing English of their own.
   */
  const english = [...Object.values(FORM_WORDS), ...Object.values(en.formancy)]
    .flatMap((word): string[] => (typeof word === 'string' ? [word] : Object.values(word as Readonly<Record<string, string>>)))
    .filter((word) => /\p{L}/u.test(word.replace(PLACEHOLDER, '')))

  /**
   * Whether a text the form draws in `language` says a word, its
   * placeholders filled by anything, in any state in which a visitor's
   * own typing reaches formancy's words: as it opens; with the question
   * cleared and the form submitted, which says an answer is needed; and
   * with the interpreter's language too long and a day before the
   * earliest, submitted again, which say each is wrong.
   */
  async function drawsIn(language: Language): Promise<(word: string) => boolean> {
    const user = userEvent.setup()
    open(language)
    await fill(user, language)
    const form = screen.getByRole('region', { name: WORDS[language].form.heading })
    // Each text the form draws, on its own: the form's whole textContent
    // runs a label into the next, and a word at the seam has no boundary.
    const drawn: string[] = []
    const read = () => {
      const walker = document.createTreeWalker(form, NodeFilter.SHOW_TEXT)
      while (walker.nextNode()) drawn.push(walker.currentNode.textContent ?? '')
    }
    const word = WORDS[language].formancy['form.submit']
    if (typeof word !== 'string') throw new Error(`the page does not word the submit button as plain text in ${language}`)
    const submit = () => user.click(within(form).getByRole('button', { name: word }))
    read()
    await user.clear(within(form).getByRole('textbox', { name: label(language, 'question') }))
    await submit()
    read()
    await user.click(within(form).getByRole('textbox', { name: label(language, 'interpreter_language') }))
    await user.paste('x'.repeat(81))
    const day = within(form).getByLabelText(label(language, 'available_from'))
    await user.clear(day)
    await user.type(day, '2025-12-31')
    await submit()
    read()
    cleanup()
    // The measurements reach what a number is told: past its bound, and between its steps.
    open(language)
    await choose(user, 'vitals', language)
    await fill(user, language)
    const measured = screen.getByRole('region', { name: WORDS[language].form.heading })
    const labelled = (key: string) => String(sample.vitals.form.i18n?.messages?.[language]?.[`${key}.label`])
    for (const [key, value] of [
      ['weight', '401'],
      ['height', '178.5'],
      ['systolic', '-1'],
    ] as const)
      fireEvent.change(
        within(measured).getByLabelText((name) => name.startsWith(labelled(key)), { selector: 'input' }),
        { target: { value } },
      )
    await user.click(within(measured).getByRole('button', { name: word }))
    const walker = document.createTreeWalker(measured, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) drawn.push(walker.currentNode.textContent ?? '')
    cleanup()
    return (word) => {
      const pattern = word
        .split(PLACEHOLDER)
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('.+?')
      return drawn.some((text) => new RegExp(`(^|\\W)${pattern}(\\W|$)`).test(text))
    }
  }

  // formancy 0.15.0 ships no Italian: what its renderer draws would fall
  // back to English under an Italian page -- its own English, or the
  // English the page gives it -- unless the page gives it Italian. Its
  // words with a number in them are read too, and in the states a
  // visitor's typing reaches: 0.15.0 counts the characters left under a
  // field with a maximum length, three of the demo's form's, and words
  // each error in a sentence of its own, and a reading of the plain words
  // of the form as it opens passed an Italian page that said both in
  // English.
  test("draws none of formancy's words in English", async () => {
    expect(english).toContain(SUBMIT)
    // A guard on the guard: in English, the reading finds each word it
    // must, the numbers in them filled in, so each state was reached.
    const inEnglish = await drawsIn('en')
    const reached = [
      SUBMIT,
      'You have {count} characters remaining.',
      'You can enter up to {count} characters.',
      'You have {count} characters too many.',
      'This question needs an answer.',
      'Enter at most {count} characters.',
      'Enter {earliest} or later.',
      'Enter {min} or more.',
      'Enter {max} or less.',
      'Enter a value in steps of {step}.',
    ]
    expect(reached.filter(inEnglish)).toEqual(reached)
    const inItalian = await drawsIn('it')
    expect(inItalian(label('it', 'question'))).toBe(true)
    expect(english.filter(inItalian)).toEqual([])
  })
})

describe('the downloads', () => {
  // A download is the bytes shown, not a copy laid out for reading or one
  // made again; and the letter's PDF is the bytes its Bundles carry, in the
  // attachment and in the Binary.
  test('are the bytes each result holds, and the PDF the bytes its Bundles carry', async () => {
    const user = userEvent.setup()
    open()
    for (const result of OF_REFERRAL) {
      await show(user, result)
      expect(new TextDecoder().decode(await downloaded(en.resources.download(CORPUS[result]))), result).toBe(json(CORPUS[result]))
    }
    const letterPdf = await downloaded(en.resources.download(PDF_FILE))
    expect(letterPdf).toEqual(new Uint8Array(pdf))
    expect(new TextDecoder().decode(letterPdf.subarray(0, 5))).toBe('%PDF-')
    const attached = readJson(bytesOf('letter') ?? '') as {
      entry: { resource: { resourceType: string; content?: { attachment: { data?: string } }[]; data?: string } }[]
    }
    const data = attached.entry.find(({ resource }) => resource.resourceType === 'DocumentReference')?.resource.content?.[0]?.attachment.data ?? ''
    expect(fromBase64Binary(data, 'data')).toEqual(letterPdf)
    await user.click(screen.getByRole('radio', { name: en.letter.binary }))
    expect(bytesOf('letter')).toBe(json(FILES.letter.binary))
    const inBinary = readJson(bytesOf('letter') ?? '') as typeof attached
    expect(fromBase64Binary(inBinary.entry.find(({ resource }) => resource.resourceType === 'Binary')?.resource.data ?? '', 'data')).toEqual(letterPdf)
    expect(new TextDecoder().decode(await downloaded(en.resources.download(FILES.letter.binary)))).toBe(json(FILES.letter.binary))
  })
})

describe('in a window too narrow for the list and the result at once', () => {
  /** What the browser says of the window's width, which jsdom does not lay out. */
  const narrow = () => vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }))

  /** The page's parts that take no keyboard, by their class: jsdom's accessibility tree does not read `inert`. */
  const covered = () => [...document.querySelectorAll('[inert]')].map(({ className }) => className)

  // The result comes up over the list: a keyboard left under it, or a page
  // under it that still took one, would put a person where they cannot see.
  test('a row pressed brings the result up over the page, which takes no keyboard, and Escape goes back to the row', async () => {
    narrow()
    const user = userEvent.setup()
    open()
    expect(covered()).toEqual([])
    const row = screen.getByRole('button', { name: label('en', 'specialty') })
    await user.click(row)
    const result = screen.getByRole('region', { name: en.questionnaire.heading })
    expect(covered().sort()).toEqual(['about', 'bar', 'foot', 'head', 'pane', 'skip'])
    expect(result.closest('[inert]')).toBeNull()
    expect(document.activeElement).toBe(within(result).getByRole('heading', { name: label('en', 'specialty') }))
    await user.keyboard('{Escape}')
    expect(covered()).toEqual([])
    expect(document.activeElement).toBe(row)
    // Gone on to the next field over the list, back is to that field's row.
    await user.click(row)
    await user.click(screen.getByRole('button', { name: en.results.next }))
    // The keyboard stays on the control, and what it brought is said.
    expect(verdict()).toContain(label('en', 'language'))
    await user.click(screen.getByRole('button', { name: en.results.close }))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: label('en', 'language') }))
    expect(verdict()).toEqual([en.verdict.made])
  })

  // A press on plain text puts the keyboard on what holds it, and a control
  // that goes takes the keyboard with it: Escape is the way back from
  // anywhere, and not only from where the result put the keyboard.
  test('Escape goes back wherever the keyboard is', async () => {
    narrow()
    const user = userEvent.setup()
    open()
    const row = screen.getByRole('button', { name: label('en', 'specialty') })
    await user.click(row)
    ;(document.activeElement as HTMLElement).blur()
    await user.keyboard('{Escape}')
    expect(covered()).toEqual([])
    expect(document.activeElement).toBe(row)
    // Beside the list there is nothing to go back from.
    await user.keyboard('{Escape}')
    expect(document.activeElement).toBe(row)
  })

  // Safari gives a pressed control no focus, so the keyboard was on what
  // holds it: closed, the result must leave it on a control all the same.
  test('closed over the form, the result leaves the keyboard on the way to it where the press gave that no focus', async () => {
    narrow()
    const user = userEvent.setup()
    open()
    await fill(user)
    for (const holder of [screen.getByRole('main'), document.body]) {
      if (holder === document.body) (document.activeElement as HTMLElement).blur()
      else holder.focus()
      fireEvent.click(screen.getByRole('button', { name: en.results.show }))
      await user.keyboard('{Escape}')
      expect(document.activeElement).toBe(screen.getByRole('button', { name: en.results.show }))
    }
  })

  // A page that stopped while the result covered it would leave its notices
  // and links under a result that is no longer there.
  test('stopped by an error, the page takes the keyboard again', async () => {
    narrow()
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const user = userEvent.setup()
    let broken = false
    const corpus = {
      includes: (file: string) => {
        if (broken) throw new Error('a bug')
        return facts.corpus.includes(file)
      },
    } as unknown as typeof facts.corpus
    open('en', { stating: { ...facts, corpus } })
    await user.click(screen.getByRole('button', { name: label('en', 'specialty') }))
    expect(covered()).not.toEqual([])
    broken = true
    await user.click(screen.getByRole('button', { name: en.results.next }))
    expect(screen.getByRole('alert').textContent).toBe(en.broken)
    expect(covered()).toEqual([])
    vi.restoreAllMocks()
  })

  // The form has no rows to press: the page offers the result over it, and
  // the way to a field goes back under it.
  test('the form offers the result, and the way to its field goes back to the form', async () => {
    narrow()
    const user = userEvent.setup()
    open()
    await fill(user)
    await user.click(question())
    await user.click(screen.getByRole('button', { name: en.results.show }))
    expect(covered()).toContain('pane')
    await user.click(screen.getByRole('button', { name: en.readOut.toFieldOf(label('en', 'question')) }))
    expect(covered()).toEqual([])
    expect(document.activeElement).toBe(question())
    expect(await audited()).toEqual([])
  })
})
