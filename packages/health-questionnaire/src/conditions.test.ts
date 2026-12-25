import { writeJson } from '@formancy/health-core'
import type { FieldDef, LogicRule } from '@formancy/spec'
import { describe, expect, test } from 'vitest'
import type { QuestionnaireItem } from './resource.js'
import { URL, exported, form, refused, ruled } from './test-support.js'

const country: FieldDef = {
  key: 'country',
  type: 'select',
  options: [
    { value: 'CH', label: 'Switzerland' },
    { value: 'DE', label: 'Germany' },
  ],
}
const age: FieldDef = { key: 'age', type: 'number', step: 1 }
const weight: FieldDef = { key: 'weight', type: 'number' }
const consent: FieldDef = { key: 'consent', type: 'checkbox' }
const topics: FieldDef = {
  key: 'topics',
  type: 'selectboxes',
  options: [
    { value: 'a', label: 'A' },
    { value: 'b', label: 'B' },
  ],
}
const reason: FieldDef = { key: 'reason', type: 'text' }
const history: FieldDef = { key: 'history', type: 'textarea' }
const born: FieldDef = { key: 'born', type: 'date' }
const arrival: FieldDef = { key: 'arrival', type: 'time' }
const seen: FieldDef = { key: 'seen', type: 'datetime' }
const target: FieldDef = { key: 'follow_up', type: 'text' }
const QUESTIONS = [country, age, weight, consent, topics, reason, history, born, arrival, seen]

/** The item of `follow_up` when it is visible by `cel`, written as the validator reads it. */
function shown(cel: string): string {
  const items = exported(ruled([...QUESTIONS, target], [{ target: 'follow_up', kind: 'visible', cel }])).item ?? []
  return writeJson(items.at(-1) as QuestionnaireItem)
}

const coding = (key: string, value: string) => `{"system":"${URL}/${key}","code":"${value}"}`

/** `!=` with its unanswered case beside it, under any. */
const unequal = (key: string, answer: string) =>
  `"enableWhen":[{"question":"${key}","operator":"!=",${answer}},{"question":"${key}","operator":"exists","answerBoolean":false}],"enableBehavior":"any"`

describe('a visibility rule', () => {
  // formancy shows `x == 'a'` when x is 'a' and hides it otherwise,
  // unanswered included, and so does R4's `=`. Measured on @formancy/core
  // 0.5.0, again on 0.6.0, 19 October 2026, and on 0.15.0, 20 December.
  test.each([
    ["country == 'CH'", `"enableWhen":[{"question":"country","operator":"=","answerCoding":${coding('country', 'CH')}}]`],
    ['consent == true', '"enableWhen":[{"question":"consent","operator":"=","answerBoolean":true}]'],
    ["reason == 'other'", '"enableWhen":[{"question":"reason","operator":"=","answerString":"other"}]'],
    ['age == 18', '"enableWhen":[{"question":"age","operator":"=","answerInteger":18}]'],
    ["born == '2000-01-31'", '"enableWhen":[{"question":"born","operator":"=","answerDate":"2000-01-31"}]'],
  ])('%s is the same enableWhen', (cel, written) => {
    expect(shown(cel)).toBe(`{"linkId":"follow_up","type":"string",${written}}`)
  })

  // formancy shows `x != 'a'` unanswered: null != 'a' is true. The HL7
  // validator reads R4's `!=` as "an answer that differs", so with no
  // answer it disables the item, and refuses the answer a person gave it
  // (Questionnaire_QR_Item_NotEnabled2, measured 17 October 2026 with
  // 7.0.2, 0007); R5 words it "no answer is equal", which enables it. So
  // the unanswered case is written beside it, as an ordering's is, and
  // both readings agree with formancy's.
  test.each([
    ['country != "DE"', unequal('country', `"answerCoding":${coding('country', 'DE')}`)],
    ['consent != true', unequal('consent', '"answerBoolean":true')],
    ["history != 'none'", unequal('history', '"answerString":"none"')],
  ])('%s holds, or the field is unanswered', (cel, written) => {
    expect(shown(cel)).toBe(`{"linkId":"follow_up","type":"string",${written}}`)
  })

  // Under ||, the unanswered case is one more condition of the any, once
  // per question; under &&, "this, and that differs or is unanswered" is
  // a nesting enableWhen cannot say, and is refused.
  test('writes != with its unanswered case under ||, and refuses it under &&', () => {
    expect(shown("country == 'CH' || reason != 'x' || reason != 'y'")).toContain(
      `"enableWhen":[{"question":"country","operator":"=","answerCoding":${coding('country', 'CH')}},{"question":"reason","operator":"!=","answerString":"x"},{"question":"reason","operator":"!=","answerString":"y"},{"question":"reason","operator":"exists","answerBoolean":false}],"enableBehavior":"any"`,
    )
    expect(refused(ruled([...QUESTIONS, target], [{ target: 'follow_up', kind: 'visible', cel: "consent == true && country != 'CH'" }]))).toEqual([
      'unmapped form.logic.rules[0].cel',
    ])
  })

  // A list answer holding a value is R4's `=` on a repeating question:
  // at least one answer equal.
  test("'a' in topics is enableWhen topics = a", () => {
    expect(shown("'a' in topics")).toContain(`"enableWhen":[{"question":"topics","operator":"=","answerCoding":${coding('topics', 'a')}}]`)
  })

  // An ordering is an error on an unanswered field in formancy, and a
  // visibility rule that errors shows its field; R4's `>=` with no answer
  // is false. Written without its unanswered case, a Questionnaire would
  // hide a follow-up question formancy showed.
  test.each([
    ['age >= 18', '"answerInteger":18', '>='],
    ['weight < 2.50', '"answerDecimal":2.50', '<'],
    ["arrival > '09:30'", '"answerTime":"09:30:00"', '>'],
    ["seen <= '2026-10-17T08:00:00Z'", '"answerDateTime":"2026-10-17T08:00:00Z"', '<='],
  ])('%s holds, or the field is unanswered', (cel, answer, operator) => {
    const key = cel.split(' ')[0] ?? ''
    expect(shown(cel)).toContain(
      `"enableWhen":[{"question":"${key}","operator":"${operator}",${answer}},{"question":"${key}","operator":"exists","answerBoolean":false}],"enableBehavior":"any"`,
    )
  })

  // A decimal literal keeps its digits: 2.50 is written as 2.50, from the
  // rule's text, and never through a double.
  test("keeps a literal's digits", () => {
    expect(shown('weight == 2.50')).toContain('"answerDecimal":2.50')
    expect(shown('weight > 0.000123456789012345')).toContain('"answerDecimal":0.000123456789012345')
    expect(shown(`weight > -0.${'0'.repeat(306)}1`)).toContain(`"answerDecimal":-0.${'0'.repeat(306)}1`)
  })

  // CEL reads a number literal as the double nearest it: on
  // @formancy/core 0.5.0, `weight == 0.30000000000000001` shows its field
  // for an answer of 0.3 (measured 17 October 2026, on 0.6.0 on 19
  // October and on 0.15.0 on 20 December). R4 compares the
  // digits, and would hide it. Fifteen significant digits are as many as
  // every double keeps, so a literal of more, or one so small that a
  // double keeps fewer, may mean another number in each, and is refused.
  test.each(['weight == 0.30000000000000001', 'weight >= 1234567890123456', `weight > 0.${'0'.repeat(307)}1`])(
    'refuses %s, a literal a double does not hold',
    (cel) => {
      expect(refused(ruled([weight, target], [{ target: 'follow_up', kind: 'visible', cel }]))).toEqual(['unmapped form.logic.rules[0].cel'])
    },
  )

  // Equalities never error, so && is every one and || any one.
  test('a chain of equalities is all or any of them', () => {
    expect(shown("country == 'CH' && consent == true")).toContain(',"enableBehavior":"all"}')
    expect(shown("country == 'CH' || 'b' in topics")).toContain(',"enableBehavior":"any"}')
  })

  // What enableWhen cannot say, or says differently, is refused at the
  // rule's expression rather than written as something near it.
  test.each([
    ['a negation', "!(country == 'CH')"],
    ['parentheses', "(country == 'CH')"],
    ['a function', 'size(reason) > 3'],
    ['a field in a group', "address.city == 'Bern'"],
    ['an ordering in a chain', 'age >= 18 && consent == true'],
    ['two joins', "country == 'CH' && consent == true || age == 1"],
    ['an ordering of text', "reason > 'a'"],
    ['an ordering of a choice', "country > 'CH'"],
    ['a value the choice does not offer', "country == 'FR'"],
    ['a list compared as one answer', "topics == 'a'"],
    ['in on one answer', "'CH' in country"],
    ['a string for a number', "age == '18'"],
    ['an empty string', "reason == ''"],
    // formancy shows `reason == '  '` for an answer of two spaces
    // (measured on @formancy/core 0.5.0 in review, 17 October 2026, on
    // 0.6.0 on 19 October and on 0.15.0 on 20 December), and
    // its `unanswered` reads that answer as none, which the response
    // therefore never writes (0007): R4's `=` would hide the item
    // formancy showed, and refuse what was typed into it.
    ['a string of nothing but whitespace', "reason == '  '"],
    ['an escape', "reason == 'it\\'s'"],
    ['an exponent', 'weight > 1e3'],
    ['null', 'reason == null'],
    ['the field itself', "follow_up == 'x'"],
    ['a boolean for text', 'reason == true'],
    ['a group', "address == 'x'"],
    ['a static text', "notice == 'x'"],
    ['a field version 1 refuses', "drawn == 'x'"],
    ['a field nobody defined', "nobody == 'x'"],
  ])('refuses %s', (_, cel) => {
    const others: FieldDef[] = [
      { key: 'address', type: 'group', fields: [{ key: 'city', type: 'text' }] },
      { key: 'notice', type: 'static', label: 'Read.' },
    ]
    const refusals = refused(ruled([...QUESTIONS, ...others, { key: 'drawn', type: 'signature' }, target], [{ target: 'follow_up', kind: 'visible', cel }]))
    expect(refusals.filter((refusal) => refusal !== 'unmapped form.model.fields[12].type')).toEqual(['unmapped form.logic.rules[0].cel'])
  })

  // A text a rule compares with is written as an enableWhen's answer, a
  // string of the resource as any label is: one with a vertical tab in it
  // would be the character the labels are refused for, in another place.
  test('refuses a text to compare with that holds a character a resource cannot carry, as its grammar', () => {
    const shown: FieldDef = { key: 'more', type: 'text', label: 'More' }
    for (const type of ['text', 'textarea'] as const)
      expect(refused(ruled([{ key: 'why', type, label: 'Why' }, shown], [{ target: 'more', kind: 'visible', cel: "why == 'a\u000bb'" }])), type).toEqual([
        'grammar form.logic.rules[0].cel',
      ])
  })

  // A literal is checked as its question's type, as a bound is: an
  // integer question compares with a whole number within 32 bits, and a
  // time with formancy's `HH:MM`, the only shape in which comparing text
  // orders times. Each is refused as what is wrong with it, once.
  test.each([
    ['a whole number past 32 bits', 'age > 2147483648', 'range'],
    ['a fraction for an integer', 'age == 17.5', 'grammar'],
    ["a time not in formancy's shape", "arrival > '9:30'", 'grammar'],
    ["a date not in formancy's shape", "born > '2000-1-1'", 'grammar'],
    ['a date and time with an offset, which formancy never stores', "seen == '2026-10-17T10:00:00+02:00'", 'grammar'],
    ['a day the calendar does not have', "born == '2026-02-30'", 'calendar'],
  ])('refuses %s as its type does', (_, cel, rule) => {
    expect(refused(ruled([age, arrival, born, seen, target], [{ target: 'follow_up', kind: 'visible', cel }]))).toEqual([`${rule} form.logic.rules[0].cel`])
  })

  // A literal is at its question's width, as formancy's publish check
  // holds it and its validator does not (measured on @formancy/spec
  // 0.15.0); read at another, it would order answers formancy orders
  // otherwise (0027).
  test('compares a time to the second and an instant to its fraction as written, and refuses another width', () => {
    const timed = (field: FieldDef, cel: string) =>
      form([field, target], { specVersion: '7', logic: { rules: [{ target: 'follow_up', kind: 'visible', cel }] } })
    const when = (field: FieldDef, cel: string) => writeJson((exported(timed(field, cel)).item?.at(-1) as QuestionnaireItem).enableWhen?.[0] as never)
    expect(when({ ...arrival, precision: 0 }, "arrival <= '07:30:15'")).toBe('{"question":"arrival","operator":"<=","answerTime":"07:30:15"}')
    expect(when({ ...seen, precision: 3 }, "seen < '2026-06-01T00:00:00.500Z'")).toBe(
      '{"question":"seen","operator":"<","answerDateTime":"2026-06-01T00:00:00.500Z"}',
    )
    expect(refused(timed({ ...arrival, precision: 0 }, "arrival <= '07:30'"))).toEqual(['grammar form.logic.rules[0].cel'])
  })

  // A literal compared with a list from a source is a code of the source's
  // code system, as its answer is (0028): written with another system, or
  // refused, the condition would never hold where formancy's does.
  test('compares a list from a source with a coding of its code system', () => {
    const SYSTEM = 'https://forms.synthetic.invalid/CodeSystem/clinics'
    const sourced = (cel: string) =>
      exported(
        ruled(
          [{ key: 'clinic', type: 'select', optionsSource: 'clinics' }, { key: 'clinics', type: 'selectboxes', optionsSource: 'clinics' }, target],
          [{ target: 'follow_up', kind: 'visible', cel }],
        ),
      ).item?.at(-1)?.enableWhen
    expect(writeJson(sourced("clinic == 'VS'")?.[0] as never)).toBe(`{"question":"clinic","operator":"=","answerCoding":{"system":"${SYSTEM}","code":"VS"}}`)
    expect(writeJson(sourced("'BE' in clinics")?.[0] as never)).toBe(`{"question":"clinics","operator":"=","answerCoding":{"system":"${SYSTEM}","code":"BE"}}`)
  })

  // A choice that offers nothing is refused as an item, and a rule
  // comparing it with a value it cannot offer is refused as a rule.
  test('refuses a comparison with a choice that offers nothing', () => {
    expect(refused(ruled([{ key: 'clinic', type: 'select' }, target], [{ target: 'follow_up', kind: 'visible', cel: "clinic == 'x'" }]))).toEqual([
      'unmapped form.logic.rules[0].cel',
      'unmapped form.model.fields[0].options',
    ])
  })

  // A renderer walking the items in order has not reached an answer that
  // comes after the item it would enable; the validator warns of it, with
  // no message id the gate could register, so the rule is refused. On a
  // page, a skip rule reading a field on that page reads one after it too.
  test('refuses a question that comes after the item it enables', () => {
    expect(refused(ruled([target, consent], [{ target: 'follow_up', kind: 'visible', cel: 'consent == true' }]))).toEqual(['unmapped form.logic.rules[0].cel'])
    const page: FieldDef = { key: 'step', type: 'page', fields: [consent] }
    expect(refused(ruled([page], [{ target: 'step', kind: 'skip', cel: 'consent == true' }]))).toEqual(['unmapped form.logic.rules[0].cel'])
  })

  // A rule inside a repeater runs once per row with the row in scope,
  // which no enableWhen has.
  test('refuses a visibility rule on a field inside a repeater', () => {
    const rows: FieldDef = {
      key: 'rows',
      type: 'repeater',
      fields: [
        { key: 'kind', type: 'text' },
        { key: 'detail', type: 'text' },
      ],
    }
    expect(refused(ruled([rows], [{ target: 'rows[].detail', kind: 'visible', cel: "item.kind == 'x'" }]))).toEqual(['unmapped form.logic.rules[0].target'])
  })

  // A field on a page a skip rule walks past keeps its value in formancy's
  // engine, and its rules still read it -- 0.15.0 leaves it out of the
  // submission, and not out of what its rules read; R4 reads a disabled
  // question as unanswered, so the two would disagree.
  test('refuses a question on a page a skip rule walks past', () => {
    const page: FieldDef = { key: 'visa', type: 'page', fields: [{ key: 'needs_visa', type: 'checkbox' }] }
    const rest: FieldDef = { key: 'rest', type: 'page', fields: [target] }
    const rules: LogicRule[] = [
      { target: 'visa', kind: 'skip', cel: 'consent == true' },
      { target: 'follow_up', kind: 'visible', cel: 'needs_visa == true' },
    ]
    expect(refused(ruled([consent, page, rest], rules))).toEqual(['unmapped form.logic.rules[1].cel'])
  })

  // formancy keeps the answer of a field hidden with clearOnHide off,
  // and R4 drops a disabled item's: the export could not say which.
  test('refuses clearOnHide off on a field a rule can hide, and not on one nothing hides', () => {
    expect(refused(ruled([consent, { ...target, clearOnHide: false }], [{ target: 'follow_up', kind: 'visible', cel: 'consent == true' }]))).toEqual([
      'unmapped form.model.fields[1].clearOnHide',
    ])
    const group: FieldDef = { key: 'box', type: 'group', fields: [{ ...reason, clearOnHide: false }] }
    expect(refused(ruled([consent, group], [{ target: 'box', kind: 'visible', cel: 'consent == true' }]))).toEqual([
      'unmapped form.model.fields[1].fields[0].clearOnHide',
    ])
    expect(exported(ruled([{ ...reason, clearOnHide: false }], [])).item).toEqual([{ linkId: 'reason', type: 'string' }])
    // A page above it hides nothing unless a skip rule walks past it.
    expect(exported(ruled([{ key: 'step', type: 'page', fields: [{ ...reason, clearOnHide: false }] }], [])).item?.[0]?.item).toEqual([
      { linkId: 'reason', type: 'string' },
    ])
  })
})

describe('a skip rule', () => {
  // A page is walked past while the rule holds, so it is enabled while it
  // does not: each comparison negated, && become any and || all.
  // A negated equality is a `!=`, and carries its unanswered case as one
  // written so does: formancy's `country == 'CH'` is false unanswered, so
  // the page is not skipped, and shows.
  const page: FieldDef = { key: 'visa', type: 'page', fields: [{ key: 'visa_number', type: 'text' }] }
  const skipping = (cel: string) => ruled([country, consent, age, topics, page], [{ target: 'visa', kind: 'skip', cel }])
  const enabled = (cel: string) => writeJson(exported(skipping(cel)).item?.[4] as QuestionnaireItem)
  test('enables its page while the rule does not hold', () => {
    expect(enabled("country == 'CH'")).toContain(`${unequal('country', `"answerCoding":${coding('country', 'CH')}`)},"item"`)
    expect(enabled("country == 'CH' && consent == true")).toContain(
      `"enableWhen":[{"question":"country","operator":"!=","answerCoding":${coding('country', 'CH')}},{"question":"consent","operator":"!=","answerBoolean":true},{"question":"country","operator":"exists","answerBoolean":false},{"question":"consent","operator":"exists","answerBoolean":false}],"enableBehavior":"any"`,
    )
    expect(enabled("country != 'CH' || consent != true")).toContain(
      `"enableWhen":[{"question":"country","operator":"=","answerCoding":${coding('country', 'CH')}},{"question":"consent","operator":"=","answerBoolean":true}],"enableBehavior":"all"`,
    )
    // A skip rule that errors does not skip: unanswered, the page shows.
    expect(enabled('age > 65')).toContain(
      '"enableWhen":[{"question":"age","operator":"<=","answerInteger":65},{"question":"age","operator":"exists","answerBoolean":false}],"enableBehavior":"any"',
    )
  })

  // `||` negated is every `!=` at once, which enableWhen cannot say with
  // each one's unanswered case. And a list not holding a value is no R4
  // operator: `!=` on a repeating question is, to the validator, "some
  // answer differs", which [a, b] meets though it holds a. Both refused.
  test.each(["country == 'CH' || consent == true", "'a' in topics"])('refuses %s, whose negation enableWhen cannot say', (cel) => {
    expect(refused(skipping(cel))).toEqual(['unmapped form.logic.rules[0].cel'])
  })
})

describe('the other rules', () => {
  // Each judges or changes an answer with an expression SDC states only
  // in FHIRPath, or not at all; left out, the Questionnaire would accept
  // what the form refuses or require what it does not.
  test.each([
    { target: 'reason', kind: 'validate', cel: 'size(reason) > 2', code: 'short' },
    { target: 'reason', kind: 'check', check: 'unique.reason' },
    { target: 'reason', kind: 'required', cel: 'consent == true' },
    { target: 'reason', kind: 'disabled', cel: 'consent == true' },
  ] as LogicRule[])('refuses a $kind rule at its kind', (rule) => {
    expect(refused(ruled([consent, reason], [rule]))).toEqual(['unmapped form.logic.rules[0].kind'])
  })
})

describe('what spec version 7 adds to the rules', () => {
  /** A version 7 form of a consent, a country and a reason, with these rules. */
  const seven = (rules: LogicRule[]) => ({ ...ruled([consent, country, reason], rules), specVersion: '7' })

  // A value suggested until somebody answers, and an option withdrawn
  // while an expression does not hold, are behaviour no enableWhen
  // states, and SDC states either only in FHIRPath (0022): left out, the
  // Questionnaire would offer what the form withdraws.
  test.each([
    { target: 'reason', kind: 'suggest', cel: "'none'" },
    { target: 'country', kind: 'offered', option: 'DE', cel: 'consent == true' },
  ] as LogicRule[])('refuses a rule of kind $kind, at its kind', (rule) => {
    expect(refused(seven([rule]))).toEqual(['unmapped form.logic.rules[0].kind'])
  })

  // hasRole asks who is filling the form in (formancy.ai 0261), which no
  // Questionnaire knows: read as a comparison of answers, the item would
  // be shown to everyone or no one.
  test('refuses a visible rule that asks who is filling the form in, at its expression', () => {
    expect(refused(seven([{ target: 'reason', kind: 'visible', cel: 'hasRole("reviewer")' }]))).toEqual(['unmapped form.logic.rules[0].cel'])
  })
})
