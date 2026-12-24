// @vitest-environment node
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'
import { NARROW } from './narrow.js'

describe('the window too narrow for the list and the result', () => {
  // The script says what is covered and the stylesheet what covers: at two
  // widths, the page between them would take no keyboard, or lose it.
  test('is the same for the script as for the stylesheet', () => {
    const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'styles', 'result.css'), 'utf8')
    const [, inside = ''] = css.split(`@media ${NARROW} {`)
    expect(inside.split('\n@media')[0]).toMatch(/\.covered \.detail \{\s*position: fixed;/)
  })
})
