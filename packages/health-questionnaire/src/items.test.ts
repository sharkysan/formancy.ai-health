import { isFhirNumber, writeJson } from '@formancy/health-core'
import { FIELD_TYPES, type FieldDef } from '@formancy/spec'
import { describe, expect, test } from 'vitest'
import { toQuestionnaire } from './questionnaire.js'
import { HOST, URL, exported, form, onlyItem, refused, ruled } from './test-support.js'

const option = (value: string, label: string) => ({ value, label })

/**
 * What writeJson writes of an item, with each number token as the string
 * `#` and its digits, so a test compares digits and never a double.
 */
const digits = (value: unknown): unknown => JSON.parse(writeJson(value as never).replace(/:(-?[0-9][0-9.eE+-]*)(?=[,}\]])/g, ':"#$1"'))

describe('each version 1 field type', () => {
  // Plan 8.1's rows, read against @formancy/spec 0.5.0, whose field types
  // 0.6.0's and 0.15.0's are: a field mapped to
  // the wrong item type collects a different answer -- a textarea as a
  // one-line string, a checkbox as a choice -- and the validator would
  // accept the resource all the same.
  test.each([
    [{ key: 'reason', type: 'text' }, 'string'],
    [{ key: 'history', type: 'textarea' }, 'text'],
    [{ key: 'weight', type: 'number' }, 'decimal'],
    [{ key: 'consent', type: 'checkbox' }, 'boolean'],
    [{ key: 'born', type: 'date' }, 'date'],
    [{ key: 'arrival', type: 'time' }, 'time'],
    [{ key: 'seen', type: 'datetime' }, 'dateTime'],
  ] as [FieldDef, string][])('%o is an item of type %s, its key the linkId', (field, type) => {
    expect(onlyItem(field)).toEqual({ linkId: field.key, type })
  })

  // A select and a radio are the same answer, one of the options, and only
  // look different; checkboxes are several of them, so the item repeats.
  test.each(['select', 'radio'] as const)('a %s is a choice of codings, each its value displayed as its label', (type) => {
    expect(onlyItem({ key: 'canton', type, label: 'Canton', options: [option('BE', 'Bern'), option('VS', 'Valais')] })).toEqual({
      linkId: 'canton',
      text: 'Canton',
      type: 'choice',
      answerOption: [
        { valueCoding: { system: `${URL}/canton`, code: 'BE', display: 'Bern' } },
        { valueCoding: { system: `${URL}/canton`, code: 'VS', display: 'Valais' } },
      ],
    })
  })

  test('checkboxes are a choice that repeats', () => {
    expect(onlyItem({ key: 'topics', type: 'selectboxes', options: [option('a', 'A')] })).toMatchObject({ type: 'choice', repeats: true })
  })

  // A hidden value travels with the answers and is shown to nobody: an
  // item a renderer would show asks somebody for a campaign code.
  test('a hidden field is a string item with the questionnaire-hidden extension', () => {
    expect(onlyItem({ key: 'campaign', type: 'hidden' })).toEqual({
      extension: [{ url: 'http://hl7.org/fhir/StructureDefinition/questionnaire-hidden', valueBoolean: true }],
      linkId: 'campaign',
      type: 'string',
    })
  })

  // A page is navigation in formancy and holds no answer of its own, but
  // it has a title and a skip rule can walk past it, so it is a group:
  // without SDC's `page` item control, which R4's code system lacks.
  test('a group, a page and a repeater are groups; a repeater repeats', () => {
    const child = { key: 'city', type: 'text' } as const
    expect(onlyItem({ key: 'address', type: 'group', fields: [child] })).toEqual({
      linkId: 'address',
      type: 'group',
      item: [{ linkId: 'city', type: 'string' }],
    })
    expect(onlyItem({ key: 'step', type: 'page', fields: [child] })).toEqual({ linkId: 'step', type: 'group', item: [{ linkId: 'city', type: 'string' }] })
    expect(onlyItem({ key: 'people', type: 'repeater', fields: [child] })).toEqual({
      linkId: 'people',
      type: 'group',
      repeats: true,
      item: [{ linkId: 'city', type: 'string' }],
    })
  })

  // A static text is something to read, and a display item is: as a
  // question it would ask for an answer formancy never collects.
  test('a static text is a display item, and needs its text', () => {
    expect(onlyItem({ key: 'notice', type: 'static', label: 'Read this first.' })).toEqual({ linkId: 'notice', text: 'Read this first.', type: 'display' })
    expect(refused(form([{ key: 'notice', type: 'static' }]))).toEqual(['missing form.model.fields[0].label'])
  })

  // A key is unique across the whole form, formancy's validator holds it,
  // and so linkIds are unique across the Questionnaire, as R4's que-2
  // asks, however deep a field is.
  test("every item's linkId is its field's key, nested ones included", () => {
    const questionnaire = exported(
      form([{ key: 'outer', type: 'group', fields: [{ key: 'inner', type: 'repeater', fields: [{ key: 'leaf', type: 'text' }] }] }]),
    )
    expect(writeJson(questionnaire)).toContain(
      '"linkId":"outer","type":"group","item":[{"linkId":"inner","type":"group","repeats":true,"item":[{"linkId":"leaf","type":"string"}]}]',
    )
  })
})

describe('the field types version 1 refuses', () => {
  // Plan 8.1: no item carries a drawn mark, an order of options, a
  // question asked of several rows or a formatted answer without loss,
  // and a file waits for its bounds. Each is refused at its type, never
  // dropped from the Questionnaire.
  test.each([
    [{ key: 'drawn', type: 'signature' }],
    [{ key: 'ranked', type: 'ranking', options: [option('a', 'A'), option('b', 'B')] }],
    [{ key: 'rated', type: 'matrix', options: [option('a', 'A'), option('b', 'B')], rows: [{ value: 'r', label: 'R' }] }],
    [{ key: 'letter', type: 'richtext' }],
    [{ key: 'scan', type: 'file' }],
  ] as [FieldDef][])('refuses %o at its type', (field) => {
    expect(refused(form([field]))).toEqual(['unmapped form.model.fields[0].type'])
  })

  // Read from @formancy/spec's own list at run time, not from plan 8.1 or
  // from the cases above: every type the released spec has is an item of
  // its key, or refused at its type and nowhere else. A type that came
  // back as neither -- exported with no item, or refused for something
  // other than what it is -- would be a field a Questionnaire drops
  // without a word. The five refused are exactly version 1's.
  test.each([...FIELD_TYPES])('%s, as the @formancy/spec it reads lists it, is one item or refused at its type', (type) => {
    const field: FieldDef = { key: 'only', type, label: 'Only' }
    if (['select', 'radio', 'selectboxes', 'ranking', 'matrix'].includes(type)) field.options = [option('a', 'A'), option('b', 'B')]
    if (type === 'matrix') field.rows = [{ value: 'r', label: 'R' }]
    if (['group', 'page', 'repeater'].includes(type)) field.fields = [{ key: 'inner', type: 'text' }]
    const result = toQuestionnaire(form([field]), HOST)
    if (result.ok) expect(result.questionnaire.item?.map((item) => item.linkId)).toEqual(['only'])
    else expect(result.refusals.map((refusal) => `${refusal.rule} ${refusal.path}`)).toEqual(['unmapped form.model.fields[0].type'])
    expect(result.ok).toBe(!['signature', 'ranking', 'matrix', 'richtext', 'file'].includes(type))
  })
})

describe('what a field says beside its type', () => {
  // formancy holds a required answer to its requirement; an item that did
  // not say so would let a renderer of the Questionnaire send none. A
  // repeater is required when it has a row, in both.
  test('required is required', () => {
    expect(onlyItem({ key: 'reason', type: 'text', required: true })).toEqual({ linkId: 'reason', type: 'string', required: true })
    expect(onlyItem({ key: 'rows', type: 'repeater', required: true, fields: [{ key: 'x', type: 'text' }] })).toMatchObject({ required: true, repeats: true })
  })

  // Where formancy's required means something R4's does not, it is
  // refused: a required checkbox is a consent gate only a tick satisfies,
  // and R4 takes false for an answer; formancy counts a group answered by
  // an object of empty fields, and R4 does not; a page and a static text
  // hold no answer to require.
  test.each([
    { key: 'agree', type: 'checkbox' },
    { key: 'notice', type: 'static', label: 'Read.' },
    { key: 'address', type: 'group', fields: [{ key: 'city', type: 'text' }] },
    { key: 'step', type: 'page', fields: [{ key: 'city', type: 'text' }] },
  ] as FieldDef[])('refuses a required $type', (field) => {
    expect(refused(form([{ ...field, required: true }]))).toEqual(['unmapped form.model.fields[0].required'])
  })

  // A length bound left out would accept answers formancy refuses.
  test('maxLength is maxLength, and minLength its extension', () => {
    expect(onlyItem({ key: 'reason', type: 'text', minLength: 2, maxLength: 80 })).toEqual({
      extension: [{ url: 'http://hl7.org/fhir/StructureDefinition/minLength', valueInteger: expect.anything() }],
      linkId: 'reason',
      type: 'string',
      maxLength: expect.anything(),
    })
    expect(digits(onlyItem({ key: 'reason', type: 'text', minLength: 2, maxLength: 80 }))).toMatchObject({
      extension: [{ valueInteger: '#2' }],
      maxLength: '#80',
    })
  })

  // A pattern is a JavaScript regular expression, a format and a mask are
  // formancy's own checks; SDC's regex extension is of no stated dialect,
  // so writing one would be a translation nobody checked. Refused, each
  // at its property, rather than left out to admit what formancy refuses.
  test.each(['pattern', 'format', 'mask'] as const)('refuses a text field with a %s', (property) => {
    const value = { pattern: '[0-9]+', format: 'email', mask: '999' }[property]
    expect(refused(form([{ key: 'reason', type: 'text', [property]: value }]))).toEqual([`unmapped form.model.fields[0].${property}`])
  })

  // A bound's digits are the double formancy compares with, written as
  // the shortest text that reads back as it; a whole one from its BigInt.
  test("min and max are minValue and maxValue of the item's own type", () => {
    expect(digits(onlyItem({ key: 'weight', type: 'number', min: 0.5, max: 300 }))).toMatchObject({
      extension: [
        { url: 'http://hl7.org/fhir/StructureDefinition/minValue', valueDecimal: '#0.5' },
        { url: 'http://hl7.org/fhir/StructureDefinition/maxValue', valueDecimal: '#300' },
      ],
      type: 'decimal',
    })
    expect(digits(onlyItem({ key: 'count', type: 'number', min: 0, max: 12, step: 1 }))).toMatchObject({
      extension: [{ valueInteger: '#0' }, { valueInteger: '#12' }],
      type: 'integer',
    })
    for (const extension of onlyItem({ key: 'weight', type: 'number', min: 0.5 }).extension ?? []) expect(isFhirNumber(extension.valueDecimal)).toBe(true)
  })

  // A formancy time names a minute and R4's has seconds: 08:00 is
  // 08:00:00 exactly. A date and a datetime are R4's forms already.
  test('earliest and latest are minValue and maxValue, a time with its seconds', () => {
    expect(onlyItem({ key: 'arrival', type: 'time', earliest: '08:00', latest: '17:30' }).extension).toEqual([
      { url: 'http://hl7.org/fhir/StructureDefinition/minValue', valueTime: '08:00:00' },
      { url: 'http://hl7.org/fhir/StructureDefinition/maxValue', valueTime: '17:30:00' },
    ])
    expect(onlyItem({ key: 'born', type: 'date', earliest: '1900-01-01' }).extension).toEqual([
      { url: 'http://hl7.org/fhir/StructureDefinition/minValue', valueDate: '1900-01-01' },
    ])
    expect(onlyItem({ key: 'seen', type: 'datetime', latest: '2026-10-17T08:00:00Z' }).extension).toEqual([
      { url: 'http://hl7.org/fhir/StructureDefinition/maxValue', valueDateTime: '2026-10-17T08:00:00Z' },
    ])
  })

  // R4 allows questionnaire-minOccurs only on a required item, and the
  // validator refuses it elsewhere; formancy's minItems on an optional
  // field would then be dropped, so it is refused instead.
  test('maxItems is maxOccurs, and minItems minOccurs on a required item, refused on another', () => {
    const topics: FieldDef = { key: 'topics', type: 'selectboxes', options: [option('a', 'A'), option('b', 'B')], required: true, minItems: 1, maxItems: 2 }
    expect(digits(onlyItem(topics))).toMatchObject({
      extension: [
        { url: 'http://hl7.org/fhir/StructureDefinition/questionnaire-minOccurs', valueInteger: '#1' },
        { url: 'http://hl7.org/fhir/StructureDefinition/questionnaire-maxOccurs', valueInteger: '#2' },
      ],
      required: true,
      repeats: true,
    })
    expect(refused(form([{ ...topics, required: false }]))).toEqual(['unmapped form.model.fields[0].minItems'])
    expect(onlyItem({ ...topics, required: false, minItems: 0 }).extension).toHaveLength(1)
  })

  // The HL7 validator counts a repeating group's minOccurs against the
  // answers of each repetition, which a group never has: a response with
  // two rows of a group with minOccurs 1 is refused twice,
  // QUESTIONNAIRE_QR_ITEM_MIN_OCCURS, "this has 0 answers" (measured 17
  // October 2026 with 7.0.2, 0007). Written, no response to the
  // Questionnaire would validate. A minimum of one on a required repeater
  // is what required already says of a repeating group, and is not
  // written again; a minimum above one is refused.
  test("a repeater's minItems of one is its required, and one above refused", () => {
    const rows: FieldDef = { key: 'rows', type: 'repeater', required: true, minItems: 1, maxItems: 5, fields: [{ key: 'x', type: 'text' }] }
    expect(digits(onlyItem(rows))).toMatchObject({
      extension: [{ url: 'http://hl7.org/fhir/StructureDefinition/questionnaire-maxOccurs', valueInteger: '#5' }],
      required: true,
      repeats: true,
    })
    expect(refused(form([{ ...rows, minItems: 2 }]))).toEqual(['unmapped form.model.fields[0].minItems'])
  })

  // A choice of nothing says nothing, and is no list of answers.
  test('refuses a choice that offers none', () => {
    expect(refused(form([{ key: 'clinic', type: 'select' }]))).toEqual(['unmapped form.model.fields[0].options'])
  })

  // An option's value becomes a code, and R4's code has no leading or
  // doubled whitespace; formancy's value is any text.
  test('refuses an option whose value is no FHIR code, at that value', () => {
    expect(refused(form([{ key: 'clinic', type: 'radio', options: [option('ok', 'Ok'), option(' padded', 'Padded')] }]))).toEqual([
      'grammar form.model.fields[0].options[1].value',
    ])
  })

  // R4's que-1 refuses a group with no item; an empty group in formancy
  // holds nothing, and exported it would fail the validator.
  test('refuses a container that holds no field', () => {
    expect(refused(form([{ key: 'address', type: 'group', fields: [] }]))).toEqual(['unmapped form.model.fields[0].fields'])
    expect(refused(form([{ key: 'people', type: 'repeater' }]))).toEqual(['unmapped form.model.fields[0].fields'])
  })

  // Presentation: how a field looks, not what it collects. Carried, a
  // widget would be a promise about a renderer the Questionnaire cannot
  // keep; its absence changes no answer.
  test("does not carry a widget, a datagrid's columns or a repeater's button labels", () => {
    expect(onlyItem({ key: 'agree', type: 'checkbox', widget: 'toggle' })).toEqual({ linkId: 'agree', type: 'boolean' })
    expect(
      onlyItem({
        key: 'rows',
        type: 'repeater',
        widget: 'datagrid',
        columns: [{ field: 'x' }],
        addLabel: 'Add',
        removeLabel: 'Remove',
        fields: [{ key: 'x', type: 'text' }],
      }),
    ).toEqual({
      linkId: 'rows',
      type: 'group',
      repeats: true,
      item: [{ linkId: 'x', type: 'string' }],
    })
  })
})

describe('a number field', () => {
  // A step of one counted from a whole minimum admits only whole numbers,
  // which is R4's integer; without a step, any number, which is decimal.
  test('is an integer with a step of one from a whole minimum, a decimal without a step', () => {
    expect(onlyItem({ key: 'count', type: 'number', step: 1 }).type).toBe('integer')
    expect(onlyItem({ key: 'count', type: 'number', step: 1, min: -3 }).type).toBe('integer')
    expect(onlyItem({ key: 'weight', type: 'number' }).type).toBe('decimal')
  })

  // A step of five from two admits 2, 7, 12: no SDC element says that,
  // and an integer item would admit 3. A step of one from a half admits
  // 0.5, 1.5: no integer at all.
  test.each([{ step: 5, min: 2 }, { step: 0.5 }, { step: 1, min: 0.5 }])('refuses %o at its step', (bounds) => {
    expect(refused(form([{ key: 'score', type: 'number', ...bounds }]))).toEqual(['unmapped form.model.fields[0].step'])
  })

  // R4's integer is 32 bits. A bound past it is refused, never wrapped:
  // 2147483648 written as an integer would be read as -2147483648 by a
  // receiver that wraps, and as nothing by one that refuses.
  test('refuses a bound of an integer item past 32 bits, at the bound', () => {
    expect(refused(form([{ key: 'count', type: 'number', step: 1, max: 2147483648 }]))).toEqual(['range form.model.fields[0].max'])
    expect(refused(form([{ key: 'count', type: 'number', step: 1, min: -2147483649 }]))).toEqual(['range form.model.fields[0].min'])
    expect(digits(onlyItem({ key: 'count', type: 'number', step: 1, min: -2147483648, max: 2147483647 }))).toMatchObject({
      extension: [{ valueInteger: '#-2147483648' }, { valueInteger: '#2147483647' }],
    })
  })

  // A maximum that is not whole on an integer item has no integer to be.
  test('refuses a bound of an integer item that is not whole', () => {
    expect(refused(form([{ key: 'count', type: 'number', step: 1, max: 10.5 }]))).toEqual(['grammar form.model.fields[0].max'])
  })
})

describe('a computed field', () => {
  // A computed value is captured, never calculated by the Questionnaire:
  // an SDC calculatedExpression would be formancy's CEL translated into
  // FHIRPath, and a calculated item is where clinical logic starts.
  test('is read-only, with no expression anywhere', () => {
    const questionnaire = exported(ruled([{ key: 'total', type: 'number' }], [{ target: 'total', kind: 'computed', cel: '1 + 1' }]))
    expect(questionnaire.item).toEqual([{ linkId: 'total', type: 'decimal', readOnly: true }])
    expect(writeJson(questionnaire)).not.toMatch(/[Ee]xpression|fhirpath|1 \+ 1/)
  })

  // A rule inside a repeater runs once per row; read-only holds for each.
  test('inside a repeater is read-only too', () => {
    const rows: FieldDef = { key: 'rows', type: 'repeater', fields: [{ key: 'line_total', type: 'number' }] }
    expect(exported(ruled([rows], [{ target: 'rows[].line_total', kind: 'computed', cel: 'item.line_total' }])).item?.[0]?.item).toEqual([
      { linkId: 'line_total', type: 'decimal', readOnly: true },
    ])
  })

  // A static text holds no value to compute, and a container none of its own.
  test('refuses a computed rule on what holds no answer', () => {
    expect(
      refused(
        ruled([{ key: 'address', type: 'group', fields: [{ key: 'city', type: 'text' }] }], [{ target: 'address', kind: 'computed', cel: "{'city': 'x'}" }]),
      ),
    ).toEqual(['unmapped form.logic.rules[0].target'])
  })

  // formancy computed a field while a visible rule hid it: on
  // @formancy/core 0.5.0 a name typed after the rule hid the field put its
  // computed value in the submission, inside a hidden group too, and the
  // field showed none (measured in review, 17 October 2026, and again on
  // 0.6.0, 19 October 2026). R4 gives a disabled item no answer, so every
  // such submission would be refused, `disabled`, though formancy made
  // it: refused here, as clearOnHide off is, where an author can act on
  // it. 0.15.0 computes none into a hidden field (measured 20 December
  // 2026); the refusal stands until a decision maps the rule (0020). A
  // page a skip rule walks past keeps every value in formancy's engine,
  // and the response leaves all of them out.
  test('refuses a computed rule on a field a visible rule can hide, and not on a skipped page', () => {
    const fields: FieldDef[] = [
      { key: 'consent', type: 'checkbox' },
      { key: 'given', type: 'text' },
      { key: 'shown_name', type: 'text' },
      { key: 'box', type: 'group', fields: [{ key: 'inner', type: 'text' }] },
    ]
    const shownName = { target: 'shown_name', kind: 'computed', cel: "given + '!'" } as const
    expect(refused(ruled(fields, [shownName, { target: 'shown_name', kind: 'visible', cel: 'consent == true' }]))).toEqual([
      'unmapped form.logic.rules[0].target',
    ])
    expect(
      refused(
        ruled(fields, [
          { target: 'box', kind: 'visible', cel: 'consent == true' },
          { target: 'box.inner', kind: 'computed', cel: 'given' },
        ]),
      ),
    ).toEqual(['unmapped form.logic.rules[1].target'])
    const rows: FieldDef = { key: 'rows', type: 'repeater', fields: [{ key: 'line_total', type: 'number' }] }
    expect(
      refused(
        ruled(
          [fields[0] as FieldDef, rows],
          [
            { target: 'rows[].line_total', kind: 'computed', cel: 'item.line_total' },
            { target: 'rows', kind: 'visible', cel: 'consent == true' },
          ],
        ),
      ),
    ).toEqual(['unmapped form.logic.rules[0].target'])
    const page: FieldDef = { key: 'step', type: 'page', fields: [{ key: 'total', type: 'number' }] }
    const skipped = exported(
      ruled(
        [fields[0] as FieldDef, page],
        [
          { target: 'total', kind: 'computed', cel: '1 + 1' },
          { target: 'step', kind: 'skip', cel: 'consent == true' },
        ],
      ),
    )
    expect(skipped.item?.[1]?.item).toEqual([{ linkId: 'total', type: 'decimal', readOnly: true }])
  })
})

describe('what spec versions 5 to 7 add to a field and an option', () => {
  /** The one item of a version 7 form whose one field is `field`. */
  const sevenItem = (field: FieldDef) => exported(form([field], { specVersion: '7' })).item?.[0]

  // A list narrowed by other answers is said in SDC by an expression
  // alone -- answerExpression, optionRestriction -- and 0006 writes none:
  // the whole value set beside it would offer what formancy does not
  // (0028). The answers a source is told are refused, by name.
  test('refuses the answers a source of options reads, beside the source', () => {
    expect(
      refused(
        form(
          [
            { key: 'clinic', type: 'select', label: 'Clinic', optionsSource: 'clinics', optionsReads: ['canton'] },
            { key: 'canton', type: 'text' },
          ],
          { specVersion: '7' },
        ),
      ),
    ).toEqual(['unmapped form.model.fields[0].optionsReads'])
  })

  // Presentation, in formancy's own words: the order options are shown
  // in, an option that keeps its place, a number's grouping and the
  // places it is shown with -- "never what is stored" -- and the purpose
  // a browser fills the box for. Their absence changes no answer, as a
  // widget's does not, so the item is the one written without them.
  test('does not carry a shuffle, a kept place, grouping, decimals or an autocomplete purpose', () => {
    const topics: FieldDef = { key: 'topics', type: 'selectboxes', label: 'Topics', options: [option('a', 'A'), option('b', 'B')] }
    expect(sevenItem({ ...topics, shuffle: true, options: [option('a', 'A'), { ...option('b', 'B'), keepPlace: true }] })).toEqual(onlyItem(topics))
    const weight: FieldDef = { key: 'weight', type: 'number', label: 'Weight' }
    expect(sevenItem({ ...weight, grouping: true, decimals: 2 })).toEqual(onlyItem(weight))
    const given: FieldDef = { key: 'given', type: 'text', label: 'Given name' }
    expect(sevenItem({ ...given, autocomplete: 'given-name' })).toEqual(onlyItem(given))
  })
})

describe("a field's help text", () => {
  /** The item control R4 calls help, as the item that carries a help text claims it. */
  const HELP = {
    url: 'http://hl7.org/fhir/StructureDefinition/questionnaire-itemControl',
    valueCodeableConcept: { coding: [{ system: 'http://hl7.org/fhir/questionnaire-item-control', code: 'help' }] },
  }
  const seven = (fields: FieldDef[], more = {}) => form(fields, { specVersion: '7', ...more })

  // formancy's description is help text under the question, read out
  // after the control's name rather than as part of it (formancy.ai 0194).
  // R4 says help for a question, a group or the whole questionnaire as a
  // display item nested in what it explains, with the item control
  // `help`. Written as the question's own text it would become part of
  // its name; as a display item beside it, a text of its own that
  // explains nothing. Its linkId is the key and `.help`, which no key can
  // be, since a key holds no dot (0023).
  test('is a display item under its question, claiming the help item control', () => {
    const reason: FieldDef = { key: 'reason', type: 'text', label: 'Reason', description: 'Why you come' }
    expect(exported(seven([reason])).item).toEqual([
      { linkId: 'reason', text: 'Reason', type: 'string', item: [{ extension: [HELP], linkId: 'reason.help', text: 'Why you come', type: 'display' }] },
    ])
  })

  // On a group, a page or a repeater formancy's description explains the
  // whole set: R4's help item for a group stands in it, first, before the
  // fields it explains, and they keep their order.
  test.each(['group', 'page', 'repeater'] as const)('stands first in a %s, before its fields', (type) => {
    const address: FieldDef = { key: 'address', type, label: 'Address', description: 'Where you live', fields: [{ key: 'city', type: 'text' }] }
    expect(exported(seven([address])).item?.[0]?.item).toEqual([
      { extension: [HELP], linkId: 'address.help', text: 'Where you live', type: 'display' },
      { linkId: 'city', type: 'string' },
    ])
  })

  // A help text is a text a person reads, translated as a label is: each
  // language asked for is written beside it, and one the catalogue lacks
  // it in refuses the form at it, never filled from the default language.
  test('is translated into each language asked for, and refused where one is missing', () => {
    const reason: FieldDef = { key: 'reason', type: 'text', label: { $t: 'l' }, description: { $t: 'd' } }
    const i18n = (fr: Record<string, string>) => ({ i18n: { defaultLocale: 'de-CH', messages: { 'de-CH': { l: 'Grund', d: 'Warum' }, fr } } })
    const help = exported(seven([reason], i18n({ l: 'Motif', d: 'Pourquoi' })), { ...HOST, languages: ['fr'] }).item?.[0]?.item?.[0]
    expect(help?.text).toBe('Warum')
    expect(help?._text).toEqual({
      extension: [
        {
          url: 'http://hl7.org/fhir/StructureDefinition/translation',
          extension: [
            { url: 'lang', valueCode: 'fr' },
            { url: 'content', valueString: 'Pourquoi' },
          ],
        },
      ],
    })
    expect(refused(seven([reason], i18n({ l: 'Motif' })), { ...HOST, languages: ['fr'] })).toEqual(['missing form.model.fields[0].description (fr)'])
  })

  // R4's que-1: a display item holds no item, so a static text's help
  // has nowhere to stand, and is refused rather than dropped.
  test('is refused on a static text, which holds no item', () => {
    expect(refused(seven([{ key: 'notice', type: 'static', label: 'Read this', description: 'Please' }]))).toEqual([
      'unmapped form.model.fields[0].description',
    ])
  })
})

describe("a field's example answer", () => {
  const ENTRY_FORMAT = 'http://hl7.org/fhir/StructureDefinition/entryFormat'
  const seven = (fields: FieldDef[], more = {}) => form(fields, { specVersion: '7', ...more })

  // formancy's placeholder is "an example of the answer, shown in the
  // empty box until somebody types", on a text, a long text and a number
  // (formancy.ai 0196); R4's entryFormat is "in most UIs ... the
  // placeholder (or 'ghost') text placed directly inside the edit
  // controls". Left out, a renderer would show an empty box where the form
  // shows how to answer (0024).
  test.each(['text', 'textarea', 'number'] as const)('is the entryFormat extension of a %s', (type) => {
    expect(exported(seven([{ key: 'answer', type, label: 'Answer', placeholder: 'For example 12' }])).item?.[0]?.extension).toEqual([
      { url: ENTRY_FORMAT, valueString: 'For example 12' },
    ])
  })

  // An example is never an answer: written as one -- an `initial` -- it
  // would be submitted by a person who typed nothing, which formancy's
  // empty box never is. It stands after the bounds the item has.
  test('stands beside the bounds, and is no answer the item starts with', () => {
    const item = exported(seven([{ key: 'weight', type: 'number', label: 'Weight', min: 1, max: 300, placeholder: '70.5' }])).item?.[0]
    expect(item?.extension?.map((extension) => extension.url)).toEqual([
      'http://hl7.org/fhir/StructureDefinition/minValue',
      'http://hl7.org/fhir/StructureDefinition/maxValue',
      ENTRY_FORMAT,
    ])
    expect(Object.keys(item ?? {})).not.toContain('initial')
  })

  // An example is a text a person reads, translated as a label is: each
  // language asked for stands on the extension's value, and one the
  // catalogue lacks it in refuses the form at it, never filled from the
  // default language.
  test('is translated into each language asked for, and refused where one is missing', () => {
    const reason: FieldDef = { key: 'reason', type: 'text', label: { $t: 'l' }, placeholder: { $t: 'p' } }
    const i18n = (fr: Record<string, string>) => ({ i18n: { defaultLocale: 'de-CH', messages: { 'de-CH': { l: 'Grund', p: 'z. B. Husten' }, fr } } })
    expect(exported(seven([reason], i18n({ l: 'Motif', p: 'p. ex. toux' })), { ...HOST, languages: ['fr'] }).item?.[0]?.extension).toEqual([
      {
        url: ENTRY_FORMAT,
        valueString: 'z. B. Husten',
        _valueString: {
          extension: [
            {
              url: 'http://hl7.org/fhir/StructureDefinition/translation',
              extension: [
                { url: 'lang', valueCode: 'fr' },
                { url: 'content', valueString: 'p. ex. toux' },
              ],
            },
          ],
        },
      },
    ])
    expect(refused(seven([reason], i18n({ l: 'Motif' })), { ...HOST, languages: ['fr'] })).toEqual(['missing form.model.fields[0].placeholder (fr)'])
  })
})

describe("a field's default", () => {
  const seven = (fields: FieldDef[], more = {}) => form(fields, { specVersion: '7', ...more })
  /** The item of a version 7 form whose one field is `field`. */
  const only = (field: FieldDef) => exported(seven([field])).item?.[0]

  // formancy's default is "the answer this field starts with in a new
  // form ... submitted unless somebody changes it" (formancy.ai 0197); R4's
  // initial is a value "pre-populated in the answer when initially
  // rendering the questionnaire". Each is written as the answers' export
  // writes that answer (answers.ts), of the item's own type: a time with
  // its seconds, a whole number an integer, a tick box's false an answer
  // (0025). Left out, the Questionnaire would start empty a box the form
  // starts filled, and a person would submit nothing where formancy
  // submits the default.
  test.each([
    ['a text', { key: 'f', type: 'text', default: 'CH' }, '[{"valueString":"CH"}]'],
    ['a long text', { key: 'f', type: 'textarea', default: 'none' }, '[{"valueString":"none"}]'],
    ['a hidden field', { key: 'f', type: 'hidden', default: 'spring' }, '[{"valueString":"spring"}]'],
    ['a whole number', { key: 'f', type: 'number', step: 1, min: 0, default: 2 }, '[{"valueInteger":2}]'],
    ['a decimal', { key: 'f', type: 'number', default: 70.5 }, '[{"valueDecimal":70.5}]'],
    ['a tick box', { key: 'f', type: 'checkbox', default: false }, '[{"valueBoolean":false}]'],
    ['a date', { key: 'f', type: 'date', default: '2026-01-01' }, '[{"valueDate":"2026-01-01"}]'],
    ['a time', { key: 'f', type: 'time', default: '07:30' }, '[{"valueTime":"07:30:00"}]'],
    ['a date and time', { key: 'f', type: 'datetime', default: '2026-01-01T10:00:00Z' }, '[{"valueDateTime":"2026-01-01T10:00:00Z"}]'],
  ] as [string, FieldDef, string][])('is the initial value of %s', (_, field, initial) => {
    expect(writeJson(only(field)?.initial as never)).toBe(initial)
  })

  // R4's que-11: an item with answerOption has no initial[x]. A choice's
  // default is its option selected at the start, and a list of ticks'
  // each option it starts ticked.
  test("selects a choice's default option at the start, and a list of ticks' each", () => {
    const options = [option('a', 'A'), option('b', 'B'), option('c', 'C')]
    const radio = only({ key: 'f', type: 'radio', options, default: 'b' })
    expect(radio?.initial).toBeUndefined()
    expect(radio?.answerOption?.map((each) => each.initialSelected ?? false)).toEqual([false, true, false])
    const ticks = only({ key: 'f', type: 'selectboxes', options, default: ['a', 'c'] })
    expect(ticks?.answerOption?.map((each) => each.initialSelected ?? false)).toEqual([true, false, true])
    expect(Object.keys(ticks?.answerOption?.[0] ?? {})).toEqual(['valueCoding', 'initialSelected'])
  })

  // R4 orders an item's elements: maxLength, answerOption, initial, item.
  // Written in another order, the bytes would differ from what writeJson
  // writes of R4's own order, and the corpus's byte-for-byte checks with
  // them.
  test('stands after maxLength and before the help item', () => {
    expect(Object.keys(only({ key: 'f', type: 'text', maxLength: 5, description: 'Help', default: 'CH' }) ?? {})).toEqual([
      'linkId',
      'type',
      'maxLength',
      'initial',
      'item',
    ])
  })

  // formancy's spec reads a default's shape and no more: one that is no
  // option, past a bound or a day the calendar lacks is valid there, and
  // formancy's engine refuses to open the form (formancy.ai 0197). Here it
  // is refused as the same value in an answer is, at the default.
  test('is refused where the same answer would be, at it', () => {
    expect(
      refused(
        seven([
          { key: 'a', type: 'radio', options: [option('a', 'A')], default: 'z' },
          { key: 'b', type: 'number', min: 1, max: 5, default: 9 },
          { key: 'c', type: 'date', default: '2026-02-30' },
          { key: 'd', type: 'text', maxLength: 2, default: 'long' },
        ]),
      ),
    ).toEqual([
      'option form.model.fields[0].default',
      'bound form.model.fields[1].default',
      'calendar form.model.fields[2].default',
      'bound form.model.fields[3].default',
    ])
  })

  // A computed field's value is the engine's, which would overwrite its
  // default unseen, and formancy's engine refuses the form (formancy.ai
  // 0181, 0197); a read-only item starting with it would show what
  // formancy never does.
  test('is refused on a computed field', () => {
    expect(
      refused(
        seven(
          [
            { key: 'given', type: 'text' },
            { key: 'full', type: 'text', default: 'x' },
          ],
          { logic: { rules: [{ target: 'full', kind: 'computed', cel: 'given' }] } },
        ),
      ),
    ).toEqual(['unmapped form.model.fields[1].default'])
  })

  // formancy holds a text of nothing but whitespace as no answer
  // (`unanswered`), so a default of one starts the field with none, and
  // the item starts with no value.
  test('of nothing but whitespace starts the item with none', () => {
    expect(only({ key: 'f', type: 'text', default: '   ' })).not.toHaveProperty('initial')
  })
})

describe('an option chosen alone', () => {
  const OPTION_EXCLUSIVE = 'http://hl7.org/fhir/StructureDefinition/questionnaire-optionExclusive'
  /** A list of ticks of a version 7 form whose option `none` is chosen alone, and whose other options are `more`. */
  const ticks = (more: Partial<FieldDef> = {}, exclusive: boolean = true): FieldDef => ({
    key: 'topics',
    type: 'selectboxes',
    label: 'Topics',
    options: [option('a', 'A'), option('b', 'B'), { ...option('none', 'None'), exclusive }],
    ...more,
  })
  const seven = (field: FieldDef) => form([field], { specVersion: '7' })

  // formancy's exclusive option is "chosen alone or not at all"
  // (formancy.ai 0199); R4's questionnaire-optionExclusive says of an
  // answerOption that "if this answerOption is selected, no other possible
  // answers may be selected, even if the item is a repeating question".
  // Left out, the item would take the option beside any other, an answer
  // formancy's engine refuses (0026).
  test("is R4's optionExclusive on its option, before the option's coding", () => {
    const options = exported(seven(ticks())).item?.[0]?.answerOption
    expect(options?.map((each) => each.extension ?? [])).toEqual([[], [], [{ url: OPTION_EXCLUSIVE, valueBoolean: true }]])
    expect(Object.keys(options?.[2] ?? {})).toEqual(['extension', 'valueCoding'])
  })

  // Every option may be chosen beside another unless it says otherwise;
  // false is what an option without the extension says already, and the
  // Questionnaire is the one of the form that does not say it.
  test('of false is an option like any other', () => {
    expect(exported(seven(ticks({}, false)))).toEqual(exported(seven({ ...ticks(), options: [option('a', 'A'), option('b', 'B'), option('none', 'None')] })))
  })

  // A default is written as the answer it is (0025): a list of ticks that
  // starts with the option chosen alone beside another starts where
  // formancy's engine refuses to, and is refused at the default.
  test('beside another in a default is refused at the default', () => {
    expect(refused(seven(ticks({ default: ['a', 'none'] })))).toEqual(['option form.model.fields[0].default'])
    expect(exported(seven(ticks({ default: ['none'] }))).item?.[0]?.answerOption?.map((each) => each.initialSelected ?? false)).toEqual([false, false, true])
  })
})

describe("a time's or an instant's precision", () => {
  const seven = (field: FieldDef) => form([field], { specVersion: '7' })
  /** The item of a version 7 form whose one field is `field`. */
  const only = (field: FieldDef) => exported(seven(field)).item?.[0]

  // formancy's precision is how many digits follow the seconds, every
  // answer at that one width (formancy.ai 0238). R4's time admits a
  // fraction in its grammar, and validator 7.0.2 refuses every time that
  // has one, "is not a valid time", at one digit and at nine (measured):
  // no time item the gate accepts takes such an answer (0027).
  test.each([1, 3, 9])('of %i digits on a time is refused, at it', (precision) => {
    expect(refused(seven({ key: 'arrival', type: 'time', precision }))).toEqual(['unmapped form.model.fields[0].precision'])
  })

  // A bound is at the field's width (formancy's bounds.width). Read as a
  // field without a precision reads it, a time's seconds would not be its
  // shape, and an instant's fraction would lose the digits it has.
  test('bounds a time to the second, and an instant to its fraction, as written', () => {
    const minValue = 'http://hl7.org/fhir/StructureDefinition/minValue'
    const time = only({ key: 'arrival', type: 'time', precision: 0, earliest: '07:00:30', latest: '18:30:00' })
    expect(writeJson(time?.extension as never)).toBe(
      `[{"url":"${minValue}","valueTime":"07:00:30"},{"url":"http://hl7.org/fhir/StructureDefinition/maxValue","valueTime":"18:30:00"}]`,
    )
    const instant = only({ key: 'seen', type: 'datetime', precision: 3, earliest: '2026-01-01T00:00:00.120Z' })
    expect(writeJson(instant?.extension as never)).toBe(`[{"url":"${minValue}","valueDateTime":"2026-01-01T00:00:00.120Z"}]`)
  })

  // A default is the answer it is (0025): at another width it is one
  // formancy's engine refuses, and formancy's validator lets through
  // (measured on @formancy/spec 0.15.0).
  test('starts the item at its width, and refuses a default of another', () => {
    expect(writeJson(only({ key: 'arrival', type: 'time', precision: 0, default: '08:00:15' })?.initial as never)).toBe('[{"valueTime":"08:00:15"}]')
    expect(refused(seven({ key: 'arrival', type: 'time', precision: 0, default: '08:00' }))).toEqual(['grammar form.model.fields[0].default'])
    expect(refused(seven({ key: 'seen', type: 'datetime', precision: 3, default: '2026-01-01T08:00:00Z' }))).toEqual(['grammar form.model.fields[0].default'])
  })

  // R4 has no element for a width that the validator reads -- its regex
  // extension, deprecated, is read on a text answer alone (measured) --
  // and a field without a precision states none of its own either.
  test('writes nothing of the width on the item', () => {
    expect(only({ key: 'seen', type: 'datetime', precision: 6 })).toEqual(only({ key: 'seen', type: 'datetime' }))
    expect(only({ key: 'arrival', type: 'time', precision: 0 })).toEqual(only({ key: 'arrival', type: 'time' }))
  })
})

describe('options from a source', () => {
  const VALUE_SET = 'https://forms.synthetic.invalid/ValueSet/clinics'
  const SYSTEM = 'https://forms.synthetic.invalid/CodeSystem/clinics'
  const clinic: FieldDef = { key: 'clinic', type: 'select', optionsSource: 'clinics' }

  // formancy's source is a name the deployment resolves, never an address
  // (formancy.ai 0077), and its options are not in the form. R4 names a
  // list of answers the Questionnaire does not hold by answerValueSet, a
  // canonical: here the source's name under the host's base, as the
  // Questionnaire's url is, an identifier nothing fetches (0028). Left
  // out, the item would be a choice of nothing.
  test('is answerValueSet, a value set named under the host’s base, in R4’s place', () => {
    const one = onlyItem(clinic)
    expect(one).toEqual({ linkId: 'clinic', type: 'choice', answerValueSet: VALUE_SET })
    expect(onlyItem({ ...clinic, key: 'clinics', type: 'selectboxes' })).toEqual({
      linkId: 'clinics',
      type: 'choice',
      repeats: true,
      answerValueSet: VALUE_SET,
    })
    expect(Object.keys(exported(form([{ ...clinic, label: 'Clinic', required: true }])).item?.[0] ?? {})).toEqual([
      'linkId',
      'text',
      'type',
      'required',
      'answerValueSet',
    ])
  })

  // A default is the answer it is (0025): a coding of the source's code
  // system, which R4's que-11 allows as initial on an item with no
  // answerOption. A value that is no R4 code is refused at the default.
  test('starts with its default as a coding of the source’s code system, after answerValueSet', () => {
    const one = exported(form([{ ...clinic, default: 'VS' }], { specVersion: '7' })).item?.[0]
    expect(writeJson(one?.initial as never)).toBe(`[{"valueCoding":{"system":"${SYSTEM}","code":"VS"}}]`)
    expect(Object.keys(one ?? {})).toEqual(['linkId', 'type', 'answerValueSet', 'initial'])
    expect(refused(form([{ ...clinic, default: ' VS' }], { specVersion: '7' }))).toEqual(['grammar form.model.fields[0].default'])
  })
})
