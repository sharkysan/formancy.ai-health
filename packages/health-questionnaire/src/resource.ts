/**
 * The Questionnaire this package writes, typed with health-core's
 * primitives (0004: resources are typed by the packages that build them).
 *
 * Only what the mapping writes is here: an element this package never
 * writes is not typed, so a type here is a claim that something writes it.
 * Every number is a FhirNumber, so `writeJson` writes the resource as it
 * stands and `JSON.stringify` cannot. The names are R4's
 * (https://hl7.org/fhir/R4/questionnaire.html, read on 17 October 2026),
 * in the order R4 lists them, which is the order they are written in.
 */
import type { FhirCode, FhirDate, FhirDateTime, FhirDecimal, FhirInteger, FhirTime, FhirUri } from '@formancy/health-core'
import type { QuestionnaireResponseAnswer } from './response-resource.js'

/** An extension as this package writes them: a value, with its translations where it is a text, or the parts of a translation. */
export type Extension = {
  readonly url: string
  readonly extension?: readonly Extension[]
  readonly valueBoolean?: boolean
  readonly valueCode?: FhirCode
  readonly valueCodeableConcept?: CodeableConcept
  readonly valueCoding?: Coding
  readonly valueDate?: FhirDate
  readonly valueDateTime?: FhirDateTime
  readonly valueDecimal?: FhirDecimal
  readonly valueInteger?: FhirInteger
  readonly valueString?: string
  readonly _valueString?: PrimitiveElement
  readonly valueTime?: FhirTime
}

/** What a primitive carries beside its value: here, only its translations. */
export type PrimitiveElement = {
  readonly extension: readonly Extension[]
}

export type Coding = {
  readonly system: FhirUri
  readonly code: FhirCode
  readonly display?: string
  readonly _display?: PrimitiveElement
}

/** A concept by its codings: an item control's one, or an observation's category. */
export type CodeableConcept = {
  readonly coding: readonly Coding[]
}

/** One condition of `enableWhen`, with the answer of the type its question has. */
export type EnableWhen = {
  readonly question: string
  readonly operator: FhirCode
  readonly answerBoolean?: boolean
  readonly answerDecimal?: FhirDecimal
  readonly answerInteger?: FhirInteger
  readonly answerDate?: FhirDate
  readonly answerDateTime?: FhirDateTime
  readonly answerTime?: FhirTime
  readonly answerString?: string
  readonly answerCoding?: Coding
}

export type AnswerOption = {
  readonly extension?: readonly Extension[]
  readonly valueCoding: Coding
  readonly initialSelected?: boolean
}

/**
 * A value an item starts with: an answer as the response writes it
 * (response-resource.ts). A coding only on an item whose answers come from
 * a value set (0028): a listed choice's is its option selected, R4's que-11
 * allowing no initial beside answerOption (0025).
 */
export type Initial = QuestionnaireResponseAnswer

export type QuestionnaireItem = {
  readonly extension?: readonly Extension[]
  readonly linkId: string
  /** What the item asks for, by the host's codes, where it says its answer is an observation (0043). */
  readonly code?: readonly Coding[]
  readonly text?: string
  readonly _text?: PrimitiveElement
  readonly type: FhirCode
  readonly enableWhen?: readonly EnableWhen[]
  readonly enableBehavior?: FhirCode
  readonly required?: boolean
  readonly repeats?: boolean
  readonly readOnly?: boolean
  readonly maxLength?: FhirInteger
  readonly answerValueSet?: FhirUri
  readonly answerOption?: readonly AnswerOption[]
  readonly initial?: readonly Initial[]
  readonly item?: readonly QuestionnaireItem[]
}

export type Questionnaire = {
  readonly resourceType: 'Questionnaire'
  readonly meta: { readonly profile: readonly string[] }
  readonly language?: FhirCode
  readonly extension?: readonly Extension[]
  readonly url: FhirUri
  readonly version?: string
  readonly title: string
  readonly status: FhirCode
  readonly item?: readonly QuestionnaireItem[]
}

/**
 * The profile every Questionnaire here claims, with the version of SDC the
 * validator gate judges it against (docs/release/ig-packages.json): a
 * claim names the guide and its version (0005). The gate holds the claim
 * on every Questionnaire the corpus has this package write.
 */
export const SDC_QUESTIONNAIRE = 'http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire|4.0.0'

/**
 * SDC's profile of the observation-based extraction, claimed beside the
 * other where the host says a field is an observation (0043).
 */
export const SDC_EXTRACT_OBSERVATIONS = 'http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-extr-obsn|4.0.0'

/** The extensions the mapping writes, R4 core's and, for an observation, SDC's, by their canonical. Never fetched. */
export const EXTENSION = {
  entryFormat: 'http://hl7.org/fhir/StructureDefinition/entryFormat',
  hidden: 'http://hl7.org/fhir/StructureDefinition/questionnaire-hidden',
  itemControl: 'http://hl7.org/fhir/StructureDefinition/questionnaire-itemControl',
  maxOccurs: 'http://hl7.org/fhir/StructureDefinition/questionnaire-maxOccurs',
  maxValue: 'http://hl7.org/fhir/StructureDefinition/maxValue',
  minLength: 'http://hl7.org/fhir/StructureDefinition/minLength',
  minOccurs: 'http://hl7.org/fhir/StructureDefinition/questionnaire-minOccurs',
  minValue: 'http://hl7.org/fhir/StructureDefinition/minValue',
  observationCategory: 'http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-observation-extract-category',
  observationExtract: 'http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-observationExtract',
  optionExclusive: 'http://hl7.org/fhir/StructureDefinition/questionnaire-optionExclusive',
  translation: 'http://hl7.org/fhir/StructureDefinition/translation',
  unit: 'http://hl7.org/fhir/StructureDefinition/questionnaire-unit',
  versionAlgorithm: 'http://hl7.org/fhir/StructureDefinition/artifact-versionAlgorithm',
} as const

/**
 * R4's code system of item controls, whose codes say how an item is
 * drawn. The mapping writes one, `help`, and no other: SDC's `page` is
 * not in R4's, and the validator refuses it (items.ts).
 */
export const ITEM_CONTROL = 'http://hl7.org/fhir/questionnaire-item-control'

/** R4's code system of observation categories, whose codes a host chooses from (observations.ts). */
export const OBSERVATION_CATEGORY = 'http://terminology.hl7.org/CodeSystem/observation-category'

/** The Unified Code for Units of Measure, the system a quantity's unit is coded in. */
export const UCUM = 'http://unitsofmeasure.org'

/** The code system of `versionAlgorithm`'s codes. */
export const VERSION_ALGORITHM = 'http://hl7.org/fhir/version-algorithm'
