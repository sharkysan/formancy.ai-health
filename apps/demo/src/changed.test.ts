// @vitest-environment node
import { describe, expect, test } from 'vitest'
import { sampleOf } from './build/plugin.js'
import { newLines } from './changed.js'
import { answeredOf } from './exports.js'
import { linesOf } from './lines.js'

const at = (before: string, after: string): number[] => [...newLines([...before], [...after])]

describe('the lines a change brought', () => {
  // A line marked that did not change sends a person looking for what is
  // not there; one that changed and is not marked hides what they did.
  test('are those that were not there, in the middle, at either end, and none for the same text', () => {
    expect(at('abc', 'abc')).toEqual([])
    expect(at('abc', 'axc')).toEqual([1])
    expect(at('abc', 'xabc')).toEqual([0])
    expect(at('abc', 'abcx')).toEqual([3])
    expect(at('', 'ab')).toEqual([0, 1])
  })

  // A line gone brings none: what is left was there.
  test('are none where lines only went', () => {
    expect(at('abcd', 'ad')).toEqual([])
  })

  // Two answers changed at once keep the line between them unmarked.
  test('leave what stands between two changes', () => {
    expect(at('abcde', 'axcye')).toEqual([1, 3])
  })

  // The bound: two texts with nothing in common, too long to compare, are
  // said to be new rather than left to run.
  test('are all of them past what is compared', () => {
    const long = (letter: string) => Array.from({ length: 1_001 }, (_, line) => `${letter}${String(line)}`)
    expect(newLines(long('a'), long('b')).size).toBe(1_001)
  })

  // The page's own case: an option chosen changes its code and its display.
  test('are the code and the display of an option chosen in the demo’s form', () => {
    const sample = sampleOf()
    const lines = (answers: unknown): string[] => {
      const { response } = answeredOf(sample, answers)
      return response.kind === 'made' ? linesOf(response.json).map(({ text }) => text) : []
    }
    const after = lines({ ...sample.answers, specialty: 'cardiology' })
    expect([...newLines(lines(sample.answers), after)].map((line) => after[line]?.trim())).toEqual(['"code": "cardiology",', '"display": "Kardiologie"'])
  })
})
