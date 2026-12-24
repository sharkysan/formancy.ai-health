// @vitest-environment node
import { describe, expect, test } from 'vitest'
import { lettersOf, sampleOf } from './build/plugin.js'
import { byFile, FILES, firstOf } from './exports.js'
import { foldsOf, itemOf, linesOf, LONG, nearest, within } from './lines.js'

/**
 * What the page shows of a resource's bytes, and how it finds a field's
 * lines among them: on small texts whose every line can be read here, and
 * on the resources the page opens with.
 */
const text = (json: string): string =>
  linesOf(json)
    .map((line) => line.text)
    .join('\n')

const first = byFile(firstOf(sampleOf(), (await lettersOf())['PDF/A-2b']))
const made = (file: string): string => {
  const outcome = first.get(file)
  if (outcome?.kind !== 'made') throw new Error(`the page does not make ${file}`)
  return outcome.json
}

describe('JSON laid out', () => {
  // A number parsed and written again would lose the zero FHIR keeps, and
  // a bracket inside a string taken for JSON's own would break the lines.
  test('adds whitespace between tokens and nothing else: digits, escapes and brackets in a string stand', () => {
    const json = '{"value":0.10,"text":"a {b}, \\"c\\": [d]","list":[1.0,true,null],"none":[],"nothing":{}}'
    expect(text(json)).toBe(
      [
        '{',
        '  "value": 0.10,',
        '  "text": "a {b}, \\"c\\": [d]",',
        '  "list": [',
        '    1.0,',
        '    true,',
        '    null',
        '  ],',
        '  "none": [],',
        '  "nothing": {}',
        '}',
      ].join('\n'),
    )
  })

  // What is shown is what is copied: every character of the bytes, in order.
  test('says every resource the page opens with as its bytes do, whitespace aside', () => {
    for (const file of [FILES.questionnaire, FILES.response, FILES.document, FILES.letter.data]) {
      const json = made(file)
      expect(JSON.parse(text(json)), file).toEqual(JSON.parse(json))
      // Outside its strings, a resource's bytes hold no whitespace; inside, both hold the same.
      expect(text(json).replaceAll(/\s/g, ''), file).toBe(json.replaceAll(/\s/g, ''))
    }
  })

  // A line led to by a wrong path is another field's.
  test('gives each line the path of its value, a closing bracket that of what it closes', () => {
    expect(linesOf('{"item":[{"linkId":"a"},{"linkId":"b","x-y":1}]}').map((line) => line.path)).toEqual([
      '',
      'item',
      'item[0]',
      'item[0].linkId',
      'item[0]',
      'item[1]',
      'item[1].linkId',
      'item[1]["x-y"]',
      'item[1]',
      'item',
      '',
    ])
  })
})

describe('the place of a field', () => {
  // The same field stands at another path in each resource, and a condition
  // that names it, or a longer linkId, is not its item.
  test('is its item in the Questionnaire, in the response, and in the document that carries the response', () => {
    const questionnaire = linesOf(made(FILES.questionnaire))
    expect(itemOf(questionnaire, 'interpreter')).toBe('item[3]')
    expect(itemOf(questionnaire, 'interpreter_language')).toBe('item[4]')
    expect(itemOf(linesOf(made(FILES.response)), 'interpreter')).toBe('item[3]')
    const inDocument = itemOf(linesOf(made(FILES.document)), 'interpreter')
    expect(inDocument).toMatch(/^entry\[\d+\]\.resource\.item\[3\]$/)
    expect(itemOf(questionnaire, 'no such field')).toBeUndefined()
  })

  test('holds its own lines and what stands in them, and no neighbour whose path begins alike', () => {
    expect(['item[1]', 'item[1].text', 'item[1][0]', 'item[10]', 'item'].filter((path) => within(path, 'item[1]'))).toEqual([
      'item[1]',
      'item[1].text',
      'item[1][0]',
    ])
    // A name that begins with another's: `answer`'s lines are not `answerOption`'s.
    expect(within('item[1].answerOption', 'item[1].answer')).toBe(false)
    expect(within('anything', '')).toBe(true)
  })

  // A refusal names what is wrong, and that may be a member the form lacks.
  // A name may hold a bracket or a dot, where a form's own does: read as the
  // path's, the walk up it would never end.
  test('is found above a name with brackets, dots or quotes in it', () => {
    const lines = linesOf('{"i18n":{"messages":{"a[b":1}}}')
    for (const name of ['a[c', 'a]c', 'a.c', 'a"c', 'a\\\\c', '']) expect(nearest(lines, `i18n.messages[${JSON.stringify(name)}]`), name).toBe('i18n.messages')
    expect(nearest(lines, 'i18n.messages["a[b"]')).toBe('i18n.messages["a[b"]')
    expect(nearest(lines, 'else["a[b"].x[3]')).toBe('')
  })

  test('is the nearest place above it where the text does not hold it', () => {
    const lines = linesOf('{"model":{"fields":[{"key":"a"}]}}')
    expect(nearest(lines, 'model.fields[0].key')).toBe('model.fields[0].key')
    expect(nearest(lines, 'model.fields[0].label')).toBe('model.fields[0]')
    expect(nearest(lines, 'logic.rules[0].cel')).toBe('')
  })
})

describe('what is folded', () => {
  // The translations are most of a Questionnaire's lines: unfolded, a
  // question of four options is some two hundred and fifty lines long.
  test('is each text’s translations, counted, and nothing of what the item asks', () => {
    const lines = linesOf(made(FILES.questionnaire))
    const folds = foldsOf(lines)
    expect(folds.every(({ kind, size }) => kind === 'translations' && size === 3)).toBe(true)
    const hidden = new Set(folds.flatMap(({ from, count }) => Array.from({ length: count }, (_, at) => from + at)))
    const specialty = lines.filter(({ path }, at) => within(path, 'item[1]') && !hidden.has(at))
    expect(specialty.length).toBeLessThan(40)
    expect(specialty.some(({ text: line }) => line.includes('"required": true'))).toBe(true)
    expect(folds.find(({ path }) => path === 'item[1]._text')?.text.trim()).toBe('"_text":')
  })

  // A PDF's base64 is one line; an answer a person typed is never folded away.
  test('is a line longer than a person reads, with its beginning standing', () => {
    const folds = foldsOf(linesOf(made(FILES.letter.data))).filter(({ kind }) => kind === 'long')
    expect(folds).toHaveLength(1)
    expect(folds[0]?.size).toBeGreaterThan(LONG)
    expect(folds[0]?.text.trimStart()).toMatch(/^"data": "JVBERi/)
    const answer = 'x'.repeat(2_000)
    expect(foldsOf(linesOf(JSON.stringify({ valueString: answer })))).toEqual([])
  })

  // An element's extension that is no translation says something of the item.
  test('is no other element beside a text', () => {
    expect(foldsOf(linesOf('{"_birthDate":{"extension":[{"url":"x","valueCode":"unknown"}]}}'))).toEqual([])
  })
})
