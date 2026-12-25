// The observations of the validator gate's corpus (0043): a synthetic form a
// practice would weigh a person with, what the host says each of its fields
// is, a submission of it, and what `@formancy/health-questionnaire`, as
// built, makes of the three -- the Questionnaire that says which items are
// observations, the response, and an Observation for each answer -- accepted;
// and an Observation with one thing the package refuses put back, so the gate
// shows why.
//
// Between them the answers are of every type an Observation has a value for
// here, which scripts/validator/corpus.test.mjs derives from the package. Two
// are vital signs of LOINC's, by R4's own profiles for them, which the
// validator holds an Observation of their code to without being asked, and
// each is recorded with its name in scripts/terminology.test.mjs; every other
// code is the synthetic host's own. No person, no measurement of anybody.

const LOINC = 'http://loinc.org'

/** The synthetic host's own codes, under a domain reserved for examples. */
const HOST = 'https://codes.synthetic.invalid/observations'

export const vitals = {
  specVersion: '7',
  id: 'vitals',
  title: 'Messwerte',
  model: {
    fields: [
      {
        key: 'measured',
        type: 'group',
        label: 'Gemessen',
        fields: [
          { key: 'weight', type: 'number', label: 'Körpergewicht in Kilogramm', min: 0.5, max: 400, required: true, description: 'Ohne Schuhe.' },
          { key: 'height', type: 'number', label: 'Körpergrösse in Zentimetern', min: 30, max: 250, step: 1 },
        ],
      },
      { key: 'smokes', type: 'checkbox', label: 'Raucht' },
      { key: 'cups', type: 'number', label: 'Tassen Kaffee am Tag', min: 0, step: 1 },
      { key: 'since', type: 'date', label: 'Beschwerden seit' },
      { key: 'last_meal', type: 'datetime', label: 'Letzte Mahlzeit' },
      { key: 'bedtime', type: 'time', label: 'Geht zu Bett um' },
      { key: 'remark', type: 'textarea', label: 'Bemerkung zur Messung' },
      {
        key: 'aids',
        type: 'selectboxes',
        label: 'Hilfsmittel',
        options: [
          { value: 'cane', label: 'Gehstock' },
          { value: 'walker', label: 'Rollator' },
        ],
      },
      { key: 'note', type: 'text', label: 'Notiz, die kein Messwert ist' },
    ],
  },
}

const own = (code, more = {}) => ({ code: [{ system: HOST, code }], category: 'survey', ...more })

export const vitalsContext = {
  base: 'https://forms.synthetic.invalid',
  version: '1',
  status: 'active',
  observations: {
    weight: { code: [{ system: LOINC, code: '29463-7', display: 'Body weight' }], category: 'vital-signs', unit: { code: 'kg', text: 'kg' } },
    height: { code: [{ system: LOINC, code: '8302-2', display: 'Body height' }], category: 'vital-signs', unit: { code: 'cm', text: 'cm' } },
    smokes: own('smokes'),
    cups: own('cups-a-day', { category: 'social-history', unit: { code: '/d', text: 'pro Tag' } }),
    since: own('complaints-since'),
    last_meal: own('last-meal'),
    bedtime: own('bedtime'),
    remark: own('remark'),
    aids: own('aids'),
  },
}

export const vitalsAnswers = {
  measured: { weight: 72.5, height: 178 },
  smokes: false,
  cups: 3,
  since: '2026-10-01',
  last_meal: '2026-10-17T05:30:00Z',
  bedtime: '22:30',
  remark: 'Synthetische Messung',
  aids: ['cane', 'walker'],
  note: 'Steht nur in den Antworten',
}

export const vitalsResponseContext = {
  questionnaire: vitalsContext,
  status: 'completed',
  authored: '2026-10-17T10:00:00+02:00',
  subject: { reference: 'Patient/synthetic-1' },
  author: { reference: 'PractitionerRole/synthetic-1' },
}

/** The response's own name, which the host gives it where it keeps it. */
export const vitalsResponse = { reference: 'QuestionnaireResponse/synthetic-vitals' }

const MMHG = { code: 'mm[Hg]', text: 'mmHg' }

/**
 * A form of groups that are one observation each (0046): a blood pressure,
 * with an observation of its own beside its two numbers,
 * held by R4's own profile for its code, and an interview, whose components
 * are of every type of answer a component has a value for here.
 */
export const panels = {
  specVersion: '7',
  id: 'panels',
  title: 'Messwerte in Gruppen',
  model: {
    fields: [
      {
        key: 'pressure',
        type: 'group',
        label: 'Blutdruck',
        fields: [
          { key: 'systolic', type: 'number', label: 'Oberer Wert in mmHg', min: 40, max: 300, step: 1 },
          { key: 'diastolic', type: 'number', label: 'Unterer Wert in mmHg', min: 20, max: 200, step: 1 },
          { key: 'arm', type: 'radio', label: 'Gemessen am', options: [{ value: 'left', label: 'linken Arm' }] },
        ],
      },
      {
        key: 'interview',
        type: 'group',
        label: 'Befragung',
        fields: [
          { key: 'sleeps', type: 'checkbox', label: 'Schläft durch' },
          { key: 'naps', type: 'number', label: 'Nickerchen am Tag', step: 1 },
          { key: 'worse_since', type: 'date', label: 'Schlechter seit' },
          { key: 'last_nap', type: 'datetime', label: 'Letztes Nickerchen' },
          { key: 'wakes', type: 'time', label: 'Wacht auf um' },
          { key: 'dreams', type: 'text', label: 'Träume' },
          {
            key: 'rested',
            type: 'radio',
            label: 'Fühlt sich',
            options: [
              { value: 'rested', label: 'ausgeruht' },
              { value: 'tired', label: 'müde' },
            ],
          },
        ],
      },
    ],
  },
}

const part = (code, more = {}) => ({ code: [{ system: HOST, code }], ...more })
const loinc = (code, display) => ({ code: [{ system: LOINC, code, display }] })

export const panelsContext = {
  base: 'https://forms.synthetic.invalid',
  version: '1',
  status: 'active',
  observations: {
    pressure: {
      ...loinc('85354-9', 'Blood pressure panel with all children optional'),
      category: 'vital-signs',
      components: {
        systolic: { ...loinc('8480-6', 'Systolic blood pressure'), unit: MMHG },
        diastolic: { ...loinc('8462-4', 'Diastolic blood pressure'), unit: MMHG },
      },
    },
    arm: own('measured-at', { category: 'exam' }),
    interview: own('interview', {
      components: {
        sleeps: part('sleeps-through'),
        naps: part('naps-a-day', { unit: { code: '/d', text: 'pro Tag' } }),
        worse_since: part('worse-since'),
        last_nap: part('last-nap'),
        wakes: part('wakes-at'),
        dreams: part('dreams'),
        rested: part('feels'),
      },
    }),
  },
}

export const panelsAnswers = {
  pressure: { systolic: 128, diastolic: 82, arm: 'left' },
  interview: {
    sleeps: true,
    naps: 1,
    worse_since: '2026-10-01',
    last_nap: '2026-10-16T12:30:00Z',
    wakes: '06:15',
    dreams: 'Synthetischer Traum',
    rested: 'tired',
  },
}

/** Half a blood pressure: its lower number unanswered. */
const panelsHalfAnswers = { pressure: { systolic: 128 } }

const panelsResponse = { reference: 'QuestionnaireResponse/synthetic-panels' }

/** The corpus entries of the groups that are one observation (0046). */
function panelOutput({ toObservations, toQuestionnaire, toQuestionnaireResponse }, copy) {
  const context = { ...vitalsResponseContext, questionnaire: panelsContext }
  const whole = made(toObservations(panels, panelsAnswers, context, panelsResponse)).observations
  const [half] = made(toObservations(panels, panelsHalfAnswers, context, panelsResponse)).observations
  const cut = copy(whole.find(({ linkId }) => linkId === 'pressure').observation)
  cut.component.pop()
  return [
    { file: 'questionnaire-panels.json', expect: 'accepted', definition: true, resource: made(toQuestionnaire(panels, panelsContext)).questionnaire },
    {
      file: 'questionnaireresponse-panels.json',
      expect: 'accepted',
      resource: made(toQuestionnaireResponse(panels, panelsAnswers, context)).questionnaireResponse,
    },
    ...whole.map(({ linkId, observation }) => ({ file: `observation-${linkId}.json`, expect: 'accepted', resource: observation })),
    { file: 'observation-pressure-half.json', expect: 'accepted', resource: half.observation },
    {
      file: 'observation-pressure-without-its-lower-number.json',
      why: "a blood pressure whose lower number nobody answered, left out and not said to be missing, which the package does not write: R4's profile asks for both components",
      expect: [
        { severity: 'error', id: 'Validation_VAL_Profile_Minimum', expression: 'Observation' },
        { severity: 'error', id: 'Validation_VAL_Profile_Minimum_SLICE', expression: 'Observation' },
      ],
      resource: cut,
    },
  ]
}

/** What `result` made, or a throw: the gate stops on a refusal, which is the package refusing what the corpus says it writes. */
export function made(result) {
  if (!result.ok) throw new Error(`the package refused what the corpus is made of: ${result.refusals.map((refusal) => refusal.message).join('; ')}`)
  return result
}

/** The corpus entries of the observations, built with health-core's exports and health-questionnaire's; `copy` makes one to break. */
export function observationOutput({ code, decimal }, questionnaire, copy) {
  const { toObservations, toQuestionnaire, toQuestionnaireResponse } = questionnaire
  const { observations } = made(toObservations(vitals, vitalsAnswers, vitalsResponseContext, vitalsResponse))
  const counted = new Map()
  const weight = observations.find(({ linkId }) => linkId === 'weight').observation
  const broken = (change) => {
    const resource = copy(weight)
    change(resource)
    return resource
  }
  return [
    { file: 'questionnaire-vitals.json', expect: 'accepted', definition: true, resource: made(toQuestionnaire(vitals, vitalsContext)).questionnaire },
    {
      file: 'questionnaireresponse-vitals.json',
      expect: 'accepted',
      resource: made(toQuestionnaireResponse(vitals, vitalsAnswers, vitalsResponseContext)).questionnaireResponse,
    },
    ...observations.map(({ linkId, observation }) => {
      const nth = (counted.get(linkId) ?? 0) + 1
      counted.set(linkId, nth)
      return { file: `observation-${linkId.replaceAll('_', '-')}${nth === 1 ? '' : `-${String(nth)}`}.json`, expect: 'accepted', resource: observation }
    }),
    {
      file: 'observation-weight-without-unit.json',
      why: "a weight whose quantity has no unit, which the package refuses to make: R4's profile of body weight asks for the unit, its system and its code",
      expect: [{ severity: 'error', id: 'Validation_VAL_Profile_Minimum', expression: 'Observation.value.ofType(Quantity)' }],
      resource: broken((resource) => {
        const { value } = resource.valueQuantity
        resource.valueQuantity = { value }
      }),
    },
    {
      file: 'observation-weight-in-centimetres.json',
      why: "a weight counted in centimetres, which the package writes where a host says so: R4's profile of body weight binds the unit to those of a weight, and nothing here does",
      expect: [
        { severity: 'error', id: 'UNABLE_TO_INFER_CODESYSTEM', expression: 'Observation.value.ofType(Quantity).code' },
        { severity: 'error', id: 'Terminology_TX_NoValid_16', expression: 'Observation.value.ofType(Quantity).code' },
      ],
      resource: broken((resource) => {
        resource.valueQuantity = { ...resource.valueQuantity, unit: 'cm', code: code('cm', 'corpus') }
      }),
    },
    {
      file: 'observation-decimal-value.json',
      why: "a number written as a decimal value, which R4's Observation does not have; the vital signs profile finds no value either",
      expect: [
        { severity: 'error', code: 'structure', expression: 'Observation' },
        { severity: 'error', id: 'http://hl7.org/fhir/StructureDefinition/vitalsigns#vs-2', expression: 'Observation' },
      ],
      resource: broken((resource) => {
        delete resource.valueQuantity
        resource.valueDecimal = decimal('72.5', 'corpus')
      }),
    },
    {
      file: 'observation-performed-by-a-device.json',
      why: 'a device as the performer, which may author a response and which R4 does not let perform an observation',
      expect: [{ severity: 'error', id: 'Reference_REF_WrongTarget', expression: 'Observation.performer[0]' }],
      resource: broken((resource) => {
        resource.performer = [{ reference: 'Device/synthetic-1', type: code('Device', 'corpus') }]
      }),
    },
    ...panelOutput(questionnaire, copy),
  ]
}
