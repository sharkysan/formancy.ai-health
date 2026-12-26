/**
 * The Observations of what is open, as the page shows them (0047): which
 * of them the answer to a field is in, as the host's definitions say it, and
 * what one says at a glance, read from its own bytes and never from the
 * form or the answers.
 */
import { isFhirNumber, readJson, type FhirJson, type FhirJsonObject } from '@formancy/health-core'
import type { QuestionnaireContext } from '@formancy/health-questionnaire'
import type { ReadCode } from './read-out.js'

/** The Observation a field's answer is in: by its linkId, and as which of its components, where it is one. */
export interface ObservedIn {
  readonly linkId: string
  readonly component: number | undefined
}

/** Which Observation the answer to the field `key` is in; undefined where the host says it is none. */
export function observedIn(key: string, observations: QuestionnaireContext['observations'] = {}): ObservedIn | undefined {
  for (const [linkId, { components = {} }] of Object.entries(observations)) {
    if (linkId === key) return { linkId, component: undefined }
    const component = Object.keys(components).indexOf(key)
    if (component !== -1) return { linkId, component }
  }
  return undefined
}

/** What was observed, and what came of it: a value, or nothing, where it says why. */
export interface Measured {
  readonly code: ReadCode
  /** A number, its digits as written, in its unit; a choice by its option's text; a yes or no; any other as written. Undefined where the resource says that there is none. */
  readonly value: string | boolean | undefined
  /** Whether, of one there is none of, nobody was asked for it: a rule hid the question, or the form works it out. */
  readonly unasked: boolean
}

/** An Observation read: what it is of, and its value, or the value of each of its components. */
export interface Reading {
  readonly code: ReadCode
  readonly measured: readonly Measured[]
  /** Whether what was observed are its components, each by a code of its own. */
  readonly parted: boolean
  /** The path of the lines that say it: the value's member, or the components'. */
  readonly at: string
}

const objectOf = (value: FhirJson | undefined): FhirJsonObject | undefined =>
  typeof value === 'object' && value !== null && !Array.isArray(value) && !isFhirNumber(value) ? (value as FhirJsonObject) : undefined
const listOf = (value: FhirJson | undefined): readonly FhirJson[] => (Array.isArray(value) ? (value as readonly FhirJson[]) : [])
const textOf = (value: FhirJson | undefined): string | undefined => (typeof value === 'string' ? value : undefined)

function codeOf(holder: FhirJsonObject | undefined): ReadCode | undefined {
  const coding = objectOf(listOf(objectOf(holder?.['code'])?.['coding'])[0])
  const [system, code] = [textOf(coding?.['system']), textOf(coding?.['code'])]
  return system === undefined || code === undefined ? undefined : { system, code, display: textOf(coding?.['display']) }
}

/** The member an Observation, or one of its components, has its value in: R4 names each `value` and its type. */
const valueIn = (holder: FhirJsonObject | undefined): string | undefined => Object.keys(holder ?? {}).find((name) => /^value[A-Z]/.test(name))

/** A value as the page says it: a quantity, a concept by its coding's word or its code, or what it is written as. */
function valueOf(value: FhirJson | undefined): Measured['value'] {
  if (typeof value === 'string' || typeof value === 'boolean') return value
  const held = objectOf(value)
  const number = held?.['value']
  if (isFhirNumber(number)) {
    const unit = textOf(held?.['unit']) ?? ''
    // UCUM's 1 is a count's: three children, and not "3 1".
    return unit === '1' ? number.text : `${number.text} ${unit}`.trimEnd()
  }
  const coding = objectOf(listOf(held?.['coding'])[0])
  return textOf(coding?.['display']) ?? textOf(coding?.['code'])
}

function measuredOf(holder: FhirJsonObject | undefined): Measured | undefined {
  const code = codeOf(holder)
  if (code === undefined) return undefined
  const [absent] = listOf(objectOf(holder?.['dataAbsentReason'])?.['coding'])
  return { code, value: valueOf(holder?.[valueIn(holder) ?? '']), unasked: objectOf(absent)?.['code'] === 'not-asked' }
}

/** The Observation `json` holds, read; undefined where it says what this does not read, and its JSON alone stands. */
export function readingOf(json: string): Reading | undefined {
  const resource = objectOf(readJson(json))
  const whole = measuredOf(resource)
  if (whole === undefined) return undefined
  const components = listOf(resource?.['component'])
  if (components.length === 0)
    return whole.value === undefined ? undefined : { code: whole.code, measured: [whole], parted: false, at: valueIn(resource) ?? '' }
  const measured = components.map((each) => measuredOf(objectOf(each)))
  return measured.includes(undefined) ? undefined : { code: whole.code, measured: measured as Measured[], parted: true, at: 'component' }
}
