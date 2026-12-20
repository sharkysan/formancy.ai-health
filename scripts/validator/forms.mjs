// Synthetic formancy forms and submissions of them, whose Questionnaires
// and QuestionnaireResponses the validator gate judges (0005, 0006, 0007):
// what `@formancy/health-questionnaire`, as built, writes of them is the
// corpus's package output.
//
// Between them they hold every field type, rule and construct version 1
// maps (plan 8.1), and the submissions every answer type the package
// writes, which scripts/validator/corpus.test.mjs derives from the package
// itself and holds the forms and submissions to. Everything is made up: no
// person, no clinic, no real code, and no clinical logic -- the one
// computed field joins two names, and nothing scores, warns or suggests. A
// submission is what formancy's engine holds (`engine.value()`): a group's
// answers in an object, a repeater's rows each with formancy's `_id`, and
// a page's beside it.

/** A message id's text in Swiss German, French and Italian. */
const words = {
  'about.label': ['Angaben', 'Informations', 'Informazioni'],
  'given_name.label': ['Vorname', 'Prénom', 'Nome'],
  'given_name.description': ['Wie im Pass', 'Comme dans le passeport', 'Come nel passaporto'],
  'family_name.label': ['Nachname', 'Nom', 'Cognome'],
  'full_name.label': ['Vollständiger Name', 'Nom complet', 'Nome completo'],
  'history.label': ['Vorgeschichte', 'Antécédents', 'Anamnesi'],
  'history.placeholder': ['z. B. keine Operationen', 'p. ex. aucune opération', 'p. es. nessun intervento'],
  'weight.label': ['Gewicht in Kilogramm', 'Poids en kilogrammes', 'Peso in chilogrammi'],
  'weight_note.label': ['Bemerkung zum Gewicht', 'Remarque sur le poids', 'Nota sul peso'],
  'weight_note.placeholder': ['z. B. am Morgen gewogen', 'p. ex. pesé le matin', 'p. es. pesato al mattino'],
  'children.label': ['Anzahl Kinder', "Nombre d'enfants", 'Numero di figli'],
  'children.placeholder': ['z. B. 2', 'p. ex. 2', 'p. es. 2'],
  'consent.label': ['Einverstanden', "D'accord", "D'accordo"],
  'consent_detail.label': ['Einzelheiten', 'Détails', 'Dettagli'],
  'canton.label': ['Kanton', 'Canton', 'Cantone'],
  'canton.be': ['Bern', 'Berne', 'Berna'],
  'canton.vs': ['Wallis', 'Valais', 'Vallese'],
  'canton.ti': ['Tessin', 'Tessin', 'Ticino'],
  'canton_detail.label': ['Gemeinde im Tessin', 'Commune au Tessin', 'Comune in Ticino'],
  'urgency.label': ['Dringlichkeit', 'Urgence', 'Urgenza'],
  'urgency.routine': ['Normal', 'Normal', 'Normale'],
  'urgency.urgent': ['Dringend', 'Urgent', 'Urgente'],
  'urgent_reason.label': ['Grund der Dringlichkeit', "Motif de l'urgence", "Motivo dell'urgenza"],
  'topics.label': ['Themen', 'Thèmes', 'Temi'],
  'topics.a': ['Thema A', 'Thème A', 'Tema A'],
  'topics.b': ['Thema B', 'Thème B', 'Tema B'],
  'topics.c': ['Thema C', 'Thème C', 'Tema C'],
  'topics.none': ['Keines davon', 'Aucun de ceux-ci', 'Nessuno di questi'],
  'born.label': ['Geburtsdatum', 'Date de naissance', 'Data di nascita'],
  'arrival.label': ['Ankunftszeit', "Heure d'arrivée", "Ora d'arrivo"],
  'seen.label': ['Gesehen am', 'Vu le', 'Visto il'],
  'notice.label': ['Bitte vollständig ausfüllen.', 'Veuillez remplir entièrement.', 'Si prega di compilare completamente.'],
  'address.label': ['Adresse', 'Adresse', 'Indirizzo'],
  'address.description': ['Wo Sie wohnen', 'Où vous habitez', 'Dove abita'],
  'city.label': ['Ort', 'Localité', 'Località'],
  'contacts.label': ['Kontaktpersonen', 'Personnes de contact', 'Persone di contatto'],
  'contacts.description': ['Wen wir anrufen dürfen', 'Qui nous pouvons appeler', 'Chi possiamo chiamare'],
  'contact_name.label': ['Name', 'Nom', 'Nome'],
  'contact_calls.label': ['Anrufe pro Woche', 'Appels par semaine', 'Chiamate a settimana'],
  'contact_page.label': ['Kontakt', 'Contact', 'Contatto'],
  'contact_page.description': ['Wie wir Sie erreichen', 'Comment vous joindre', 'Come raggiungerla'],
  'contact_phone.label': ['Telefon', 'Téléphone', 'Telefono'],
  'contact_since.label': ['Kontakt seit', 'Contact depuis', 'Contatto da'],
  'history_detail.label': ['Einzelheiten zur Vorgeschichte', 'Détails des antécédents', "Dettagli dell'anamnesi"],
  'children_detail.label': ['Angaben zu den Kindern', 'Précisions sur les enfants', 'Dettagli sui figli'],
  'guardian.label': ['Gesetzliche Vertretung', 'Représentant légal', 'Rappresentante legale'],
  'early_arrival.label': ['Grund der frühen Ankunft', "Motif de l'arrivée matinale", "Motivo dell'arrivo anticipato"],
  'seen_detail.label': ['Bemerkung zum Datum', 'Remarque sur la date', 'Nota sulla data'],
  'site.label': ['Gewünschter Standort', 'Site souhaité', 'Sede desiderata'],
  'site_detail.label': ['Bemerkung zum Standort', 'Remarque sur le site', 'Nota sulla sede'],
}

const LOCALES = ['de-CH', 'fr', 'it']

/** The catalogues of `words`, one per locale. */
function catalogues() {
  return Object.fromEntries(LOCALES.map((locale, index) => [locale, Object.fromEntries(Object.entries(words).map(([id, texts]) => [id, texts[index]]))]))
}

const t = (id) => ({ $t: id })
const option = (value, id) => ({ value, label: t(id) })

/**
 * A referral intake, in spec 7, as formancy's admin writes every form,
 * written in Swiss German and translated into French and Italian: every
 * field type version 1 maps, a bound of each kind, each rule version 1
 * maps, each operator and answer type an enableWhen is written with, and a
 * page a skip rule walks past. It carries each property versions 5 to 7
 * add that the Questionnaire does not carry -- an autocomplete purpose,
 * a shuffle and a kept place, a number's grouping and decimals -- so the
 * validator judges what the package writes of a form that has them
 * (0022); a help text on a question, a group, a repeater and a page,
 * each a help item the validator judges in its place (0023), none on the
 * first page itself, whose items the broken entries name by index; an
 * example on a text, a long text and a number (0024); and a default of
 * every type an item starts with -- a hidden text, a decimal, a whole
 * number in a repeater, a tick box, a date, a time, a date and time and a
 * radio's option -- none on an option or an item the broken entries name
 * (0025); an option chosen alone, last in a list of ticks, which the
 * routine submission chooses by itself (0026); and a precision on a time,
 * to the second, and on a date and time, to the millisecond, each with
 * its bounds, default, rule and answer at its width, and on a date and
 * time on the contact page, to the second, which the urgent submission
 * answers (0027); and last on the first page, after every item the broken
 * entries name, a choice whose options a source the deployment names
 * holds, with a default, a condition on it and an answer in each
 * submission (0028).
 */
export const intake = {
  specVersion: '7',
  id: 'referral-intake',
  title: 'Zuweisung',
  model: {
    fields: [
      {
        key: 'about',
        type: 'page',
        label: t('about.label'),
        fields: [
          {
            key: 'given_name',
            type: 'text',
            label: t('given_name.label'),
            description: t('given_name.description'),
            required: true,
            minLength: 1,
            maxLength: 80,
            autocomplete: 'given-name',
          },
          { key: 'family_name', type: 'text', label: t('family_name.label'), maxLength: 80, autocomplete: 'family-name' },
          { key: 'full_name', type: 'text', label: t('full_name.label') },
          { key: 'history', type: 'textarea', label: t('history.label'), placeholder: t('history.placeholder'), maxLength: 2000 },
          { key: 'weight', type: 'number', label: t('weight.label'), min: 0.5, max: 300, default: 70.5, grouping: true, decimals: 2 },
          { key: 'weight_note', type: 'text', label: t('weight_note.label'), placeholder: t('weight_note.placeholder') },
          { key: 'children', type: 'number', label: t('children.label'), placeholder: t('children.placeholder'), step: 1, min: 0, max: 20, widget: 'slider' },
          { key: 'consent', type: 'checkbox', label: t('consent.label'), default: false },
          {
            key: 'canton',
            type: 'select',
            label: t('canton.label'),
            options: [option('BE', 'canton.be'), option('VS', 'canton.vs'), option('TI', 'canton.ti')],
          },
          { key: 'canton_detail', type: 'text', label: t('canton_detail.label') },
          { key: 'consent_detail', type: 'textarea', label: t('consent_detail.label') },
          {
            key: 'urgency',
            type: 'radio',
            label: t('urgency.label'),
            required: true,
            default: 'routine',
            options: [option('routine', 'urgency.routine'), option('urgent', 'urgency.urgent')],
          },
          {
            key: 'topics',
            type: 'selectboxes',
            label: t('topics.label'),
            required: true,
            minItems: 1,
            maxItems: 2,
            shuffle: true,
            options: [
              option('a', 'topics.a'),
              option('b', 'topics.b'),
              { ...option('c', 'topics.c'), keepPlace: true },
              { ...option('none', 'topics.none'), exclusive: true },
            ],
          },
          { key: 'urgent_reason', type: 'textarea', label: t('urgent_reason.label') },
          { key: 'born', type: 'date', label: t('born.label'), earliest: '1900-01-01', latest: '2026-10-17', default: '2000-01-01' },
          { key: 'arrival', type: 'time', label: t('arrival.label'), precision: 0, earliest: '07:00:00', latest: '18:30:00', default: '08:00:00' },
          {
            key: 'seen',
            type: 'datetime',
            label: t('seen.label'),
            precision: 3,
            earliest: '2026-01-01T00:00:00.000Z',
            default: '2026-01-01T08:00:00.000Z',
          },
          { key: 'campaign', type: 'hidden', default: 'spring' },
          { key: 'notice', type: 'static', label: t('notice.label') },
          {
            key: 'address',
            type: 'group',
            label: t('address.label'),
            description: t('address.description'),
            fields: [{ key: 'city', type: 'text', label: t('city.label') }],
          },
          {
            key: 'contacts',
            type: 'repeater',
            label: t('contacts.label'),
            description: t('contacts.description'),
            required: true,
            minItems: 1,
            maxItems: 5,
            fields: [
              { key: 'contact_name', type: 'text', label: t('contact_name.label'), required: true },
              { key: 'contact_calls', type: 'number', label: t('contact_calls.label'), step: 1, min: 0, max: 50, default: 1 },
            ],
          },
          // After every question they read, so that the indices the broken
          // entries name stay where they are: one enableWhen of each answer
          // type and operator the package writes.
          { key: 'history_detail', type: 'textarea', label: t('history_detail.label') },
          { key: 'children_detail', type: 'text', label: t('children_detail.label') },
          { key: 'guardian', type: 'text', label: t('guardian.label') },
          { key: 'early_arrival', type: 'text', label: t('early_arrival.label') },
          { key: 'seen_detail', type: 'text', label: t('seen_detail.label') },
          { key: 'site', type: 'select', label: t('site.label'), optionsSource: 'sites', default: 'north' },
          { key: 'site_detail', type: 'text', label: t('site_detail.label') },
        ],
      },
      {
        key: 'contact_page',
        type: 'page',
        label: t('contact_page.label'),
        description: t('contact_page.description'),
        fields: [
          { key: 'contact_phone', type: 'text', label: t('contact_phone.label') },
          { key: 'contact_since', type: 'datetime', label: t('contact_since.label'), precision: 0 },
        ],
      },
    ],
  },
  logic: {
    rules: [
      { target: 'full_name', kind: 'computed', cel: "given_name + ' ' + family_name" },
      { target: 'weight_note', kind: 'visible', cel: 'weight >= 150' },
      // Two equalities under &&: a `!=` under && is refused (0007), its
      // unanswered case being a nesting enableWhen has not.
      { target: 'consent_detail', kind: 'visible', cel: "consent == true && canton == 'BE'" },
      { target: 'canton_detail', kind: 'visible', cel: "canton == 'TI'" },
      { target: 'urgent_reason', kind: 'visible', cel: "urgency == 'urgent' || 'c' in topics" },
      { target: 'contact_page', kind: 'skip', cel: "urgency == 'routine'" },
      { target: 'history_detail', kind: 'visible', cel: "history != 'keine'" },
      { target: 'children_detail', kind: 'visible', cel: 'children > 2' },
      { target: 'guardian', kind: 'visible', cel: "born > '2008-10-17'" },
      { target: 'early_arrival', kind: 'visible', cel: "arrival <= '07:30:00'" },
      { target: 'seen_detail', kind: 'visible', cel: "seen < '2026-06-01T00:00:00.000Z'" },
      { target: 'site_detail', kind: 'visible', cel: "site == 'south'" },
    ],
  },
  i18n: { defaultLocale: 'de-CH', messages: catalogues() },
}

/** What the host says of the intake: published as version 3, active, in three languages. */
export const intakeContext = { base: 'https://forms.synthetic.invalid', version: '3', status: 'active', languages: LOCALES }

/**
 * The same kind of form in spec 1, which every later spec reads: plain
 * strings, no catalogue, not yet published.
 */
export const minimal = {
  specVersion: '1',
  id: 'minimal-v1',
  title: 'Minimal',
  model: {
    fields: [
      { key: 'reason', type: 'text', label: 'Reason', required: true },
      { key: 'weight', type: 'number', label: 'Weight in kilograms' },
      { key: 'consent', type: 'checkbox', label: 'Consent' },
      {
        key: 'colour',
        type: 'radio',
        label: 'Colour',
        options: [
          { value: 'red', label: 'Red' },
          { value: 'blue', label: 'Blue' },
        ],
      },
      {
        key: 'size',
        type: 'select',
        label: 'Size',
        options: [
          { value: 's', label: 'Small' },
          { value: 'l', label: 'Large' },
        ],
      },
      { key: 'born', type: 'date', label: 'Born' },
      { key: 'source', type: 'hidden' },
      { key: 'intro', type: 'static', label: 'A synthetic form.' },
      { key: 'box', type: 'group', label: 'Box', fields: [{ key: 'inside', type: 'text', label: 'Inside' }] },
      { key: 'rows', type: 'repeater', label: 'Rows', fields: [{ key: 'row_note', type: 'textarea', label: 'Note' }] },
      { key: 'last', type: 'page', label: 'Last', fields: [{ key: 'remarks', type: 'textarea', label: 'Remarks' }] },
    ],
  },
}

/** A form never published: no version, a draft. */
export const minimalContext = { base: 'https://forms.synthetic.invalid', status: 'draft' }

/**
 * What the host says of answers to the intake: completed, of a synthetic
 * patient, written down by a synthetic practitioner, at a time the host's
 * clock gave.
 */
export const intakeResponseContext = {
  questionnaire: intakeContext,
  status: 'completed',
  authored: '2026-10-17T10:00:00+02:00',
  subject: { reference: 'Patient/synthetic-1' },
  author: { reference: 'Practitioner/synthetic-2' },
  source: { reference: 'Patient/synthetic-1' },
}

/**
 * An urgent intake, every question answered and every rule's item shown:
 * each answer type the package writes, a group, a repeater's rows and the
 * contact page its skip rule leaves in.
 */
export const intakeUrgent = {
  given_name: 'Synthetic',
  family_name: 'Example',
  full_name: 'Synthetic Example',
  history: 'Nichts Besonderes',
  weight: 151.5,
  weight_note: 'Synthetische Bemerkung',
  children: 3,
  consent: true,
  canton: 'BE',
  consent_detail: 'Synthetische Einzelheiten',
  urgency: 'urgent',
  topics: ['a', 'c'],
  urgent_reason: 'Synthetischer Grund',
  born: '2010-05-04',
  arrival: '07:15:30',
  seen: '2026-03-01T09:00:00.250Z',
  campaign: 'synthetic-campaign',
  address: { city: 'Synthetische Stadt' },
  contacts: [
    { _id: 'r1', contact_name: 'Contact One', contact_calls: 2 },
    { _id: 'r2', contact_name: 'Contact Two' },
  ],
  history_detail: 'Synthetische Vorgeschichte',
  children_detail: 'Synthetische Angaben',
  guardian: 'Synthetic Guardian',
  early_arrival: 'Synthetischer Anlass',
  seen_detail: 'Synthetische Bemerkung',
  site: 'south',
  site_detail: 'Synthetischer Hinweis',
  contact_phone: '000 000 00 00',
  contact_since: '2025-12-01T08:30:15Z',
}

/**
 * A routine intake: what formancy holds and the response does not carry.
 * Unanswered fields absent, null or empty; a checkbox left false, which is
 * an answer; a row formancy padded and nobody filled; and a phone number
 * typed on the contact page before the answers made its skip rule walk
 * past it, which formancy keeps and R4 gives the disabled page no answer
 * for. And the detail of a history left empty, which `history != 'keine'`
 * shows in formancy, and the Questionnaire enables by its unanswered case:
 * without it, the validator calls the item disabled (0007); and the note on
 * a weight nobody gave, which `weight >= 150` shows in formancy, its error
 * failing open, and the Questionnaire enables the same way (0006).
 */
export const intakeRoutine = {
  given_name: 'Synthetic',
  family_name: null,
  history: '',
  weight_note: 'Synthetische Bemerkung',
  consent: false,
  canton: null,
  urgency: 'routine',
  topics: ['none'],
  arrival: null,
  campaign: 'synthetic-campaign',
  address: {},
  contacts: [{ _id: 'r1', contact_name: 'Contact One' }, { _id: 'r2' }],
  history_detail: 'Synthetische Vorgeschichte',
  site: 'north',
  contact_phone: '000 000 00 00',
}

/** What the host says of answers to the minimal form: completed, of nobody named, to the unpublished draft. */
export const minimalResponseContext = { questionnaire: minimalContext, status: 'completed', authored: '2026-10-17' }

/** Answers to the minimal form, one of each of its fields. */
export const minimalAnswers = {
  reason: 'Synthetic reason',
  weight: 72,
  consent: true,
  colour: 'blue',
  size: 's',
  born: '1990-01-01',
  source: 'synthetic-leaflet',
  box: { inside: 'Synthetic' },
  rows: [
    { _id: 'r1', row_note: 'One' },
    { _id: 'r2', row_note: 'Two' },
  ],
  remarks: 'Synthetic remarks',
}
