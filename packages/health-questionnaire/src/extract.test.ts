import { writeJson, type FhirJson } from '@formancy/health-core'
import type { FieldDef, FormSchema } from '@formancy/spec'
import { describe, expect, test } from 'vitest'
import { toObservations } from './extract.js'
import type { ObservationDefinition } from './observations.js'
import type { ResponseContext } from './response-context.js'
import { form, HOST, RESPONDING } from './test-support.js'

/**
 * The answers that are observations, taken out of a completed response as
 * Observations of their own (0043). That R4, its vital signs profiles
 * among it, accepts them is the validator gate's.
 */
const SYSTEM = 'https://codes.synthetic.invalid'
const coded = (code: string, more: Partial<ObservationDefinition> = {}): ObservationDefinition => ({ code: [{ system: SYSTEM, code }], ...more })
const FROM = { reference: 'QuestionnaireResponse/synthetic-1' }
const context = (observations: Readonly<Record<string, ObservationDefinition>>, more: Partial<ResponseContext> = {}): ResponseContext => ({
  ...RESPONDING,
  ...more,
  questionnaire: { ...HOST, observations },
})

/** What is taken out of `answers`, as JSON, or fails, listing the refusals. */
function taken(schema: FormSchema, answers: unknown, given: ResponseContext): { readonly linkId: string; readonly observation: Record<string, unknown> }[] {
  const result = toObservations(schema, answers, given, FROM)
  if (!result.ok) throw new Error(`refused: ${result.refusals.map(({ message }) => message).join('; ')}`)
  return result.observations.map(({ linkId, observation }) => ({
    linkId,
    observation: JSON.parse(writeJson(observation)) as Record<string, unknown>,
  }))
}

/** Each refusal, as `rule path`; fails when something is taken out. */
function refusals(schema: FormSchema, answers: unknown, given: ResponseContext, from: unknown = FROM): string[] {
  const result = toObservations(schema, answers, given, from as { readonly reference: string })
  if (result.ok) throw new Error('expected a refusal')
  return result.refusals.map(({ rule, path }) => `${rule} ${path}`)
}

const weight: FieldDef = { key: 'weight', type: 'number', label: 'Weight' }
const KG = coded('weight', { category: 'vital-signs', unit: { code: 'kg', text: 'kg' } })

describe('an answer that is an observation', () => {
  // Every element is the response's or the definition's: a time read off a
  // clock, or a value rounded, would be another observation than was made.
  test('is an Observation of the response’s subject, author and time, with its value in its unit', () => {
    const given = context({ weight: KG }, { author: { reference: 'PractitionerRole/synthetic-2' } })
    const result = toObservations(form([weight]), { weight: 72.5 }, given, FROM)
    if (!result.ok) throw new Error('refused')
    expect(result.observations.map(({ linkId }) => linkId)).toEqual(['weight'])
    expect(writeJson(result.observations[0]?.observation as FhirJson)).toBe(
      '{"resourceType":"Observation","status":"final",' +
        '"category":[{"coding":[{"system":"http://terminology.hl7.org/CodeSystem/observation-category","code":"vital-signs"}]}],' +
        `"code":{"coding":[{"system":"${SYSTEM}","code":"weight"}]},` +
        '"subject":{"reference":"Patient/synthetic-1"},' +
        '"effectiveDateTime":"2026-10-17T10:00:00+02:00","issued":"2026-10-17T10:00:00+02:00",' +
        '"performer":[{"reference":"PractitionerRole/synthetic-2"}],' +
        '"valueQuantity":{"value":72.5,"unit":"kg","system":"http://unitsofmeasure.org","code":"kg"},' +
        '"derivedFrom":[{"reference":"QuestionnaireResponse/synthetic-1"}]}',
    )
  })

  // Each type of answer has the one value R4's Observation has for it.
  test('has the value R4 gives each type of answer', () => {
    const options = [
      { value: 'left', label: 'Left' },
      { value: 'right', label: 'Right' },
    ]
    const fields: FieldDef[] = [
      { key: 'smokes', type: 'checkbox', label: 'Smokes' },
      { key: 'cups', type: 'number', label: 'Cups', step: 1 },
      { key: 'rate', type: 'number', label: 'Rate', step: 1 },
      { key: 'since', type: 'date', label: 'Since' },
      { key: 'at', type: 'time', label: 'At' },
      { key: 'seen', type: 'datetime', label: 'Seen' },
      { key: 'words', type: 'text', label: 'Words' },
      { key: 'side', type: 'radio', label: 'Side', options },
    ]
    const answers = { smokes: false, cups: 3, rate: 60, since: '2026-10-01', at: '09:30', seen: '2026-10-02T08:00:00Z', words: 'as before', side: 'left' }
    const units: Record<string, ObservationDefinition['unit']> = { cups: { code: '1', text: 'cups' }, rate: { code: '/min', text: 'per minute' } }
    const definitions = Object.fromEntries(fields.map(({ key }) => [key, coded(key, units[key] === undefined ? {} : { unit: units[key] })]))
    const values = taken(form(fields), answers, context(definitions)).map(({ linkId, observation }) => [
      linkId,
      Object.fromEntries(Object.entries(observation).filter(([name]) => name.startsWith('value'))),
    ])
    expect(Object.fromEntries(values)).toEqual({
      smokes: { valueBoolean: false },
      cups: { valueQuantity: { value: 3, unit: 'cups', system: 'http://unitsofmeasure.org', code: '1' } },
      rate: { valueQuantity: { value: 60, unit: 'per minute', system: 'http://unitsofmeasure.org', code: '/min' } },
      since: { valueDateTime: '2026-10-01' },
      at: { valueTime: '09:30:00' },
      seen: { valueDateTime: '2026-10-02T08:00:00Z' },
      words: { valueString: 'as before' },
      side: { valueCodeableConcept: { coding: [{ system: `${HOST.base}/Questionnaire/intake/side`, code: 'left', display: 'Left' }] } },
    })
  })

  // One thing under two systems' codes: a receiver files it by the one it knows.
  test('has each coding of its definition', () => {
    const code = [
      { system: SYSTEM, code: 'weight', display: 'Weight' },
      { system: 'https://other.synthetic.invalid', code: 'w-1' },
    ]
    const [only] = taken(form([weight]), { weight: 72 }, context({ weight: { ...KG, code } }))
    expect(only?.observation['code']).toEqual({ coding: code })
  })

  // A practice's own people, its patients and their relatives all write
  // answers down, and an animal's, a group's or a device's are answers too:
  // R4's lists, whole, or a response it allows would give nothing.
  test('is of every subject and by every author R4 allows', () => {
    const of = (more: Partial<ResponseContext>) => taken(form([weight]), { weight: 72 }, context({ weight: KG }, more))[0]?.observation
    for (const type of ['Patient', 'Group', 'Device', 'Location'])
      expect(of({ subject: { reference: `${type}/1` } }), type).toMatchObject({ subject: { reference: `${type}/1` } })
    for (const type of ['Practitioner', 'PractitionerRole', 'Organization', 'Patient', 'RelatedPerson'])
      expect(of({ author: { reference: `${type}/1` } }), type).toMatchObject({ performer: [{ reference: `${type}/1` }] })
  })

  // SDC: "If a question has multiple answers, each answer SHALL be a separate
  // Observation instance", and "If a question is skipped ... no Observation
  // should be created".
  test('is one for each of several answers, and none where nothing was answered', () => {
    const ticks: FieldDef = {
      key: 'ticks',
      type: 'selectboxes',
      label: 'Ticks',
      options: [
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
        { value: 'c', label: 'C' },
      ],
    }
    const given = context({ ticks: coded('ticks'), weight: KG })
    const both = taken(form([ticks, weight]), { ticks: ['a', 'c'] }, given)
    expect(both.map(({ linkId, observation }) => [linkId, JSON.stringify(observation['valueCodeableConcept'])])).toEqual([
      ['ticks', expect.stringContaining('"code":"a"')],
      ['ticks', expect.stringContaining('"code":"c"')],
    ])
    expect(taken(form([ticks, weight]), {}, given)).toEqual([])
  })

  // Digits are the answer's: 0.1 and 0.2 through a sum, or 72.50, are not.
  test('keeps the digits of the answer, and a day without a time says no moment it was issued', () => {
    const [only] = taken(form([weight]), { weight: 0.1 }, context({ weight: KG }, { authored: '2026-10-17' }))
    expect(only?.observation).toMatchObject({ effectiveDateTime: '2026-10-17', valueQuantity: { value: 0.1 } })
    expect(only?.observation).not.toHaveProperty('issued')
    expect(only?.observation).not.toHaveProperty('performer')
  })

  // An answer the form's rules disable is none, wherever it is asked about.
  test('is found in a group and on a page, and is not where its item is disabled', () => {
    const fields: FieldDef[] = [
      { key: 'weighed', type: 'checkbox', label: 'Weighed' },
      { key: 'first', type: 'page', label: 'First', fields: [{ key: 'body', type: 'group', label: 'Body', fields: [weight] }] },
    ]
    const given = context({ weight: KG })
    expect(taken(form(fields), { weighed: true, body: { weight: 72 } }, given).map(({ linkId }) => linkId)).toEqual(['weight'])
    const ruled = form(fields, { logic: { rules: [{ target: 'body', kind: 'visible', cel: 'weighed == true' }] } })
    expect(taken(ruled, { weighed: false }, given)).toEqual([])
  })
})

/** A blood pressure: a group that is one observation, whose two numbers are its components. */
const MMHG = { code: 'mm[Hg]', text: 'mmHg' }
const PRESSURE = coded('pressure', {
  category: 'vital-signs',
  components: {
    systolic: { code: [{ system: SYSTEM, code: 'systolic' }], unit: MMHG },
    diastolic: { code: [{ system: SYSTEM, code: 'diastolic' }], unit: MMHG },
  },
})
const pressure: FieldDef = {
  key: 'pressure',
  type: 'group',
  label: 'Blood pressure',
  fields: [
    { key: 'diastolic', type: 'number', label: 'Diastolic', step: 1 },
    { key: 'systolic', type: 'number', label: 'Systolic', step: 1 },
    { key: 'arm', type: 'radio', label: 'Arm', options: [{ value: 'left', label: 'Left' }] },
  ],
}

describe('answers that are components of one observation', () => {
  const measured = (value: number) => ({ valueQuantity: { value, unit: 'mmHg', system: 'http://unitsofmeasure.org', code: 'mm[Hg]' } })
  const concept = (code: string) => ({ coding: [{ system: SYSTEM, code }] })

  // R4: a blood pressure is one Observation with two components and no value
  // of its own; two Observations of half a pressure each would say nothing
  // of belonging together. In the order the host names them.
  test('come out as one Observation, with no value and a component for each', () => {
    const [only, ...others] = taken(form([pressure]), { pressure: { diastolic: 80, systolic: 120 } }, context({ pressure: PRESSURE }))
    expect(others).toEqual([])
    expect(only?.linkId).toBe('pressure')
    expect(only?.observation).toEqual({
      resourceType: 'Observation',
      status: 'final',
      category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'vital-signs' }] }],
      code: concept('pressure'),
      subject: { reference: 'Patient/synthetic-1' },
      effectiveDateTime: '2026-10-17T10:00:00+02:00',
      issued: '2026-10-17T10:00:00+02:00',
      derivedFrom: [FROM],
      component: [
        { code: concept('systolic'), ...measured(120) },
        { code: concept('diastolic'), ...measured(80) },
      ],
    })
  })

  // Half a blood pressure is no whole one, and R4's profile asks for both:
  // the missing one is said to be, and why is not known here. Left out, a
  // reader would take the panel for one that never had it.
  test('say of one nobody answered that its value is missing, and of none answered nothing', () => {
    const given = context({ pressure: PRESSURE })
    const [half] = taken(form([pressure]), { pressure: { systolic: 120 } }, given)
    expect(half?.observation['component']).toEqual([
      { code: concept('systolic'), ...measured(120) },
      {
        code: concept('diastolic'),
        dataAbsentReason: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/data-absent-reason', code: 'unknown' }] },
      },
    ])
    expect(taken(form([pressure]), {}, given)).toEqual([])
    // The group is in the response for another of its fields, and nothing of the pressure was measured.
    expect(taken(form([pressure]), { pressure: { arm: 'left' } }, given)).toEqual([])
  })

  // Not asked is another thing than not answered: a rule hid the question,
  // and R4's word for that is that "the workflow didn't lead to this value".
  test('say of one a rule hid that it was not asked, and of a computed one nothing by itself', () => {
    const fields: FieldDef[] = [
      { key: 'lying', type: 'checkbox', label: 'Lying' },
      { ...pressure, fields: [...(pressure.fields ?? []), { key: 'high', type: 'checkbox', label: 'High' }] },
    ]
    const high = { ...PRESSURE.components, high: { code: [{ system: SYSTEM, code: 'high' }] } }
    const given = context({ pressure: { ...PRESSURE, components: high } })
    const hidden = form(fields, { logic: { rules: [{ target: 'pressure.diastolic', kind: 'visible', cel: 'lying == true' }] } })
    const reasons = (observation?: Record<string, unknown>) =>
      (observation?.['component'] as { dataAbsentReason?: { coding: { code: string }[] } }[]).map((each) => each.dataAbsentReason?.coding[0]?.code)
    expect(reasons(taken(hidden, { lying: false, pressure: { systolic: 120 } }, given)[0]?.observation)).toEqual([undefined, 'not-asked', 'unknown'])
    // The engine computes false of an untouched form: "not high", of a person nobody measured.
    const computed = form(fields, {
      logic: { rules: [{ target: 'pressure.high', kind: 'computed', cel: 'has(pressure.systolic) && pressure.systolic > 140' }] },
    })
    expect(taken(computed, { pressure: { high: false } }, given)).toEqual([])
    // Nor does what the host fills in unseen, the cuff it measures with, say that anybody was measured.
    const unseen = form([{ ...pressure, fields: [...(pressure.fields ?? []), { key: 'high', type: 'hidden' }] }])
    expect(taken(unseen, { pressure: { high: 'cuff-1' } }, given)).toEqual([])
    const [measured120] = taken(computed, { pressure: { systolic: 120, high: false } }, given)
    expect(measured120?.observation['component']).toMatchObject([
      measured(120),
      { dataAbsentReason: { coding: [{ code: 'unknown' }] } },
      { valueBoolean: false },
    ])
  })

  // An answer of 0 or of no is one; each component has its own unit and each
  // of its codings; and one in a group inside, or on a page, is found.
  test('keep an answer of 0 and of no, their own units, every coding, and are found wherever they stand in the group', () => {
    const codes = [
      { system: SYSTEM, code: 'pain' },
      { system: 'https://other.synthetic.invalid', code: 'p-1' },
    ]
    const fields: FieldDef[] = [
      { key: 'pain', type: 'number', label: 'Pain', step: 1 },
      { key: 'inner', type: 'group', label: 'Inner', fields: [{ key: 'fever', type: 'checkbox', label: 'Fever' }] },
      { key: 'warmth', type: 'number', label: 'Warmth' },
    ]
    const state = coded('state', {
      components: {
        pain: { code: codes, unit: { code: '1', text: 'of ten' } },
        fever: { code: [{ system: SYSTEM, code: 'fever' }] },
        warmth: { code: [{ system: SYSTEM, code: 'warmth' }], unit: { code: 'Cel', text: '°C' } },
      },
    })
    const component = [
      { code: { coding: codes }, valueQuantity: { value: 0, unit: 'of ten', system: 'http://unitsofmeasure.org', code: '1' } },
      { code: concept('fever'), valueBoolean: false },
      { code: concept('warmth'), valueQuantity: { value: 36.5, unit: '°C', system: 'http://unitsofmeasure.org', code: 'Cel' } },
    ]
    const answers = { pain: 0, inner: { fever: false }, warmth: 36.5 }
    const [grouped] = taken(form([{ key: 'state', type: 'group', label: 'State', fields }]), { state: answers }, context({ state }))
    expect(grouped?.observation['component']).toEqual(component)
    const [paged] = taken(form([{ key: 'state', type: 'page', label: 'State', fields }]), answers, context({ state }))
    expect(paged?.observation['component']).toEqual(component)
    // One of them alone is an answer too: nothing but 0, nothing but no.
    for (const only of [{ pain: 0 }, { inner: { fever: false } }])
      expect(taken(form([{ key: 'state', type: 'group', label: 'State', fields }]), { state: only }, context({ state })), JSON.stringify(only)).toHaveLength(1)
  })

  // A field of the group that is no component is what it is anywhere: an
  // observation of its own where the host says so, and none otherwise.
  test('leave a field beside them in the group an observation of its own', () => {
    const answers = { pressure: { diastolic: 80, systolic: 120, arm: 'left' } }
    expect(taken(form([pressure]), answers, context({ pressure: PRESSURE, arm: coded('arm', { category: 'exam' }) })).map(({ linkId }) => linkId)).toEqual([
      'pressure',
      'arm',
    ])
    expect(taken(form([pressure]), answers, context({ pressure: PRESSURE })).map(({ linkId }) => linkId)).toEqual(['pressure'])
  })
})

describe('what is taken out of no response', () => {
  const given = context({ weight: KG })
  const answers = { weight: 72 }

  // In progress, a weight may be half typed; amended, an Observation made of
  // it before may have to be put right rather than made again, which only the
  // host that keeps them can say; entered in error, nothing of it was.
  test('one that is not completed', () => {
    for (const status of ['in-progress', 'amended', 'entered-in-error', 'stopped'] as const)
      expect(refusals(form([weight]), answers, { ...given, status }), status).toEqual(['unmapped context.status'])
  })

  // An Observation of nobody is a weight in a record that says not whose, and
  // one derived from nothing cannot be traced back.
  test('one without its subject, or without the response’s own name', () => {
    const { subject: _, ...nobody } = given
    expect(refusals(form([weight]), answers, nobody)).toEqual(['absent context.subject'])
    expect(refusals(form([weight]), answers, { ...given, subject: { reference: 'Practitioner/1' } })).toEqual(['reference context.subject.reference'])
    expect(refusals(form([weight]), answers, given, null)).toEqual(['absent derivedFrom'])
    expect(refusals(form([weight]), answers, given, { reference: 'Patient/1' })).toEqual(['reference derivedFrom.reference'])
    expect(refusals(form([weight]), answers, given, { reference: 'https://praxis.example/QuestionnaireResponse/1' })).toEqual([
      'reference derivedFrom.reference',
    ])
  })

  // R4's vital signs say on which day (vs-1), and a year alone says of no
  // measurement when it was made.
  test('one authored in a year or a month, and on no day', () => {
    for (const authored of ['2026', '2026-10'])
      expect(refusals(form([weight]), answers, { ...given, authored }), authored).toEqual(['unmapped context.authored'])
  })

  // A host that puts one thing right and is told of the next each time asks
  // four times: what is wrong with the context is said beside the answers'.
  test('one refused for its answers, its status, its day and its subject, all at once', () => {
    const { subject: _, ...nobody } = given
    expect(refusals(form([weight]), { weight: 'heavy' }, { ...nobody, status: 'in-progress', authored: '2026' })).toEqual([
      'answer-type answers.weight',
      'unmapped context.status',
      'unmapped context.authored',
      'absent context.subject',
    ])
  })

  // R4 lets a device write a response and not perform an observation.
  test('one a device wrote', () => {
    expect(refusals(form([weight]), answers, { ...given, author: { reference: 'Device/1' } })).toEqual(['reference context.author.reference'])
  })

  // Asked to take out what nobody said is an observation, nothing would come
  // out, and a host would file that as "no findings".
  test('one whose context names no observation', () => {
    expect(refusals(form([weight]), answers, RESPONDING)).toEqual(['absent context.questionnaire.observations'])
    expect(refusals(form([weight]), answers, context({}))).toEqual(['absent context.questionnaire.observations'])
  })

  // What refuses the response refuses what is taken out of it, in its words.
  test('one that is refused itself, for the same reasons', () => {
    expect(refusals(form([weight]), { weight: 'heavy' }, given)).toEqual(['answer-type answers.weight'])
    expect(refusals(form([weight]), answers, context({ wieght: KG }))).toEqual(['unmapped context.questionnaire.observations.wieght'])
  })
})
