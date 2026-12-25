/**
 * The Observation this package writes, typed with health-core's primitives
 * as the other resources here are (0004): only what extract.ts writes, in
 * the order R4 lists it, which is the order it is written in
 * (https://hl7.org/fhir/R4/observation.html, read on 24 December 2026).
 */
import type { FhirCode, FhirDate, FhirDateTime, FhirDecimal, FhirInstant, FhirInteger, FhirTime, FhirUri } from '@formancy/health-core'
import type { Reference, ResponseCoding } from './response-resource.js'

/** A concept by its codings, as the host or the form's option gives them. */
export type Concept = {
  readonly coding: readonly ResponseCoding[]
}

/** A number in its unit: UCUM's code, and the unit as a person reads it. */
export type Quantity = {
  readonly value: FhirDecimal | FhirInteger
  readonly unit: string
  readonly system: FhirUri
  readonly code: FhirCode
}

/** The one value an Observation has, of the types R4 gives it. R4's valueInteger is none of them: a number here has its unit (0043). */
export type ObservationValue = {
  readonly valueQuantity?: Quantity
  readonly valueCodeableConcept?: Concept
  readonly valueString?: string
  readonly valueBoolean?: boolean
  readonly valueTime?: FhirTime
  readonly valueDateTime?: FhirDateTime | FhirDate
}

/** One of an Observation's components: what it is of, and its value, or why it has none. */
export type ObservationComponent = {
  readonly code: Concept
  readonly dataAbsentReason?: Concept
} & ObservationValue

export type Observation = {
  readonly resourceType: 'Observation'
  readonly status: FhirCode
  readonly category?: readonly Concept[]
  readonly code: Concept
  readonly subject: Reference
  readonly effectiveDateTime: FhirDateTime
  readonly issued?: FhirInstant
  readonly performer?: readonly Reference[]
  readonly derivedFrom: readonly Reference[]
  readonly component?: readonly ObservationComponent[]
} & ObservationValue
