import { Refusal, writeJson } from '@formancy/health-core'
import { SPEC_VERSIONS, type FieldDef, type LogicRule } from '@formancy/spec'
import { describe, expect, test } from 'vitest'
import { placesOf } from './places.js'
import { SPEC_VERSIONS_MAPPED, pairsOf, toQuestionnaire } from './questionnaire.js'
import { HOST, URL, exported, form, refused, refusedAnswers, ruled } from './test-support.js'

const name = { key: 'given_name', type: 'text', label: 'Given name', required: true } as const

describe('toQuestionnaire', () => {
  // The resource is what the validator gate judges, and writeJson is what
  // writes it: a Questionnaire holding a JavaScript number, an undefined
  // or an empty array would be refused there, or, through JSON.stringify,
  // written with its digits lost. These are its bytes, every one.
  test("answers a Questionnaire writeJson writes, claiming SDC 4.0.0, under the host's base, id and version", () => {
    const questionnaire = exported(form([name]))
    expect(writeJson(questionnaire)).toBe(
      '{"resourceType":"Questionnaire","meta":{"profile":["http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire|4.0.0"]},' +
        '"extension":[{"url":"http://hl7.org/fhir/StructureDefinition/artifact-versionAlgorithm","valueCoding":{"system":"http://hl7.org/fhir/version-algorithm","code":"integer"}}],' +
        `"url":"${URL}","version":"3","title":"Intake","status":"active",` +
        '"item":[{"linkId":"given_name","text":"Given name","type":"string","required":true}]}',
    )
  })

  // SDC 4.0.0's sdc-2 refuses a version without its algorithm, which the
  // gate found on its first run; and an algorithm without a version says
  // how to compare versions there are none of.
  test('writes a version only with its algorithm, and neither for a form never published', () => {
    const unpublished = exported(form([name]), { base: HOST.base, status: 'draft' })
    expect(unpublished).not.toHaveProperty('version')
    expect(unpublished).not.toHaveProperty('extension')
    expect(unpublished.status).toBe('draft')
  })

  // The same form and context are the same resource, byte for byte: a
  // Questionnaire that differed between two runs would be two versions
  // of one definition, and nothing could say which was published.
  test('gives the same bytes for the same input', () => {
    expect(writeJson(exported(form([name])))).toBe(writeJson(exported(form([name]))))
  })

  // A form of a version nothing here reads may mean anything: mapped as
  // if it were a version that is read, a field's new meaning would be
  // exported as its old one. It is refused before anything else of it is
  // read, and is its only refusal, since nothing else about it is known.
  test.each(['8', '0', 4, undefined])('refuses a form of spec version %s, and says nothing else of it', (specVersion) => {
    expect(refused({ ...form([{ key: 'x', type: 'signature' }]), specVersion })).toEqual(['version form.specVersion'])
  })

  // The host's context is checked before the form, and an item's options
  // are named under the url its base makes: a field mapped under a base
  // that was refused would name its options under no url at all. So a
  // wrong context is refused first, a form of an unknown version beside it
  // still for its version alone, and no field is mapped until the context
  // is right -- the order docs/architecture tells a host its refusals come
  // in.
  test("refuses the host's context first, beside a version's, and maps no field under one it refuses", () => {
    const wrong = { ...HOST, base: 'no base' }
    expect(refused({ ...form([name]), specVersion: '8' }, wrong)).toEqual(['grammar context.base', 'version form.specVersion'])
    expect(refused(form([{ key: 'drawn', type: 'signature' }]), wrong)).toEqual(['grammar context.base'])
  })

  // A host's form is untrusted: something that is not an object at all
  // has no version, and is refused for that before anything reads it.
  test.each([null, 'a form', 4])('refuses %j, which is no form, for its version', (notAForm) => {
    expect(refused(notAForm)).toEqual(['version form.specVersion'])
  })

  // A spec release that reads another version would be read here as if
  // the mapping had been decided for it. This fails until somebody has:
  // for 5 to 7, which @formancy/spec 0.15.0 reads, each property and rule
  // they add is mapped, refused by name or not carried (0022).
  test('maps every spec version the @formancy/spec it reads reads, and no other', () => {
    expect([...SPEC_VERSIONS_MAPPED]).toEqual([...SPEC_VERSIONS])
  })

  // formancy's admin writes version 7 into every form it makes. 5 to 7
  // add properties and rules, and change nothing a version 4 form says:
  // a form of 5, 6 or 7 holding only what 4 has is the same
  // Questionnaire, byte for byte, as the same form of 4. Read as a later
  // version's, a field would have been mapped as something else, and
  // refused, it would not be exported at all, as 0.1.0 refuses it.
  test.each(['5', '6', '7'] as const)("maps a form of spec version %s holding only version 4's constructs as version 4's", (specVersion) => {
    const fields: FieldDef[] = [
      { key: 'about', type: 'page', label: 'About', fields: [name, { key: 'size', type: 'radio', label: 'Size', options: [{ value: 's', label: 'Small' }] }] },
      { key: 'reason', type: 'textarea', label: 'Reason' },
    ]
    const rules: LogicRule[] = [{ target: 'reason', kind: 'visible', cel: "size == 's'" }]
    expect(writeJson(exported({ ...ruled(fields, rules), specVersion }))).toBe(writeJson(exported(ruled(fields, rules))))
  })

  // formancy's validator walks a form on the call stack and threw a
  // RangeError at one nested some hundred groups deep, sooner under a
  // host's own calls, where a host is told it gets a refusal: measured in
  // questionnaire.ts. Twenty thousand deep, the walk that counts must not
  // throw either.
  test('refuses a form nested deeper than it reads, before formancy reads it, in every export', () => {
    const nested = (groups: number) => {
      let field: FieldDef = { key: 'leaf', type: 'text' }
      for (let level = 0; level < groups; level++) field = { key: `g${level}`, type: 'group', fields: [field] }
      return form([field])
    }
    expect(exported(nested(48)).item).toHaveLength(1)
    for (const groups of [49, 20_000]) {
      expect(refused(nested(groups))).toEqual(['depth form'])
      expect(refusedAnswers(nested(groups), {})).toEqual(['depth form'])
    }
    // A form handed over as an object can hold itself, which has no depth.
    const round = form([name]) as unknown as Record<string, unknown>
    round['self'] = round
    expect(refused(round)).toEqual(['depth form'])
  })

  // What an export answers with is the host's to change. An extension two
  // items or two exports shared would carry one form's change into the
  // next one's Questionnaire, for as long as the process runs.
  test('shares nothing between two exports, nor between two items', () => {
    const alone = { value: 'none', label: 'None', exclusive: true }
    const fields: FieldDef[] = ['a', 'b'].map((key) => ({ key, type: 'selectboxes', description: 'Help', options: [{ value: 'x', label: 'X' }, alone] }))
    const schema = form(fields, { specVersion: '7' })
    const before = writeJson(exported(schema))
    const seen = new Set<object>()
    const walk = (value: unknown): void => {
      if (typeof value !== 'object' || value === null) return
      expect(seen.has(value)).toBe(false)
      seen.add(value)
      for (const inner of Object.values(value)) walk(inner)
    }
    walk(exported(schema))
    walk(exported(schema))
    expect(before).toContain('questionnaire-optionExclusive')
    expect(before).toContain('questionnaire-itemControl')
  })

  // What a form means is formancy's validator's to say (0002): a form it
  // refuses -- two fields with one key here -- mapped anyway would be a
  // Questionnaire with two items one linkId, which the formancy server
  // would never have published.
  test("refuses a form formancy's validator refuses, at each error's path", () => {
    expect(refused(form([name, { ...name, label: 'Again' }]))).toEqual(['invalid form.model.fields[1].key'])
  })

  // A form is not FHIR JSON: an unknown property, a message id, a name
  // the host chose, may be a person's. formancy's validator puts that
  // name in its pointer, and a path that repeated it would carry it.
  test('refuses an unknown name of a form without repeating it', () => {
    const refusals = refused({ ...form([name]), ErikaMuster: true })
    expect(refusals.join('\n')).not.toContain('ErikaMuster')
    expect(refusals).toEqual(['invalid form[4]'])
  })

  // An export is whole or nothing: the resource is never answered with a
  // field left out, and every reason is given at once, so an author
  // fixes the form in one pass.
  test('refuses the whole form for one field, with every refusal at once', () => {
    const result = toQuestionnaire(
      form([
        name,
        { key: 'drawn', type: 'signature' },
        {
          key: 'ranked',
          type: 'ranking',
          options: [
            { value: 'a', label: 'A' },
            { value: 'b', label: 'B' },
          ],
        },
      ]),
      HOST,
    )
    expect(result.ok).toBe(false)
    expect(result).not.toHaveProperty('questionnaire')
    if (result.ok) return
    expect(result.refusals.every((refusal) => refusal instanceof Refusal)).toBe(true)
    expect(result.refusals.map((refusal) => refusal.path)).toEqual(['form.model.fields[1].type', 'form.model.fields[2].type'])
  })

  // The context is the host's, and untrusted all the same: a version given
  // as a JavaScript number, a base that is not a uri, a status R4 does not
  // have, a language that is not a code. Each is refused at its name.
  test("refuses a host's context that is not what it says it is, at each name", () => {
    const wrong = { base: 'not a uri', version: 3 as unknown as string, status: 'final' as 'active', languages: ['fr', 'de CH '] }
    expect(refused(form([name]), wrong)).toEqual([
      'grammar context.base',
      'javascript-number context.version',
      'unmapped context.status',
      'grammar context.languages[1]',
    ])
  })

  // A language asked for is a translation's lang, which the validator
  // does not check offline at all, `french` and `de_CH` included
  // (measured 17 October 2026, 0006): the check here is the only one. And
  // a refusal for a text missing in it names it, so it must be a language
  // tag and nothing a host could have put there instead.
  test('refuses a language asked for that is no language tag, at its index', () => {
    expect(refused(form([name]), { ...HOST, languages: ['fr', 'french', 'de_CH', 'IT'] })).toEqual([
      'language-tag context.languages[1]',
      'language-tag context.languages[2]',
      'language-tag context.languages[3]',
    ])
  })

  // A member the context does not name -- a publisher, a copyright -- is
  // something the host meant the Questionnaire to say, and it was left
  // out without a word (found in H07's review, 0009). It is refused as
  // unmapped at the context, by health-core's `known`, its name not
  // repeated; and a context that is no object is refused as absent, where
  // it was read into a TypeError.
  test("refuses a member the host's context does not name, and a context that is none", () => {
    expect(refused(form([name]), { ...HOST, publisher: 'Praxis Synthetica' } as never)).toEqual(['unmapped context'])
    expect(refused(form([name]), null as never)).toEqual(['absent context'])
  })

  // A refusal reaches a host's log. A form's texts are no person's, but an
  // answer-like value in one could be, and the rule is the same as
  // health-core's: the path and the rule, never the value.
  test('never quotes a value of the form or the context', () => {
    const messages = toQuestionnaire(form([{ key: 'weight', type: 'number', min: 31415926535, step: 1 }]), { ...HOST, version: '27182818284' })
    expect(messages.ok).toBe(false)
    if (messages.ok) return
    for (const refusal of messages.refusals) {
      expect(refusal.message).not.toContain('31415926535')
      expect(refusal.message).not.toContain('27182818284')
    }
  })

  // The same, over every kind of refusal at once: formancy's validator's,
  // whose own messages quote values ("The earliest allowed value ... is
  // after the latest allowed ..."); each of the mapping's; and the
  // context's. Every value is synthetic and shaped like a person's -- a
  // name, a birth date, an identifier -- so finding one in a message or a
  // path means it was quoted.
  test('never quotes a value, in any refusal of any kind', () => {
    const values = ['Erika', 'Muster', '1987-02-28', '1987-02-29', '1999-12-31', '756.1234.5678.90', '31415926535', '27182818284', '07:41', 'Hans', 'Meier']
    const invalid = form([
      { key: 'born', type: 'date', earliest: '1999-12-31', latest: '1987-02-28' },
      { key: 'arrival', type: 'time', latest: '07:41:00' },
    ])
    const mapped = ruled(
      [
        { key: 'name', type: 'radio', label: { $t: 'name' }, options: [{ value: ' Erika Muster', label: 'Erika Muster' }] },
        { key: 'born', type: 'date', earliest: '1987-02-29' },
        { key: 'count', type: 'number', step: 1, max: 31415926535 },
        { key: 'ahv', type: 'text', pattern: '756\\.1234\\.5678\\.90' },
        { key: 'follow_up', type: 'text' },
        { key: 'reason', type: 'text' },
      ],
      [
        { target: 'follow_up', kind: 'visible', cel: "reason == 'Hans Meier'" },
        { target: 'reason', kind: 'visible', cel: 'count == 27182818284' },
        { target: 'name', kind: 'validate', cel: "name != 'Erika Muster'", code: 'Muster' },
      ],
    )
    const withI18n = { ...mapped, i18n: { defaultLocale: 'de-CH', messages: { 'de-CH': { name: 'Name von Erika Muster' }, fr: {} } } }
    const context = { base: 'https://forms.synthetic.invalid/Erika Muster', version: '27182818284', status: 'active' as const, languages: ['fr', 'Muster'] }
    const refusals = [invalid, withI18n].flatMap((schema) => {
      const result = toQuestionnaire(schema, schema === invalid ? HOST : { ...HOST, languages: ['fr'] })
      return result.ok ? [] : [...result.refusals]
    })
    const contextual = toQuestionnaire(form([name]), context)
    if (!contextual.ok) refusals.push(...contextual.refusals)
    // Every kind is here: formancy's, the mapping's, a primitive's, the context's.
    expect(new Set(refusals.map((refusal) => refusal.rule))).toEqual(
      new Set(['invalid', 'grammar', 'calendar', 'range', 'unmapped', 'missing', 'language-tag']),
    )
    for (const refusal of refusals) for (const value of values) expect(`${refusal.message} ${refusal.path}`).not.toContain(value)
  })

  // An empty item list is no list in FHIR JSON, which writeJson refuses;
  // formancy's validator accepts a form with no field, and R4 a
  // Questionnaire with no item.
  test('writes no item list for a form with no field', () => {
    const empty = exported(form([]))
    expect(empty).not.toHaveProperty('item')
    expect(() => writeJson(empty)).not.toThrow()
  })

  test('writes a page as a group holding its fields', () => {
    const paged = exported(form([{ key: 'step_one', type: 'page', label: 'Step one', fields: [{ key: 'note', type: 'static', label: 'Nothing to answer.' }] }]))
    expect(paged.item).toEqual([
      { linkId: 'step_one', text: 'Step one', type: 'group', item: [{ linkId: 'note', text: 'Nothing to answer.', type: 'display' }] },
    ])
  })

  // The answers' export walks each field beside the item it became; the
  // two are paired by their order, which itemsOf keeps. A pairing that
  // came out of step would answer one field's item with another's value,
  // so it throws, as a bug, rather than pair them anyway.
  test('pairs each field with its item, and throws when they are out of step', () => {
    const schema = form([name, { key: 'box', type: 'group', fields: [{ key: 'inside', type: 'text' }] }])
    const { roots } = placesOf(schema)
    const items = exported(schema).item ?? []
    expect(pairsOf(roots, items).map((pair) => [pair.item.linkId, pair.children.map((child) => child.item.linkId)])).toEqual([
      ['given_name', []],
      ['box', ['inside']],
    ])
    expect(() => pairsOf(roots, items.slice(1))).toThrow(/one per field/)
    expect(() => pairsOf(roots, [...items].reverse())).toThrow(/not its field/)
  })
})
