import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { Copy } from './copy.js'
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
  })

  // A change inside a fold is a change not seen.
  test('opens a fold that holds a line a change brought', () => {
    render(<JsonView json={translated} name="JSON" fresh={new Set([13])} up={false} words={en} />)
    expect(screen.queryByRole('button')).toBeNull()
    expect(lines('fresh')).toEqual(['14'])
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
    render(<Copy text='{"a":1.0}' words={en.results} />)
    await user.click(screen.getByRole('button', { name: en.results.copy }))
    expect(written).toEqual(['{"a":1.0}'])
    expect((await screen.findByText(en.results.copied)).getAttribute('role')).toBe('status')
  })

  // A browser that refuses, silently, leaves a person pasting what they copied before.
  test('refused is said, with the other way', async () => {
    const user = userEvent.setup()
    clipboard(() => Promise.reject(new Error('refused')))
    render(<Copy text="{}" words={en.results} />)
    await user.click(screen.getByRole('button', { name: en.results.copy }))
    expect(await screen.findByText(en.results.notCopied)).toBeDefined()
  })
})
