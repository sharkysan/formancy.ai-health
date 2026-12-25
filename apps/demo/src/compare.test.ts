// @vitest-environment node
import { describe, expect, test } from 'vitest'
import { sampleOf } from './build/plugin.js'
import { compare, type Compared } from './compare.js'
import { earlierOf } from './examples.js'
import { questionnaireOf } from './exports.js'

/** Two Questionnaires compared, as the packages write them: which items came, went, moved or changed, and in what. */
const sample = sampleOf()
type Form = typeof sample.form
type Field = Form['model']['fields'][number]

function jsonOf(form: Form, context = sample.questionnaireContext): string {
  const made = questionnaireOf({ ...sample, form, questionnaireContext: context })
  if (made.kind !== 'made') throw new Error(`the package refuses the form: ${JSON.stringify(made)}`)
  return made.json
}

const now = jsonOf(sample.form)
const fields = sample.form.model.fields
const withFields = (changed: readonly Field[]): string => jsonOf({ ...sample.form, model: { ...sample.form.model, fields: [...changed] } })
const said = ({ rows }: { readonly rows: readonly Compared[] }) =>
  rows.map(({ kind, key, members }) => `${kind} ${key ?? '-'}${members.length === 0 ? '' : `: ${members.join(', ')}`}`)

describe('two versions of a form', () => {
  test('that are the same differ in nothing, and every field is counted as the same', () => {
    expect(compare(now, now, 'en')).toEqual({ rows: [], same: fields.length })
  })

  // What came and what went stand where they do in the form, so that a
  // person finds them where they know them.
  test('differ in the fields that came and went, each at its place', () => {
    const [first, second, ...rest] = fields
    const before = withFields([first as Field, ...rest])
    expect(said(compare(before, now, 'en'))).toEqual(['added specialty'])
    expect(said(compare(now, before, 'en'))).toEqual(['removed specialty'])
    expect(compare(now, before, 'en').rows[0]?.label?.text).toBe('Specialty')
    const swapped = withFields([first as Field, { key: 'other', type: 'text', label: { $t: 'question.label' } }, ...rest])
    expect(said(compare(now, swapped, 'en'))).toEqual(['removed specialty', 'added other'])
    expect(second?.key).toBe('specialty')
  })

  // A field that only changed its place is the same field: said to be gone
  // and come, it would look as if its answers were lost.
  test('say of a field that moved that it moved, and nothing of those it passed', () => {
    const last = fields.at(-1) as Field
    const { rows, same } = compare(now, withFields([last, ...fields.slice(0, -1)]), 'en')
    expect(said({ rows })).toEqual([`moved ${last.key}`])
    expect(same).toBe(fields.length - 1)
  })

  // The members of the resource that differ, by R4's names: what a receiver
  // of it will meet.
  test('say in what a field changed, and what it was and is', () => {
    const changed = withFields(fields.map((field) => (field.key === 'contact_phone' ? { ...field, required: true } : field)))
    const { rows } = compare(now, changed, 'en')
    expect(said({ rows })).toEqual(['changed contact_phone: required'])
    expect(rows[0]?.before).not.toContain('"required"')
    expect(rows[0]?.after).toContain('"required":true')
  })

  // What is said beside the form is the Questionnaire's own, and no field's.
  test('say what changed of the Questionnaire itself, apart from its fields', () => {
    const { rows } = compare(now, jsonOf(sample.form, { ...sample.questionnaireContext, version: '2', status: 'draft' }), 'en')
    expect(said({ rows })).toEqual(['changed -: version, status'])
    expect(rows[0]?.after).not.toContain('"item"')
  })
})

/** An item as the packages write one, by its linkId; a group where it holds others. */
interface Item {
  readonly linkId: string
  readonly type: string
  readonly text: string
  readonly item?: readonly Item[]
}
const item = (linkId: string, held?: readonly Item[], text = linkId): Item => ({
  linkId,
  type: held === undefined ? 'string' : 'group',
  text,
  ...(held === undefined ? {} : { item: held }),
})
const of = (...items: readonly Item[]): string => JSON.stringify({ resourceType: 'Questionnaire', status: 'draft', item: items })
const between = (before: string, after: string) => {
  const { rows, same } = compare(before, after, 'en')
  return { said: said({ rows }), same }
}

describe('a field in a group', () => {
  // The packages write a group as an item that holds others: a change in one
  // of them is that one's, and not the group's.
  test('is compared for itself, and stands under its group', () => {
    const { rows, same } = compare(of(item('address', [item('city')])), of(item('address', [item('city', undefined, 'Town')])), 'en')
    expect(rows.map(({ key, depth, members }) => [key, depth, members])).toEqual([['city', 1, ['text']]])
    expect(same).toBe(1)
  })

  // Taken out of its group, a field is asked elsewhere, though it follows the
  // same one as before.
  test('has moved when it left its group, or came into another', () => {
    const inside = of(item('g', [item('x'), item('y')]), item('z'))
    const outside = of(item('g', [item('x')]), item('y'), item('z'))
    expect(between(inside, outside)).toEqual({ said: ['moved y'], same: 3 })
    expect(between(outside, inside)).toEqual({ said: ['moved y'], same: 3 })
    const apart = of(item('g', [item('w'), item('x')]), item('h', [item('y')]))
    expect(between(apart, of(item('g', [item('w')]), item('h', [item('y'), item('x')])))).toEqual({ said: ['moved x'], same: 4 })
  })

  // A group that moved took its fields along: they stand where they stood in
  // it, and each said to have moved would hide the one that did.
  test('has not moved where its group did', () => {
    const five = ['a', 'b', 'c', 'd', 'e'].map((each) => item(each))
    const group = item('g', [item('x'), item('y'), item('z')])
    expect(between(of(group, ...five), of(...five, group))).toEqual({ said: ['moved g'], same: 8 })
    const [one, two] = [item('one', [item('x')]), item('two', [item('y')])]
    const { said: swapped, same } = between(of(one, two), of(two, one))
    expect(swapped).toHaveLength(1)
    expect(swapped[0]).toMatch(/^moved (?:one|two)$/)
    expect(same).toBe(3)
  })

  // Come out of a group, it has no place among the others to have kept: taken
  // for one, it would make one of them the field that moved.
  test('leaves those it came among where they were', () => {
    const { said: found, same } = between(of(item('g', [item('x')]), item('a'), item('b')), of(item('a'), item('x'), item('b')))
    expect(found).toEqual(['removed g', 'moved x'])
    expect(same).toBe(2)
  })

  test('went with its group, or stayed behind it', () => {
    expect(between(of(item('g', [item('x'), item('y')]), item('z')), of(item('y'), item('z'))).said).toEqual(['removed g', 'removed x', 'moved y'])
  })
})

describe('a long form', () => {
  // The number of fields is no reason to say of any that it moved, came or
  // went when it did not.
  test('is compared as exactly as a short one, however many items it has', () => {
    const many = Array.from({ length: 2_000 }, (_, at) => item(`f${String(at)}`, at % 2 === 0 ? undefined : [item(`f${String(at)}.help`)]))
    const { said: found, same } = between(of(...many), of(...many.slice(1), item('new')))
    expect(found).toEqual(['removed f0', 'added new'])
    expect(same).toBe(2_999)
  })
})

describe('the example', () => {
  // The page has two versions of its own to show the comparison on: one of
  // each kind of change, or it would show less than there is to see.
  test.each(['sample', 'vitals'] as const)('%s has a field that came, one that went and some that changed', (id) => {
    const opened = id === 'vitals' ? sample.vitals : sample
    const earlier = earlierOf(id, sample)
    const { rows, same } = compare(jsonOf(earlier.form, earlier.questionnaireContext), jsonOf(opened.form, opened.questionnaireContext), 'en')
    expect([...new Set(rows.map(({ kind }) => kind))].toSorted()).toEqual(['added', 'changed', 'removed'])
    expect(rows[0]).toMatchObject({ key: undefined, members: expect.arrayContaining(['version', 'status']) as unknown })
    expect(same).toBeGreaterThan(0)
  })
})
