// The demo's measurements (0047): the second form the demo at
// formancy.ai/health/ opens, the answers it starts with, and what a
// synthetic host says of them -- which of its fields are observations, by
// which code and in which unit. The validator gate judges what the
// packages, as built, make of it (scripts/validator/corpus.mjs), and the
// demo's build hands the same data to the page, as it does the referral
// (demo-referral.mjs).
//
// Plain data, and nothing else: every value is one JSON carries as it is.
//
// Everything is made up, and nobody was measured. The codes are LOINC's for
// a body weight, a body height and a blood pressure, each recorded with its
// name in scripts/terminology.test.mjs, and the units UCUM's. Nothing is
// clinical: nothing computes a body mass index, scores, warns or suggests
// (CLAUDE.md, "No clinical logic"). The remark is no observation, so that
// the page has a field to show that of.

import { DEMO_LANGUAGES } from './demo-referral.mjs'

/** A message id's text in each of `DEMO_LANGUAGES`, in its order. */
const words = {
  'weight.label': ['Körpergewicht in Kilogramm', 'Poids en kilogrammes', 'Peso corporeo in chilogrammi', 'Body weight in kilograms'],
  'height.label': ['Körpergrösse in Zentimetern', 'Taille en centimètres', 'Statura in centimetri', 'Body height in centimetres'],
  'pressure.label': ['Blutdruck', 'Tension artérielle', 'Pressione arteriosa', 'Blood pressure'],
  // Each says that it is of the blood pressure: formancy draws a group's fields, and not its label.
  'systolic.label': [
    'Blutdruck, oberer Wert in mmHg',
    'Tension artérielle, valeur supérieure en mmHg',
    'Pressione arteriosa, valore superiore in mmHg',
    'Blood pressure, upper number in mmHg',
  ],
  'diastolic.label': [
    'Blutdruck, unterer Wert in mmHg',
    'Tension artérielle, valeur inférieure en mmHg',
    'Pressione arteriosa, valore inferiore in mmHg',
    'Blood pressure, lower number in mmHg',
  ],
  'remark.label': ['Bemerkung zur Messung', 'Remarque sur la mesure', 'Nota sulla misura', 'Remark on the measurement'],
}

const t = (id) => ({ $t: id })

/**
 * The lowest value of each number is 0, and none that a body has: the page
 * makes everything again at each digit, and of 141 the 1 and the 14 on the
 * way would each be refused.
 */
export const demoVitals = {
  specVersion: '4',
  id: 'demo-vitals',
  title: 'Messwerte',
  model: {
    fields: [
      { key: 'weight', type: 'number', label: t('weight.label'), required: true, min: 0, max: 400 },
      { key: 'height', type: 'number', label: t('height.label'), min: 0, max: 250, step: 1 },
      {
        key: 'pressure',
        type: 'group',
        label: t('pressure.label'),
        fields: [
          { key: 'systolic', type: 'number', label: t('systolic.label'), min: 0, max: 300, step: 1 },
          { key: 'diastolic', type: 'number', label: t('diastolic.label'), min: 0, max: 200, step: 1 },
        ],
      },
      { key: 'remark', type: 'textarea', label: t('remark.label'), maxLength: 500 },
    ],
  },
  i18n: {
    defaultLocale: 'de-CH',
    messages: Object.fromEntries(
      DEMO_LANGUAGES.map((language, index) => [language, Object.fromEntries(Object.entries(words).map(([id, texts]) => [id, texts[index]]))]),
    ),
  },
}

const loinc = (code, display) => [{ system: 'http://loinc.org', code, display }]
const MMHG = { code: 'mm[Hg]', text: 'mmHg' }

/** What the host says of the form: published as version 1, active, in the demo's four languages, and which of its fields are observations. */
export const demoVitalsContext = {
  base: 'https://forms.synthetic.invalid',
  version: '1',
  status: 'active',
  languages: DEMO_LANGUAGES,
  observations: {
    weight: { code: loinc('29463-7', 'Body weight'), category: 'vital-signs', unit: { code: 'kg', text: 'kg' } },
    height: { code: loinc('8302-2', 'Body height'), category: 'vital-signs', unit: { code: 'cm', text: 'cm' } },
    pressure: {
      code: loinc('85354-9', 'Blood pressure panel with all children optional'),
      category: 'vital-signs',
      components: {
        systolic: { code: loinc('8480-6', 'Systolic blood pressure'), unit: MMHG },
        diastolic: { code: loinc('8462-4', 'Diastolic blood pressure'), unit: MMHG },
      },
    },
  },
}

/** The answers it starts with, as formancy's engine holds them (`engine.value()`). */
export const demoVitalsAnswers = {
  weight: 72.5,
  height: 178,
  pressure: { systolic: 128, diastolic: 82 },
  remark: 'Synthetische Messung, an niemandem vorgenommen',
}

/** The response's own name, which every Observation says it is derived from: a lowercase urn:uuid of the demo's own. */
export const DEMO_VITALS_NAMES = {
  response: 'urn:uuid:5b7e2d14-9c3a-4f68-8e21-6a0d4c9b7f03',
  patient: 'urn:uuid:5b7e2d14-9c3a-4f68-8e21-6a0d4c9b7f02',
  role: 'urn:uuid:5b7e2d14-9c3a-4f68-8e21-6a0d4c9b7f05',
}

/** What the host says of the answers: completed, of the patient, written down by the author's role, at a time the host's clock gave. */
export const demoVitalsResponseContext = {
  questionnaire: demoVitalsContext,
  status: 'completed',
  authored: '2026-10-17T10:00:00+02:00',
  subject: { reference: DEMO_VITALS_NAMES.patient },
  author: { reference: DEMO_VITALS_NAMES.role },
}
