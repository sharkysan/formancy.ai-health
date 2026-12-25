// @vitest-environment node
import type { QuestionnaireContext } from '@formancy/health-questionnaire'
import type { FormSchema } from '@formancy/spec'
import { describe, expect, test } from 'vitest'
import { intake, intakeContext } from '../../../scripts/validator/forms.mjs'
import { sampleOf } from './build/plugin.js'
import { questionnaireOf } from './exports.js'
import { askedAt, BLANK, definitionOf, fittingIn, goneFrom, inputOf, judged, keptIn, LOINC, nameableOf, namedWith, typedOf, type Nameable } from './naming.js'
import { placeOf } from './rows.js'

/**
 * What a visitor says of the fields of their own form that are observations
 * (0048): which fields the page asks it of, held to what the package
 * refuses; the definition made of what was typed; and what of it stands for
 * another version of the form.
 */
const { vitals } = sampleOf()
const { form } = vitals
const observations = vitals.questionnaireContext.observations ?? {}
const nested = intake as unknown as FormSchema
const context: QuestionnaireContext = { base: 'https://forms.example.org/fhir', status: 'draft' }

const keysOf = (fields: readonly unknown[]): string[] =>
  (fields as readonly { readonly key: string; readonly fields?: readonly unknown[] }[]).flatMap(({ key, fields: inside = [] }) => [key, ...keysOf(inside)])

/** `key` of `of` asked for as the page asks: found, whatever can be said of it. */
function field(of: FormSchema, key: string): Nameable {
  const found = nameableOf(of, key)
  if (found === undefined) throw new Error(`the page finds no ${key}`)
  return found
}

/** The least that makes an observation of `named`: a code, a unit of a number, and each part of a group by a code of its own. */
function leastOf(named: Nameable) {
  const typed = (code: string, number: boolean) => ({ ...BLANK, code, unit: number ? '1' : '' })
  return definitionOf(
    {
      system: LOINC,
      category: '',
      own: typed('own', named.number),
      parts: Object.fromEntries((named.parts ?? []).map(({ key, number }) => [key, typed(key, number)])),
    },
    named,
  )
}

describe('a field that can be an observation', () => {
  // The page asks for a code where one can be given, and says why where none
  // can. That is the package's to decide: asked of what it refuses, a person
  // would fill in a dialog for nothing, and not asked of what it takes, they
  // would never learn that it can be done.
  test('is one the package takes a definition of, and no other, of every field type the corpus’s intake has', () => {
    const said = intakeContext as QuestionnaireContext
    const taken = keysOf(nested.model.fields).map((key) => {
      const made = questionnaireOf({ form: nested, questionnaireContext: { ...said, observations: { [key]: leastOf(field(nested, key)) } } })
      return [key, made.kind === 'made']
    })
    expect(Object.fromEntries(taken)).toEqual(Object.fromEntries(keysOf(nested.model.fields).map((key) => [key, field(nested, key).unfit === undefined])))
    // Some of either, or this would hold of a page that asks of everything.
    expect(new Set(taken.map(([, made]) => made))).toEqual(new Set([true, false]))
  })

  test('says why none can be made of another: no answer, a row’s, or one nobody gave', () => {
    expect(field(nested, 'notice').unfit).toBe('answerless')
    expect(field(nested, 'contacts').unfit).toBe('repeated')
    expect(field(nested, 'contact_name').unfit).toBe('repeated')
    expect(field(nested, 'weight').unfit).toBe('default')
    expect(field(nested, 'history').unfit).toBeUndefined()
    const bare = { ...nested, model: { fields: [{ key: 'g', type: 'group', label: 'G', fields: [{ key: 's', type: 'static', label: 'S' }] }] } } as FormSchema
    expect(field(bare, 'g').unfit).toBe('answerless')
  })

  // R4's component has one value and belongs to no row, and a number needs
  // its unit: the dialog asks for each of a group's as it would be written.
  test('has as its parts, where it is a group, the fields in it that can be components, numbers among them', () => {
    expect(field(form, 'pressure')).toMatchObject({
      number: false,
      parts: [
        { key: 'systolic', number: true },
        { key: 'diastolic', number: true },
      ],
    })
    expect(field(form, 'weight')).toEqual({ key: 'weight', number: true, parts: undefined, left: [], unfit: undefined })
    const parts = field(nested, 'about').parts?.map(({ key }) => key)
    expect(parts).toContain('history')
    // One in a group inside it is its part too; a list of ticks, a row's, a text and one that starts with an answer are none.
    expect(parts).toContain('city')
    for (const none of ['topics', 'contact_name', 'notice', 'weight', 'address', 'contacts']) expect(parts, none).not.toContain(none)
    // Those a person answers all the same are named, or they would be missed; a text to read is not.
    expect(field(nested, 'about').left).toEqual(expect.arrayContaining(['topics', 'contact_name', 'weight']))
    expect(field(nested, 'about').left).not.toContain('notice')
    expect(field(nested, 'about').left).not.toContain('history')
  })

  // A broken form has fields with no key, or another's: there is no name to say anything of them by.
  test('is none that the form gives no name of its own', () => {
    const broken = { ...form, model: { fields: [{ type: 'text' }, { key: 'a', type: 'text' }, { key: 'a', type: 'text' }] } } as unknown as FormSchema
    expect(nameableOf(broken, 'model.fields[0]')).toBeUndefined()
    expect(nameableOf(broken, 'model.fields[2]')).toBeUndefined()
    expect(nameableOf(broken, 'b')).toBeUndefined()
    expect(nameableOf(null as unknown as FormSchema, 'a')).toBeUndefined()
  })
})

describe('what was typed of a field', () => {
  // Said again as the program and the package read it, and back into the
  // dialog for the next change, or a second look would lose what was said.
  test('is the definition the host’s own program would hold, and back', () => {
    for (const key of ['weight', 'pressure']) {
      const named = field(form, key)
      const typed = typedOf(observations, key, named)
      expect(definitionOf(typed, named), key).toEqual(observations[key])
    }
  })

  // A unit that reads as its code was typed once. Filled in as if it had been
  // typed, it stayed when the code was changed: 7000 g went out as 7000 kg.
  test('is as it was typed, where a unit was left to read as its code', () => {
    const weight = field(form, 'weight')
    const own = { ...BLANK, code: 'w', unit: 'kg' }
    const { observations: said } = namedWith(context, 'weight', definitionOf({ system: LOINC, category: '', own, parts: {} }, weight))
    expect(typedOf(said, 'weight', weight).own).toEqual(own)
  })

  // Every object has a `constructor`, and a field may be keyed so: taken for
  // what was said of it, it stopped the page.
  test('is nothing yet of a field keyed like what every object has', () => {
    const odd = { ...form, model: { fields: ['constructor', 'toString'].map((key) => ({ key, type: 'text', label: key })) } } as FormSchema
    for (const key of ['constructor', 'toString']) {
      expect(typedOf({}, key, field(odd, key)).own, key).toEqual(BLANK)
      expect(askedAt(odd, key, {}), key).toBe(key)
      expect(judged(odd, { ...context, observations: { [key]: { code: [{ system: LOINC, code: 'x' }] } } }, key), key).toEqual([])
    }
  })

  // Nothing typed is nothing said: an empty text would be refused as a text
  // of the wrong form, where what is wrong is that it is missing.
  test('leaves out what was left empty, and says a unit once where it reads as its code', () => {
    const weight = field(form, 'weight')
    const typed = { system: ` ${LOINC} `, category: '', own: { code: ' 29463-7 ', display: ' ', unit: 'kg', unitText: '' }, parts: {} }
    expect(definitionOf(typed, weight)).toEqual({ code: [{ system: LOINC, code: '29463-7' }], unit: { code: 'kg', text: 'kg' } })
    expect(definitionOf({ ...typed, system: '', own: BLANK }, weight)).toEqual({ code: [{ system: undefined, code: undefined }] })
    // A unit in words alone is a unit without its code, and not none.
    expect(definitionOf({ ...typed, own: { ...BLANK, code: 'x', unitText: 'Kilo' } }, weight).unit).toEqual({ code: undefined, text: 'Kilo' })
  })

  // A field of the group nobody says anything of is no component of it; one
  // of which anything is said is, and what is missing of it is the package's to say.
  test('makes a component of each part of which anything is said, and of no other', () => {
    const pressure = field(form, 'pressure')
    const parts = { systolic: { ...BLANK, unit: 'mm[Hg]' }, diastolic: { ...BLANK, display: '  ' } }
    expect(Object.keys(definitionOf({ system: LOINC, category: '', own: BLANK, parts }, pressure).components ?? {})).toEqual(['systolic'])
    expect(definitionOf({ system: LOINC, category: '', own: BLANK, parts: {} }, pressure).components).toEqual({})
  })

  // Typed of a number that is a text in the next version, a unit would be
  // refused at a field the dialog no longer asks one of.
  test('keeps no unit where the field is no number', () => {
    const remark = field(form, 'remark')
    expect(definitionOf({ system: LOINC, category: 'survey', own: { ...BLANK, code: 'x', unit: 'kg' }, parts: {} }, remark)).toEqual({
      code: [{ system: LOINC, code: 'x' }],
      category: 'survey',
    })
  })

  // Somebody who gave the two numbers their codes and then finds that they
  // are one blood pressure does not type them again; of another code system,
  // they would stand under the wrong one.
  test('of a group starts from what its fields were said to be by themselves, in the same code system', () => {
    const { systolic, diastolic } = observations['pressure']?.components ?? {}
    if (systolic === undefined || diastolic === undefined) throw new Error('the measurements have no blood pressure')
    const other = { ...diastolic, code: [{ system: 'https://praxis.example/codes', code: 'd' }] }
    const typed = typedOf({ systolic, diastolic: other }, 'pressure', field(form, 'pressure'))
    expect(typed.parts['systolic']).toEqual({ code: '8480-6', display: 'Systolic blood pressure', unit: 'mm[Hg]', unitText: 'mmHg' })
    expect(typed.parts['diastolic']).toEqual(BLANK)
    // Of a group that is one already, only what was said of it: another field of it stands for itself, and changing the group's name must not take it in.
    const { diastolic: _, ...components } = observations['pressure']?.components ?? {}
    const both = { pressure: { ...observations['pressure']!, components }, diastolic }
    expect(typedOf(both, 'pressure', field(form, 'pressure')).parts['diastolic']).toEqual(BLANK)
  })

  // Asked of a number of a blood pressure that is one, a code of its own would
  // make a second Observation beside it: it is asked for with the group.
  test('is asked for where its answer would be: in the innermost group that is one, or at the field', () => {
    const { pressure, weight } = observations
    expect(askedAt(form, 'weight', undefined)).toBe('weight')
    expect(askedAt(form, 'weight', { weight: weight! })).toBe('weight')
    expect(askedAt(form, 'systolic', { pressure: pressure! })).toBe('pressure')
    expect(askedAt(form, 'systolic', { pressure: { ...pressure!, components: {} } })).toBe('pressure')
    expect(askedAt(form, 'remark', { pressure: pressure! })).toBe('remark')
    // Said by itself before the group was, it is changed where it was said: the group's dialog would show it empty.
    expect(askedAt(form, 'systolic', { pressure: { ...pressure!, components: {} }, systolic: weight! })).toBe('systolic')
    const page = { ...form, model: { fields: [{ key: 'page', type: 'page', label: 'P', fields: form.model.fields }] } } as unknown as FormSchema
    const said = { page: { code: weight!.code, components: {} }, pressure: { ...pressure!, components: {} } }
    expect(askedAt(page, 'systolic', said)).toBe('pressure')
    expect(askedAt(page, 'weight', said)).toBe('page')
    expect(askedAt(page, 'systolic', { page: said.page })).toBe('page')
  })
})

describe('what is said beside the form', () => {
  const [weight, height, pressure] = [observations['weight'], observations['height'], observations['pressure']]

  test('has the field named, changed in its place, or taken out, and nothing where none is left', () => {
    const one = namedWith(context, 'weight', weight)
    expect(one).toEqual({ ...context, observations: { weight } })
    const two = namedWith(one, 'height', height)
    expect(Object.keys(namedWith(two, 'weight', height).observations ?? {})).toEqual(['weight', 'height'])
    expect(namedWith(two, 'weight', undefined)).toEqual({ ...context, observations: { height } })
    // The package refuses an empty one, as nobody having said what to look for.
    expect(namedWith(one, 'weight', undefined)).toEqual(context)
  })

  // An answer in two Observations is refused in both places, for a mistake the page would have made.
  test('has a field once: by itself no more, where it is a component', () => {
    const { systolic } = pressure?.components ?? {}
    const alone = namedWith(context, 'systolic', systolic)
    expect(Object.keys(namedWith(alone, 'pressure', pressure).observations ?? {})).toEqual(['pressure'])
  })

  // The version before may lack a field, and the next may: said of one that
  // is not there, the whole form would be refused, and two versions that
  // differ in that field could not be compared.
  test('is kept for another version of the form, of the fields it has', () => {
    expect(keptIn(form, observations)).toEqual(observations)
    const without = (gone: string) =>
      ({
        ...form,
        model: {
          fields: form.model.fields
            .filter(({ key }) => key !== gone)
            .map((each) => ('fields' in each ? { ...each, fields: (each.fields as { key: string }[]).filter(({ key }) => key !== gone) } : each)),
        },
      }) as FormSchema
    expect(Object.keys(keptIn(without('weight'), observations) ?? {})).toEqual(['height', 'pressure'])
    expect(Object.keys(keptIn(without('systolic'), observations)?.['pressure']?.components ?? {})).toEqual(['diastolic'])
    const numberless = { ...form, model: { fields: form.model.fields.map((each) => ('fields' in each ? { ...each, fields: [] } : each)) } }
    // A group none of whose components is there any more keeps its own code: lost, it would be lost without a word.
    expect(keptIn(numberless, observations)?.['pressure']).toEqual({ ...pressure, components: {} })
    const gone = (version: FormSchema) => goneFrom(observations, keptIn(version, observations))
    expect(gone(form)).toEqual([])
    expect(gone(without('weight'))).toEqual(['weight'])
    expect(gone(numberless)).toEqual(['systolic', 'diastolic'])
    expect(goneFrom(undefined, undefined)).toEqual([])
    // A group taken apart takes what was said of its fields with it, though the form has them still; and so does one that is a question now.
    const apart = { ...form, model: { fields: form.model.fields.flatMap((each) => ('fields' in each ? each.fields : [each])) } }
    expect(keptIn(apart, observations)).toEqual({ weight, height })
    expect(gone(apart)).toEqual(['pressure', 'systolic', 'diastolic'])
    const question = {
      ...form,
      model: { fields: form.model.fields.map((each) => ('fields' in each ? { key: 'pressure', type: 'text' as const, label: 'P' } : each)) },
    }
    expect(keptIn(question, observations)).toEqual({ weight, height })
    expect(keptIn({ ...form, model: { fields: [] } }, observations)).toBeUndefined()
    expect(keptIn(form, undefined)).toBeUndefined()
  })
})

describe('what is said of an earlier version', () => {
  // Opened to compare with, it is nobody's to put right: where the weight was
  // still a text, a unit said of the number would leave nothing to compare.
  test('is only what the package takes of it', () => {
    const all = { ...context, observations }
    expect(fittingIn(form, all)).toBe(all)
    const texts = (...keys: string[]) =>
      ({
        ...form,
        model: { fields: form.model.fields.map((each) => (keys.includes(each.key) ? { key: each.key, type: 'text', label: each.label } : each)) },
      }) as FormSchema
    expect(Object.keys(fittingIn(texts('weight'), all).observations ?? {})).toEqual(['height', 'pressure'])
    expect(Object.keys(fittingIn(texts('weight', 'height'), all).observations ?? {})).toEqual(['pressure'])
    const bare = fittingIn(texts('weight', 'height', 'pressure'), all)
    expect(bare).toEqual(context)
    expect(questionnaireOf({ form: texts('weight', 'height', 'pressure'), questionnaireContext: bare }).kind).toBe('made')
    // And of one whose group has other fields now, nothing of the group.
    const kept = { ...context, observations: { pressure: { ...observations['pressure']!, components: {} } } }
    expect(fittingIn(form, kept)).toEqual(context)
  })
})

describe('what the package refuses of it', () => {
  const named = (key: string, typed: Partial<Parameters<typeof definitionOf>[0]>) =>
    namedWith({ ...context, languages: ['fr'] }, key, definitionOf({ system: LOINC, category: '', own: BLANK, parts: {}, ...typed }, field(form, key)))
  const said = (key: string, typed: Partial<Parameters<typeof definitionOf>[0]>) =>
    judged(form, named(key, typed), key).map(({ rule, path }) => [rule, inputOf(path, field(form, key))])

  // The dialog stays open on what is wrong, at the input it is typed in.
  test('is said at the input it was typed in, and nothing where all of it is taken', () => {
    expect(said('weight', { own: { ...BLANK, code: '29463-7', unit: 'kg' } })).toEqual([])
    expect(said('weight', { own: { ...BLANK, code: '29463-7' } })).toEqual([['absent', '/unit']])
    expect(said('weight', { system: 'loinc org', own: { ...BLANK, unit: 'kg' } })).toEqual([
      ['grammar', '/system'],
      ['absent', '/code'],
    ])
    expect(said('weight', { category: 'vital signs', own: { ...BLANK, code: 'x', unit: 'k  g' } }).map(([, at]) => at)).toEqual(['/category', '/unit'])
    expect(said('weight', { own: { ...BLANK, code: 'x', unitText: 'Kilo' } })).toEqual([['absent', '/unit']])
  })

  test('is said at the part of a group it is of, or of the group where it is of no input', () => {
    const own = { ...BLANK, code: '85354-9' }
    const part = (code: string) => ({ ...BLANK, code, unit: 'mm[Hg]' })
    expect(said('pressure', { own, parts: { systolic: part('a'), diastolic: { ...part('b'), unit: '' } } })).toEqual([['absent', 'diastolic/unit']])
    expect(said('pressure', { own, parts: { systolic: part('a'), diastolic: part('a') } })).toEqual([['unmapped', 'diastolic/code']])
    // Of no component at all, at the first field that could be one: said of no input, somebody new to it would not know where.
    expect(said('pressure', { own })).toEqual([['absent', 'systolic/code']])
    // One that cannot be what is said of it, at its code; and what is about another field, at no input here.
    expect(inputOf('context.observations.weight', field(form, 'weight'))).toBe('/code')
    expect(inputOf('context.observations.height.category', field(form, 'weight'))).toBeUndefined()
    expect(inputOf('form.model.fields[0].default', field(form, 'weight'))).toBeUndefined()
  })

  // What was wrong before and is about something else keeps nobody from
  // putting this right: the dialog would never close on a form with two
  // things wrong. What this brings about elsewhere is this one's to say.
  test('is what it brings about, and not what was wrong with another field before', () => {
    const both = namedWith(
      named('weight', { own: { ...BLANK, code: 'x' } }),
      'height',
      definitionOf({ system: LOINC, category: '', own: { ...BLANK, code: 'y', unit: 'cm' }, parts: {} }, field(form, 'height')),
    )
    expect(judged(form, both, 'height')).toEqual([])
    expect(judged(form, both, 'weight').map(({ path }) => path)).toEqual(['context.observations.weight.unit'])
    // A category given to a group is handed down to an observation inside it, which then needs one of its own.
    const [systolic, part] = [
      definitionOf({ system: LOINC, category: '', own: { ...BLANK, code: 's', unit: '1' }, parts: {} }, field(form, 'systolic')),
      { ...BLANK, code: 'd', unit: '1' },
    ]
    const alone = namedWith(context, 'systolic', systolic)
    const grouped = namedWith(
      alone,
      'pressure',
      definitionOf({ system: LOINC, category: 'exam', own: { ...BLANK, code: 'p' }, parts: { diastolic: part } }, field(form, 'pressure')),
    )
    expect(judged(form, grouped, 'pressure').map(({ path }) => path)).toEqual(['context.observations.systolic.category'])
  })

  // Two things wrong at once, as a next version may bring them: the one that is
  // refused first keeps the package from the other. A group with no component
  // left would refuse a weight put right, and let one without a unit through.
  test('is what is wrong with this field, whatever keeps the package from it', () => {
    const { pressure, weight } = observations
    const bare = { pressure: { ...pressure!, components: {} } }
    const unitless = { code: weight!.code }
    expect(judged(form, { ...context, observations: { ...bare, weight: unitless } }, 'weight').map(({ path }) => path)).toEqual([
      'context.observations.weight.unit',
    ])
    expect(judged(form, { ...context, observations: { weight: unitless, pressure: pressure! } }, 'pressure')).toEqual([])
    expect(judged(form, { ...context, version: 'x y', observations: { weight: unitless } }, 'weight')).toHaveLength(1)
  })

  // The form itself may be refused for an answer a field starts with that
  // nobody says anything of: held against what is said of the weight, its
  // dialog would never close.
  test('is not what is wrong with the form itself', () => {
    const { weight, height } = observations
    const worked = {
      ...form,
      model: { fields: [...form.model.fields, { key: 'sum', type: 'number', label: 'S', default: 1 }] },
      logic: { rules: [{ target: 'sum', kind: 'computed', cel: 'weight + height' }] },
    } as FormSchema
    const said = { ...context, observations: { weight: weight!, height: height! } }
    const made = questionnaireOf({ form: worked, questionnaireContext: said })
    expect(made.kind === 'refused' ? made.refusals.map(({ path }) => path) : []).toEqual(['form.model.fields[4].default'])
    expect(judged(worked, said, 'weight')).toEqual([])
    expect(fittingIn(worked, said)).toBe(said)
  })

  // A path is told from a field's name: one keyed `code` or `unit` is a
  // field like any other, and a refusal of the weight's code is not about it.
  test('is about the field named, and no other whose key is in the path', () => {
    const at = (path: string) =>
      placeOf(path, { ...form, model: { fields: [...form.model.fields, { key: 'code', type: 'text', label: 'c' }] } }, 'questionnaire')
    expect(at('context.observations.weight.code[0].code')).toEqual({ kind: 'field', key: 'weight' })
    expect(at('context.observations.weight.unit.code')).toEqual({ kind: 'field', key: 'weight' })
    expect(at('context.observations.pressure.components.systolic.unit')).toEqual({ kind: 'field', key: 'systolic' })
    expect(at('context.observations.pressure.components')).toEqual({ kind: 'field', key: 'pressure' })
    expect(at('context.observations.code')).toEqual({ kind: 'field', key: 'code' })
    expect(at('context.observations.gone.unit')).toEqual({ kind: 'details' })
    expect(at('context.observations')).toEqual({ kind: 'details' })
    expect(at('context.languages[0]')).toEqual({ kind: 'details' })
  })
})
