import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { Copy } from './copy.js'
import { DRAWN } from './drawn.js'
import { JsonView } from './json-view.js'
import { WORDS } from './words/index.js'

/**
 * A resource's bytes as the page shows them, and the clipboard. A line is
 * known by its number, its `data-line`, and a region's bytes are its
 * `data-json`, which the accessibility tree does not give.
 */
const en = WORDS.en

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const translated =
  '{"item":[{"linkId":"a","text":"Eins","_text":{"extension":[{"extension":[{"url":"lang","valueCode":"fr"},{"url":"content","valueString":"Un"}]}]}},{"linkId":"b"}]}'

const lines = (className: string): (string | null)[] => [...document.querySelectorAll(`.${className}`)].map((line) => line.getAttribute('data-line'))

describe('a resource shown', () => {
  // The lines come into view for whatever a person did last: a change of
  // an answer shows what it brought, and a field chosen after it shows that
  // field -- the change must not hold the view for as long as it is marked.
  // jsdom lays nothing out: each line is said to stand at its number.
  test('goes to the lines a change brought when it comes, and to the field chosen when one is chosen after it', () => {
    const at = vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) {
      return Number(this.dataset.line ?? 0)
    })
    const json = `{"item":[${['a', 'b', 'c', 'd'].map((id) => `{"linkId":"${id}"}`).join()}]}`
    const view = (focus: string, asked: object, fresh?: ReadonlySet<number>) => (
      <JsonView json={json} name="JSON" focus={focus} asked={asked} fresh={fresh} up={false} words={en} />
    )
    const { rerender } = render(view('item[3]', { chosen: 'd' }))
    const top = () => screen.getByRole('region', { name: 'JSON' }).scrollTop
    const ofD = top()
    expect(ofD).toBeGreaterThan(9)
    const chosen = { chosen: 'd' }
    rerender(view('item[3]', chosen))
    const fresh = new Set([6])
    rerender(view('item[3]', chosen, fresh))
    expect(top()).toBe(5)
    const next = { chosen: 'c' }
    rerender(view('item[2]', next, fresh))
    expect(top()).toBe(ofD - 3)
    // The same field chosen again, after a person scrolled its lines away.
    screen.getByRole('region', { name: 'JSON' }).scrollTop = 0
    rerender(view('item[2]', next, fresh))
    expect(top()).toBe(0)
    rerender(view('item[2]', { chosen: 'c' }, fresh))
    expect(top()).toBe(ofD - 3)
    // Shown anew, as another result is and then this one: at the field, and not at a change long past.
    cleanup()
    render(view('item[3]', { chosen: 'd' }, fresh))
    expect(top()).toBe(ofD)
    at.mockRestore()
  })

  // The lines of the field chosen are what a person came for: drawn apart,
  // and no neighbour's with them.
  test('draws apart the lines of the place chosen, and marks those a change brought', () => {
    render(<JsonView json='{"item":[{"linkId":"a"},{"linkId":"b"}]}' name="JSON" focus="item[1]" fresh={new Set([6])} up={false} words={en} />)
    expect(lines('chosen')).toEqual(['6', '7', '8'])
    expect(lines('fresh')).toEqual(['7'])
  })

  // Folded, the translations are one line that counts them; the bytes the
  // region holds, which are copied and downloaded, hold them all the same.
  test('folds a text’s translations until they are asked for, and holds every byte', async () => {
    const user = userEvent.setup()
    render(<JsonView json={translated} name="JSON" up={false} words={en} />)
    const region = screen.getByRole('region', { name: 'JSON' })
    expect(region.textContent).not.toContain('valueString')
    expect(region.getAttribute('data-json')).toBe(translated)
    await user.click(within(region).getByRole('button', { name: en.results.translations(1) }))
    expect(JSON.parse(region.textContent)).toEqual(JSON.parse(translated))
    // The control is gone with what it opened: the keyboard is where the text now is, and not nowhere.
    expect(document.activeElement).toBe(region)
  })

  // A change inside a fold is a change not seen.
  test('opens a fold that holds a line a change brought', () => {
    render(<JsonView json={translated} name="JSON" fresh={new Set([13])} up={false} words={en} />)
    expect(screen.queryByRole('button')).toBeNull()
    expect(lines('fresh')).toEqual(['14'])
  })
})

describe('a resource of very many lines', () => {
  const json = JSON.stringify({ item: Array.from({ length: 2_000 }, (_, at) => ({ linkId: `f${String(at)}` })) })
  const drawn = () => [...document.querySelectorAll('[data-line]')].map((line) => Number(line.getAttribute('data-line')))
  // By its text: named by its role, each of some thousand lines would be asked for its own.
  const press = (name: RegExp) => fireEvent.click(screen.getByText(name, { selector: 'button' }))

  // All of them drawn, a browser stands still: a stretch is, around what is
  // chosen, wherever that is, and the bytes the region holds are all of them.
  test('is drawn in a stretch around the field chosen, and more of it when asked', () => {
    const view = (focus: string) => <JsonView json={json} name="JSON" focus={focus} up={false} words={en} />
    const { rerender } = render(view('item[1500]'))
    const region = document.querySelector('pre')
    expect(drawn()).toHaveLength(DRAWN)
    expect(lines('chosen')).toHaveLength(3)
    expect(region?.getAttribute('data-json')).toBe(json)
    press(/lines before$/)
    expect(drawn()).toHaveLength(2 * DRAWN)
    expect(document.activeElement).toBe(region)
    press(/lines after$/)
    // Its last line, and every line once, in its order.
    const [from = 0] = drawn()
    expect(drawn()).toEqual(Array.from({ length: 6_004 - from + 1 }, (_, at) => from + at))
    expect(screen.queryByText(/lines? after$/)).toBeNull()
    rerender(view('item[1]'))
    expect(drawn()[0]).toBe(1)
    expect(lines('chosen')).toHaveLength(3)
  })
})

describe('the clipboard', () => {
  const clipboard = (writeText: (text: string) => Promise<void>) => vi.stubGlobal('navigator', { clipboard: { writeText } })

  // What is pasted into a vendor's test is the resource, not its layout.
  test('is given the bytes, and the page says so, to a screen reader too', async () => {
    const written: string[] = []
    const user = userEvent.setup()
    clipboard((text) => {
      written.push(text)
      return Promise.resolve()
    })
    render(<Copy label={en.results.copy} text='{"a":1.0}' words={en.results} />)
    await user.click(screen.getByRole('button', { name: en.results.copy }))
    expect(written).toEqual(['{"a":1.0}'])
    expect((await screen.findByText(en.results.copied)).getAttribute('role')).toBe('status')
  })

  // A browser that refuses, silently, leaves a person pasting what they copied before.
  test('refused is said, with the other way', async () => {
    const user = userEvent.setup()
    clipboard(() => Promise.reject(new Error('refused')))
    render(<Copy label={en.results.copy} text="{}" words={en.results} />)
    await user.click(screen.getByRole('button', { name: en.results.copy }))
    expect(await screen.findByText(en.results.notCopied)).toBeDefined()
  })
})
