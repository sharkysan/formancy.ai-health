import { writeJson, type FhirJson } from '@formancy/health-core'
import type { FieldDef } from '@formancy/spec'
import { describe, expect, test } from 'vitest'
import type { ObservationDefinition } from './observations.js'
import { exported, form, HOST, onlyItem, refused } from './test-support.js'

/**
 * What the host says of a field that is an observation, as SDC's
 * observation-based extraction reads it off the Questionnaire (0043): the
 * code, the unit, the category and the mark that it is to be extracted.
 * That the guide's own profile accepts it is the validator gate's.
 */
const WEIGHT: ObservationDefinition = {
  code: [{ system: 'https://codes.synthetic.invalid', code: 'weight', display: 'Weight' }],
  category: 'vital-signs',
  unit: { code: 'kg', text: 'kilogram' },
}
const weight: FieldDef = { key: 'weight', type: 'number', label: 'Weight in kilograms', min: 1 }
const having = (observations: Readonly<Record<string, unknown>>) => ({ ...HOST, observations: observations as Readonly<Record<string, ObservationDefinition>> })
const json = (value: unknown): unknown => JSON.parse(writeJson(value as FhirJson))

describe('a field the host says is an observation', () => {
  // A receiver that extracts by itself reads all of it here: a code without
  // the mark is metadata, and a number without its unit is no measurement.
  test('has its code, its unit, its category and the mark on its item, beside what the field says', () => {
    expect(json(onlyItem(weight, having({ weight: WEIGHT })))).toEqual({
      extension: [
        { url: 'http://hl7.org/fhir/StructureDefinition/minValue', valueDecimal: 1 },
        {
          url: 'http://hl7.org/fhir/StructureDefinition/questionnaire-unit',
          valueCoding: { system: 'http://unitsofmeasure.org', code: 'kg', display: 'kilogram' },
        },
        { url: 'http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-observationExtract', valueBoolean: true },
        {
          url: 'http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-observation-extract-category',
          valueCodeableConcept: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'vital-signs' }] },
        },
      ],
      linkId: 'weight',
      code: [{ system: 'https://codes.synthetic.invalid', code: 'weight', display: 'Weight' }],
      text: 'Weight in kilograms',
      type: 'decimal',
    })
  })

  // The profile of the mechanism is claimed where it is used, so that a
  // receiver knows, and nowhere else: a claim is what the gate holds.
  test('makes its Questionnaire claim SDC’s profile of this extraction, which one without does not', () => {
    const claims = (observations: Readonly<Record<string, unknown>>) => exported(form([weight]), having(observations)).meta.profile
    expect(claims({ weight: WEIGHT })).toEqual([
      'http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire|4.0.0',
      'http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-extr-obsn|4.0.0',
    ])
    expect(exported(form([weight])).meta.profile).toEqual(['http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire|4.0.0'])
  })

  // One thing under two systems' codes, LOINC's and the host's own: with one
  // of them left out, a receiver that knows only the other files nothing.
  test('has each of its codings, in the order the host gives them', () => {
    const code = [
      { system: 'https://codes.synthetic.invalid', code: 'weight', display: 'Weight' },
      { system: 'https://other.synthetic.invalid', code: 'w-1' },
    ]
    expect(json(onlyItem(weight, having({ weight: { ...WEIGHT, code } })))).toMatchObject({ code })
  })

  // Only the field named: a mark on another would extract what nobody asked for.
  test('changes no other item, and is found in a group and on a page', () => {
    const note: FieldDef = { key: 'note', type: 'text', label: 'Note' }
    const inside: FieldDef = { key: 'body', type: 'group', label: 'Body', fields: [weight, note] }
    const page: FieldDef = { key: 'first', type: 'page', label: 'First', fields: [inside] }
    const items = exported(form([page]), having({ weight: WEIGHT })).item?.[0]?.item?.[0]?.item
    expect(items?.map((item) => [item.linkId, item.code !== undefined, item.extension?.length ?? 0])).toEqual([
      ['weight', true, 4],
      ['note', false, 0],
    ])
  })
})

/** A blood pressure as R4's profile has it: two numbers of one measurement, neither of which is one alone. */
const MMHG = { code: 'mm[Hg]', text: 'mmHg' }
const coded = (code: string) => [{ system: 'https://codes.synthetic.invalid', code }]
const PRESSURE: ObservationDefinition = {
  code: coded('pressure'),
  category: 'vital-signs',
  components: { systolic: { code: coded('systolic'), unit: MMHG }, diastolic: { code: coded('diastolic'), unit: MMHG } },
}
const systolic: FieldDef = { key: 'systolic', type: 'number', label: 'Systolic', step: 1 }
const diastolic: FieldDef = { key: 'diastolic', type: 'number', label: 'Diastolic', step: 1 }
const pressure: FieldDef = { key: 'pressure', type: 'group', label: 'Blood pressure', fields: [systolic, diastolic] }

describe('a group the host says is one observation with components', () => {
  // SDC: a group's code may be "the Observation.code of an Observation with
  // no value but with multiple Observation.component elements", and which of
  // the two its children are is "conveyed using the code value found in the
  // observationExtract extension": true on them would ask a receiver for
  // two measurements of half a blood pressure each.
  test('has its code, its category and the mark, and its fields are marked as its components', () => {
    const extract = 'http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-observationExtract'
    const item = json(onlyItem(pressure, having({ pressure: PRESSURE }))) as {
      code: unknown
      extension: unknown[]
      item: { code: unknown; extension: unknown[] }[]
    }
    expect(item.code).toEqual(coded('pressure'))
    expect(item.extension).toEqual([
      { url: extract, valueBoolean: true },
      {
        url: 'http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-observation-extract-category',
        valueCodeableConcept: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'vital-signs' }] },
      },
    ])
    expect(item.item.map(({ code, extension }) => [code, extension])).toEqual(
      ['systolic', 'diastolic'].map((key) => [
        coded(key),
        [
          {
            url: 'http://hl7.org/fhir/StructureDefinition/questionnaire-unit',
            valueCoding: { system: 'http://unitsofmeasure.org', code: 'mm[Hg]', display: 'mmHg' },
          },
          { url: extract, valueCode: 'component' },
        ],
      ]),
    )
  })
})

describe('what cannot be an observation is refused, naming where', () => {
  const at = 'context.observations'
  const of = (field: FieldDef, definition: unknown) => refused(form([field]), having({ [field.key]: definition }))
  const { unit: _, ...unitless } = WEIGHT

  // 72 of what is a dose or a weight. A whole number too: a height, a pulse
  // and a blood pressure are asked for in whole numbers, and R4's Observation
  // has a value for one without a unit, so a unit forgotten there would go
  // out as a finished measurement. A count says so, in UCUM's own words.
  test('a number without its unit, whole or not, and a unit on what is no number', () => {
    const height: FieldDef = { key: 'height', type: 'number', label: 'Height', step: 1 }
    expect(of(weight, unitless)).toEqual([`absent ${at}.weight.unit`])
    expect(of(height, unitless)).toEqual([`absent ${at}.height.unit`])
    expect(of({ key: 'smokes', type: 'checkbox', label: 'Smokes' }, WEIGHT)).toEqual([`unmapped ${at}.smokes.unit`])
    expect(json(onlyItem(height, having({ height: { ...unitless, unit: { code: '1', text: 'times' } } })))).toMatchObject({ type: 'integer' })
  })

  // An answer the form starts with is there before anybody answers, and a
  // submission does not say whether anybody did: 70 kilograms, or "no
  // allergy", of a person nobody asked.
  test('a field with a default, where the form gives it', () => {
    const { unit: __, ...plain } = WEIGHT
    const started = (field: FieldDef) => form([field], { specVersion: '7' })
    const allergy: FieldDef = { key: 'allergy', type: 'checkbox', label: 'Allergy', default: false }
    expect(refused(started({ ...weight, default: 70 }), having({ weight: WEIGHT }))).toEqual(['unmapped form.model.fields[0].default'])
    expect(refused(started(allergy), having({ allergy: plain }))).toEqual(['unmapped form.model.fields[0].default'])
    // A field that is no observation starts with what it likes.
    expect(json(exported(started({ ...weight, default: 70 })).item?.[0])).toMatchObject({ initial: [{ valueDecimal: 70 }] })
  })

  // A group's value is its fields', a repeater's row would lose which row it
  // was, and a static text has none.
  test('a group, a page, a static text, and a field in a repeater', () => {
    const { category, code } = WEIGHT
    const plain = { category, code }
    expect(of({ key: 'body', type: 'group', label: 'Body', fields: [weight] }, plain)).toEqual([`unmapped ${at}.body`])
    expect(of({ key: 'first', type: 'page', label: 'First', fields: [weight] }, plain)).toEqual([`unmapped ${at}.first`])
    expect(of({ key: 'words', type: 'static', label: 'Words' }, plain)).toEqual([`unmapped ${at}.words`])
    const rows: FieldDef = { key: 'rows', type: 'repeater', label: 'Rows', fields: [weight] }
    expect(refused(form([rows]), having({ weight: WEIGHT }))).toEqual([`unmapped ${at}.weight`])
    expect(refused(form([rows]), having({ rows: plain }))).toEqual([`unmapped ${at}.rows`])
    // However deep in the row: a group in it is in it too.
    const deep: FieldDef = { ...rows, fields: [{ key: 'body', type: 'group', label: 'Body', fields: [weight] }] }
    expect(refused(form([deep]), having({ weight: WEIGHT }))).toEqual([`unmapped ${at}.weight`])
  })

  // A component has one value, and is what is in its group: a field beside it
  // would be measured by one question and filed under another, a list of
  // ticks would be cut to its first, and one named twice would be two
  // things. Its category is its Observation's.
  test('components of what is no group, and components that cannot be one', () => {
    const ofPressure = (fields: FieldDef[], components: unknown, more: Record<string, unknown> = {}) =>
      refused(form(fields), having({ pressure: { ...PRESSURE, components }, ...more }))
    const both = PRESSURE.components
    const one = both?.['systolic']
    expect(ofPressure([weight, pressure], { systolic: one }, { weight: { ...WEIGHT, components: { diastolic: one } } })).toEqual([
      `unmapped ${at}.weight.components`,
    ])
    expect(ofPressure([pressure], {})).toEqual([`absent ${at}.pressure.components`])
    expect(ofPressure([pressure], new Map())).toEqual([`absent ${at}.pressure.components`])
    expect(ofPressure([pressure], { systolic: { code: coded('systolic') } })).toEqual([`absent ${at}.pressure.components.systolic.unit`])
    expect(ofPressure([pressure], { systolic: { ...one, category: 'exam' } })).toEqual([`unmapped ${at}.pressure.components.systolic`])
    expect(ofPressure([pressure], { sistolic: one })).toEqual([`unmapped ${at}.pressure.components.sistolic`])
    expect(ofPressure([pressure, weight], { weight: one })).toEqual([`unmapped ${at}.pressure.components.weight`])
    expect(ofPressure([pressure], both, { systolic: { code: coded('systolic'), unit: MMHG } })).toEqual([`unmapped ${at}.systolic`])
    const ticks: FieldDef = { key: 'ticks', type: 'selectboxes', label: 'Ticks', options: [{ value: 'a', label: 'A' }] }
    expect(ofPressure([{ ...pressure, fields: [systolic, ticks] }], { systolic: one, ticks: { code: coded('ticks') } })).toEqual([
      `unmapped ${at}.pressure.components.ticks`,
    ])
    const rows: FieldDef = { key: 'rows', type: 'repeater', label: 'Rows', fields: [pressure] }
    expect(ofPressure([rows], both)).toEqual([`unmapped ${at}.pressure`])
    expect(ofPressure([{ ...pressure, type: 'repeater' }], both)).toEqual([`unmapped ${at}.pressure`])
    expect(ofPressure([{ ...pressure, fields: [{ ...rows, fields: [systolic] }] }], { systolic: one })).toEqual([`unmapped ${at}.pressure.components.systolic`])
    expect(refused(form([pressure]), having({ pressure: { ...PRESSURE, unit: MMHG } }))).toEqual([`unmapped ${at}.pressure.unit`])
    const started = form([{ ...pressure, fields: [{ ...systolic, default: 120 }, diastolic] }], { specVersion: '7' })
    expect(refused(started, having({ pressure: PRESSURE }))).toEqual(['unmapped form.model.fields[0].fields[0].default'])
  })

  // A definition of a field the form does not have extracts nothing, and
  // nobody would hear of it: a renamed key, most often.
  test('a field the form does not have', () => {
    expect(refused(form([weight]), having({ wieght: WEIGHT }))).toEqual([`unmapped ${at}.wieght`])
  })

  // Definitions that name no field: an empty record, or a Map, whose entries
  // are no members. Read as none, the Questionnaire would go out without a
  // code, and the host would think it had them. One a context of the host's
  // own class gives by a getter is read, as its base and its status are.
  test('definitions that name no field, and none that a class of the host’s own gives', () => {
    expect(refused(form([weight]), having({}))).toEqual([`absent ${at}`])
    expect(refused(form([weight]), { ...HOST, observations: new Map([['weight', WEIGHT]]) as never })).toEqual([`absent ${at}`])
    class Context {
      readonly base = HOST.base
      readonly status = HOST.status
      get observations() {
        return { weight: WEIGHT }
      }
    }
    expect(json(onlyItem(weight, new Context()))).toHaveProperty('code')
  })

  // The host's words are untrusted as everything of its context is.
  test('a definition that is none: no code, a code without its system, a category R4 does not have, a member nothing reads', () => {
    expect(refused(form([weight]), { ...HOST, observations: [] as never })).toEqual([`absent ${at}`])
    expect(of(weight, null)).toEqual([`absent ${at}.weight`])
    expect(of(weight, { ...WEIGHT, code: [] })).toEqual([`absent ${at}.weight.code`])
    expect(of(weight, { ...WEIGHT, code: WEIGHT.code[0] })).toEqual([`absent ${at}.weight.code`])
    expect(of(weight, { ...WEIGHT, code: [{ code: 'weight' }] })).toEqual([`absent ${at}.weight.code[0].system`])
    expect(of(weight, { ...WEIGHT, code: [{ system: 'https://codes.synthetic.invalid' }] })).toEqual([`absent ${at}.weight.code[0].code`])
    expect(of(weight, { ...WEIGHT, code: [{ ...WEIGHT.code[0], display: ' ' }] })).toEqual([`absent ${at}.weight.code[0].display`])
    expect(of(weight, { ...WEIGHT, category: 'weight' })).toEqual([`unmapped ${at}.weight.category`])
    expect(of(weight, { ...WEIGHT, unit: { code: 'kg' } })).toEqual([`absent ${at}.weight.unit.text`])
    expect(of(weight, { ...WEIGHT, unit: { text: 'kilogram' } })).toEqual([`absent ${at}.weight.unit.code`])
    expect(of(weight, { ...WEIGHT, method: 'scales' })).toEqual([`unmapped ${at}.weight`])
  })
})
