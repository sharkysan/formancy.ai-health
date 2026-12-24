/** The page in English. */
import type { Words } from './index.js'

export const en = {
  name: 'English',
  language: 'Language',
  skip: 'Skip to the demo',
  title: 'Formancy Health – Demo',
  lead: 'Formancy Health exports formancy forms, a person’s answers to them and the PDFs Formancy Report renders as resources of the HL7® FHIR® standard, shaped to a country’s profiles: so far, Switzerland’s CH Core and CH ORF. Here it runs in your browser, on a synthetic referral.',
  banner:
    'This demo runs on synthetic data, and real patient data does not belong in it. What you type is turned into FHIR resources here, in your browser: this page sends it nowhere and keeps none of it, so reloading or closing the page loses your answers.',
  formancy: { 'form.submit': 'To the resources' },
  home: 'To formancy.ai',
  views: { label: 'View', fields: 'Fields', fill: 'Fill in' },
  example: { label: 'Example', sample: 'Referral' },
  form: {
    heading: 'The form',
    sample: 'The sample, unchanged: CI’s validator gate judges these very resources, byte for byte.',
    changed: 'Changed by you, and not validated: the QuestionnaireResponse and the CH ORF document.',
    broken: 'This example is wrong in one place, on purpose.',
    reset: 'Reset',
  },
  verdict: {
    made: 'Everything is made: the Questionnaire, the answers, the CH ORF document and the letter.',
    refused: {
      questionnaire: (count) => (count === 1 ? 'No Questionnaire: one place is refused.' : `No Questionnaire: ${String(count)} places are refused.`),
      response: (count) =>
        count === 1 ? 'No QuestionnaireResponse: one answer is refused.' : `No QuestionnaireResponse: ${String(count)} answers are refused.`,
      document: (count) => (count === 1 ? 'No CH ORF document: one detail is refused.' : `No CH ORF document: ${String(count)} details are refused.`),
      letter: (count) =>
        count === 1 ? 'No document of the letter: one detail is refused.' : `No document of the letter: ${String(count)} details are refused.`,
    },
    toPlace: 'To the place',
    toNextPlace: 'To the next place',
  },
  places: { form: 'The form as a whole', context: 'Details of the referral', letter: 'The letter' },
  list: {
    heading: 'The fields',
    field: 'Field',
    fromForm: 'There is no Questionnaire, so the list shows the form’s own fields.',
  },
  why: {
    version: 'Nothing here reads this version of the form spec.',
    unmapped: 'The Questionnaire has nothing that says this.',
    required: 'The question is required and has no answer.',
    bound: 'The answer is outside what the question allows.',
    grammar: 'The answer does not have the form its type asks for.',
    'check-digit': 'The check digit does not fit the other digits.',
    mismatch: 'The PDF says something else of itself than is declared of it.',
    other: 'The package refuses this place.',
  },
  results: {
    label: 'Result',
    tabs: { questionnaire: 'Questionnaire', response: 'Answers', document: 'CH ORF document', letter: 'Letter' },
    show: 'See the result',
    previous: 'Previous field',
    next: 'Next field',
    close: 'Close',
    placeInForm: 'The place in the form',
    translations: (count) => (count === 1 ? '1 translation' : `${String(count)} translations`),
    long: (letters) => `show all of it (${letters} characters)`,
    copy: 'Copy the JSON',
    copied: 'Copied',
    notCopied: 'Copying does not work here. Download the file instead.',
    fresh: (count) => (count === 1 ? 'One line is new from your last change.' : `${String(count)} lines are new from your last change.`),
  },
  resources: {
    asJson: (resource) => `${resource} as JSON`,
    download: (file) => `Download ${file}`,
    madeBy: (maker) => `Made by ${maker}.`,
    corpus: (file) => `It is the corpus entry ${file}, byte for byte.`,
    refusedBy: (maker) => `Refused by ${maker}:`,
    failed: 'The package failed with an error it does not refuse with, and nothing was made.',
  },
  questionnaire: { heading: 'The Questionnaire' },
  readOut: {
    type: 'Type',
    types: {
      group: 'a group of items',
      display: 'a text to read, with no answer',
      boolean: 'yes or no',
      decimal: 'a number',
      integer: 'a whole number',
      date: 'a date',
      dateTime: 'a date and a time',
      time: 'a time of day',
      string: 'a short text',
      text: 'a longer text',
      choice: 'a choice among options',
    },
    required: 'Required',
    repeats: 'Repeats',
    yes: 'yes',
    no: 'no',
    options: 'Options',
    fromValueSet: 'From the ValueSet',
    shownWhen: 'Shown when',
    joined: { all: 'all of these hold:', any: 'at least one of these holds:' },
    is: 'is',
    isNot: 'is not',
    answered: 'is answered',
    unanswered: 'is not answered',
    numbers: { '>': 'is more than', '<': 'is less than', '>=': 'is at least', '<=': 'is at most' },
    moments: { '>': 'is after', '<': 'is before', '>=': 'is at the earliest', '<=': 'is at the latest' },
    noText: 'No text',
    untranslated: (language) => `not translated into English in the Questionnaire: its own text, in ${language}`,
    unnamedLanguage: 'not translated into English in the Questionnaire: its own text, in a language it does not name',
    toField: 'To the field in the form',
    toFieldOf: (field) => `To the field in the form: ${field}`,
    notShown: 'The form does not show this field just now.',
    unread: 'This page cannot read the Questionnaire out. Its JSON is beside this list, as it was written, and the list shows the form’s own fields.',
  },
  response: {
    heading: 'The answers, as a QuestionnaireResponse',
    notMade: 'Not made: the form is refused, and without a Questionnaire there are no answers to it.',
  },
  document: {
    heading: 'The referral, as a CH ORF document',
    notMade: 'Not made: a CH ORF document carries the QuestionnaireResponse, and there is none.',
  },
  letter: {
    heading: 'The letter, as a document',
    intro: (report) =>
      `The corpus’s synthetic letter, which Formancy Report ${report} rendered as PDF/A-2b when this page was built. It does not change with your answers; the document Bundle around it is made here, in your browser.`,
    placement: 'Where the PDF’s bytes go',
    data: 'In the DocumentReference’s attachment',
    binary: 'In a Binary beside it',
  },
  refused: {
    cases: {
      version: { heading: 'A form in a spec version nothing here reads', what: 'The form says it is written in version 8 of formancy’s spec.' },
      unmapped: {
        heading: 'A rule the mapping cannot say',
        what: 'The form shows the language to interpret only when an interpreter is needed and the patient’s language is not German: a != under &&, which an SDC enableWhen cannot say for a question left unanswered.',
      },
      ahv: {
        heading: 'An AHV number whose check digit is wrong',
        what: 'The patient carries an AHV number whose last digit is not the one its other digits give.',
      },
      gln: { heading: 'A GLN whose check digit is wrong', what: 'The practitioner’s GLN ends in a digit its other digits do not give.' },
      'not-pdfa': {
        heading: 'The plain letter declared PDF/A-2b',
        what: 'The letter’s PDF, drawn without Report’s PDF/A option, is declared PDF/A-2b and names Formancy Report as its producer; its own metadata does not say PDF/A-2b.',
      },
    },
  },
  about: {
    heading: 'About this demo',
    evaluation: 'This demo is for evaluating the software, not for patient care.',
    making: (formancy) =>
      `The form is a synthetic referral, drawn by formancy’s React renderer ${formancy}. It is what becomes the Questionnaire: each field an item, its key the item’s linkId. Each resource is made here, in your browser, by the package named with it. A package that refuses says why in English: this page shows its refusal as it is, and before it, what it means.`,
    reading:
      'The fields are read from the JSON beside them, the resource health-questionnaire wrote, not from the form: each item in its order and nesting, its text in this page’s language, its type, whether it is required or repeats, its options, and when it is shown. The rest is in the JSON alone, among it whether an item is read-only or hidden, its length and bounds, and how often it may be answered. Only where the package refuses the form does the list show the form’s own fields. This is no FHIR renderer and validates nothing: Formancy Health makes Questionnaires of formancy forms, and draws none.',
    questionnaire:
      'An SDC Questionnaire of the form: its items in the form’s four languages, its title in the one language the form gives it. It does not depend on the answers.',
    document:
      'The referral and its answers as a CH ORF document. Its patient, author and order are synthetic and fixed: no field asks for an identifier. It carries the Questionnaire by its canonical, not inside, and no PDF: the letter is a document of its own.',
    purpose: 'Formancy Health says what it is not in one sentence, in English, which this page shows as its rules hold it:',
    conformance: (v) =>
      `What this shows, and what it does not. In CI, the HL7 FHIR validator ${v.validator} checks the resources this code makes of a synthetic test corpus, offline: the Questionnaire against SDC ${v.sdc} on FHIR R4 ${v.r4}; the QuestionnaireResponse against its Questionnaire, SDC ${v.sdc} and CH ORF ${v.chOrf}’s profile for a response, and the CH ORF document against CH ORF ${v.chOrf} and CH Core ${v.chCore}, with CH Term ${v.chTerm}; the letter’s document Bundles against FHIR R4 ${v.r4}. veraPDF ${v.verapdf} judges the letter’s PDF, decoded from its document Bundles, as PDF/A-2b, and a plain control as not. CI’s validator gate fails when the validator finds an error, or a warning its register does not accept with a reason. The sample answers this page starts from are in that corpus, and so is every resource as it is shown before you change anything. What you enter here is not validated: this page runs no validator, and a document made of your input may not conform. Offline, the validator checks codes only against the code systems those packages hold: a LOINC or SNOMED CT code, and a language tag, are not checked. This is not a certification, and not an endorsement by HL7 or HL7 Switzerland.`,
    register: 'The warnings the register accepts, and why',
    affiliation:
      'CH Core and CH ORF are implementation guides published by HL7 Switzerland. Formancy Health is not affiliated with, endorsed or certified by HL7, HL7 Switzerland or eHealth Suisse.',
    licence: 'Formancy Health is source-available: free to read, evaluate and develop with, paid in production. It is not open source.',
  },
  footer: {
    repository: 'The repository',
    licence: 'The licence',
    notices: 'Third-party licences and notices',
    legal: 'Legal notice',
    privacy: 'Privacy notice',
  },
  broken: 'The demo stopped with an error, and nothing more is made. Reloading the page starts it again.',
} satisfies Words
