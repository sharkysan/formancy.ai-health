import { fromBase64Binary } from '@formancy/health-core'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { afterEach, describe, expect, test } from 'vitest'
import facts from 'virtual:formancy-health-demo/facts'
import letter from 'virtual:formancy-health-demo/letter'
import sample from 'virtual:formancy-health-demo/sample'
import { Demo } from './demo.js'
import { formText, programFiles, programOf } from './program.js'
import { unnamed, violations } from './test-accessible.js'
import { blobAt } from './test-setup.js'
import { LANGUAGES, WORDS, type Language } from './words/index.js'

/**
 * The program that makes the Questionnaire, as a visitor finds it, reads it
 * and takes it along (0041), by role and accessible name, in jsdom. That it
 * makes what the page shows is program.test.ts's, which runs it.
 */
const en = WORDS.en
const pdf = fromBase64Binary(letter.pdfa2b, 'letter')
const plain = fromBase64Binary(letter.plain, 'plain letter')

afterEach(cleanup)

const open = (language: Language = 'en') => render(<Demo sample={sample} pdf={pdf} plain={plain} facts={facts} language={language} />)
const button = (name: string) => screen.getByRole('button', { name })
const program = (language: Language = 'en') => screen.getByRole('region', { name: WORDS[language].program.code }).textContent
const toProgram = (user: UserEvent, language: Language = 'en') =>
  user.click(within(screen.getByRole('group', { name: WORDS[language].results.label })).getByRole('button', { name: WORDS[language].program.tab }))

async function downloaded(file: string): Promise<string> {
  const link = await screen.findByRole('link', { name: en.resources.download(file) })
  expect(link.getAttribute('download')).toBe(file)
  return (await blobAt(link.getAttribute('href') ?? '')?.text()) ?? ''
}

describe('the program beside the results', () => {
  // The program and the form it reads leave together: without the form, which
  // the page made up, a visitor could run nothing.
  test('is taken along with the form it reads, by copy and by download', async () => {
    const user = userEvent.setup()
    open()
    await toProgram(user)
    const text = programOf(sample.form, sample.questionnaireContext)
    expect(program()).toBe(text)
    expect(await downloaded('questionnaire-demo-referral.mjs')).toBe(text)
    expect(await downloaded(programFiles(sample.form).form)).toBe(formText(sample.form))
    await user.click(button(en.program.copy))
    await waitFor(() => expect(screen.getByText(en.results.copied)).toBeDefined())
    expect(await navigator.clipboard.readText()).toBe(text)
    expect([...(await violations()), ...unnamed()]).toEqual([])
  })

  // What is said beside a form changes its Questionnaire, and a program that
  // went on saying what was said before would make another.
  test('says what the visitor says beside a form of their own', async () => {
    const user = userEvent.setup()
    open()
    const mine = { ...sample.form, id: 'my-form' }
    await user.click(button(en.open.button))
    fireEvent.change(screen.getByRole('textbox', { name: en.open.paste }), { target: { value: JSON.stringify(mine) } })
    await user.click(button(en.open.go))
    await toProgram(user)
    await user.click(button(en.details.change))
    fireEvent.change(screen.getByRole('textbox', { name: en.details.base }), { target: { value: 'https://praxis.example/fhir' } })
    await user.click(button(en.details.apply))
    expect(program()).toContain("base: 'https://praxis.example/fhir',")
    expect(program()).toContain(`import form from './${programFiles(mine).form}'`)
    expect(await downloaded(programFiles(mine).form)).toBe(formText(mine))
  })

  // It is the whole form's, so going from field to field leaves it there.
  // The form is filled in to see what an answer makes, which is not the
  // program; asked for beside the form, it stays whatever is answered.
  test('stays while the fields are gone through, and gives way on the way to the form', async () => {
    const user = userEvent.setup()
    open()
    await toProgram(user)
    await user.click(button(en.results.next))
    const text = program()
    expect(text).toContain('toQuestionnaire(form')
    await user.click(screen.getByRole('button', { name: en.readOut.toFieldOf('Specialty') }))
    expect(document.activeElement).toBe(screen.getByRole('combobox', { name: 'Specialty' }))
    expect(screen.queryByRole('region', { name: en.program.code })).toBeNull()
    expect(screen.getByRole('region', { name: en.resources.asJson(en.response.heading) })).toBeDefined()
    await toProgram(user)
    fireEvent.change(screen.getByRole('textbox', { name: 'Question for the specialist' }), { target: { value: 'x' } })
    expect(program()).toBe(text)
  })

  // The program is the same in every language, and is English to a reader
  // that speaks the page's.
  test('is the same program in each language of the page', async () => {
    const user = userEvent.setup()
    for (const language of LANGUAGES) {
      open(language)
      await toProgram(user, language)
      const region = screen.getByRole('region', { name: WORDS[language].program.code })
      expect(region.textContent, language).toBe(programOf(sample.form, sample.questionnaireContext))
      expect(region.getAttribute('lang')).toBe('en')
      expect(await violations(), language).toEqual([])
      cleanup()
    }
  })
})
