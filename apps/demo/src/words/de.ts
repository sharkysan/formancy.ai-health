/** The page in Swiss German: Swiss orthography, so no ß, and "Sie", as a form addresses a stranger. */
import type { Words } from './index.js'
import { languageName } from './language-name.js'

export const de = {
  name: 'Deutsch',
  language: 'Sprache',
  skip: 'Zur Demo springen',
  title: 'Formancy Health – Demo',
  lead: 'Formancy Health exportiert formancy-Formulare, die Antworten einer Person darauf und die PDFs von Formancy Report als Ressourcen des HL7® FHIR®-Standards, zugeschnitten auf die Profile eines Landes: bisher CH Core und CH ORF der Schweiz. Hier läuft es in Ihrem Browser, an einer erfundenen Zuweisung, an erfundenen Messwerten oder an Ihrem eigenen Formular.',
  banner:
    'Diese Demo läuft mit erfundenen Daten, und echte Patientendaten gehören nicht hinein. Was Sie eingeben oder öffnen, wird hier in Ihrem Browser in FHIR-Ressourcen umgewandelt: Diese Seite sendet es nirgendwohin und behält nichts davon. Laden Sie die Seite neu oder schliessen Sie sie, ist es weg.',
  formancy: { 'form.submit': 'Zu den Ressourcen' },
  home: 'Zu formancy.ai',
  views: { label: 'Ansicht', fields: 'Felder', fill: 'Ausfüllen', compare: 'Vergleichen' },
  example: { label: 'Beispiel', sample: 'Zuweisung', vitals: 'Messwerte', own: (title) => `Ihr Formular: ${title}` },
  open: {
    button: 'Formular öffnen',
    heading: 'Ihr Formular öffnen',
    file: 'JSON-Datei wählen',
    orLetGo: 'oder irgendwo auf der Seite loslassen',
    paste: 'Oder das JSON hier einfügen',
    go: 'Öffnen',
    stays: 'Das Formular bleibt in diesem Browser: Diese Seite sendet es nirgendwohin und behält es nicht. Echte Patientendaten gehören nicht hinein.',
    letGo: 'Formular hier loslassen',
    why: {
      long: 'Das ist zu gross oder zu tief verschachtelt für diese Seite.',
      json: 'Das ist kein JSON.',
      form: 'Dieses JSON ist kein formancy-Formular: Es hat kein „model“.',
      unread: 'Der Browser kann die Datei nicht lesen.',
    },
  },
  details: {
    heading: 'Angaben zum Questionnaire',
    intro:
      'Das sagt ein Formular nicht von sich. In Ihrer Anwendung gibt es der Aufruf mit. Dazu gehört auch, welche Felder Observations sind: Danach fragt diese Seite nicht.',
    base: 'Basis der Canonicals',
    baseIs: 'Ein Name, unter dem Ihre Definitionen stehen. Niemand ruft ihn ab.',
    version: 'Version',
    versionIs: 'Die Nummer der veröffentlichten Version; leer, solange es keine gibt.',
    status: 'Status',
    statuses: { draft: 'Entwurf (draft)', active: 'Aktiv (active)', retired: 'Zurückgezogen (retired)', unknown: 'Unbekannt (unknown)' },
    languages: 'Weitere Sprachen',
    languagesAre: 'Jeder Text muss in jeder davon stehen. Mit Komma getrennt, zum Beispiel fr, it.',
    apply: 'Übernehmen',
    change: 'Angaben ändern',
  },
  form: {
    heading: 'Das Formular',
    sample: 'Beispiel, unverändert: Das Validator-Gate der CI prüft genau diese Ressourcen, Byte für Byte.',
    changed: 'Von Ihnen geändert und nicht validiert: QuestionnaireResponse und CH-ORF-Dokument.',
    remeasured: 'Von Ihnen geändert und nicht validiert: die QuestionnaireResponse und jede Observation, die sich geändert hat.',
    broken: 'Dieses Beispiel ist mit Absicht an einer Stelle falsch.',
    own: 'Ihr Formular. Was daraus entsteht, prüft hier kein Validator.',
    undrawn: 'formancy kann dieses Formular hier nicht zeichnen.',
    reset: 'Zurücksetzen',
  },
  verdict: {
    made: 'Alles erstellt: Questionnaire, Antworten, CH-ORF-Dokument und Brief.',
    observed: (count) =>
      count === 1
        ? 'Alles erstellt: Questionnaire, Antworten und eine Observation.'
        : `Alles erstellt: Questionnaire, Antworten und ${String(count)} Observations.`,
    refused: {
      questionnaire: (count) =>
        count === 1 ? 'Kein Questionnaire: Eine Stelle wird abgelehnt.' : `Kein Questionnaire: ${String(count)} Stellen werden abgelehnt.`,
      response: (count) =>
        count === 1 ? 'Keine QuestionnaireResponse: Eine Antwort wird abgelehnt.' : `Keine QuestionnaireResponse: ${String(count)} Antworten werden abgelehnt.`,
      observations: (count) =>
        count === 1 ? 'Keine Observations: Eine Angabe wird abgelehnt.' : `Keine Observations: ${String(count)} Angaben werden abgelehnt.`,
      document: (count) =>
        count === 1 ? 'Kein CH-ORF-Dokument: Eine Angabe wird abgelehnt.' : `Kein CH-ORF-Dokument: ${String(count)} Angaben werden abgelehnt.`,
      letter: (count) =>
        count === 1 ? 'Kein Dokument des Briefs: Eine Angabe wird abgelehnt.' : `Kein Dokument des Briefs: ${String(count)} Angaben werden abgelehnt.`,
    },
    own: {
      made: 'Erstellt: Questionnaire und Antworten.',
      missing: (count) =>
        count === 1
          ? 'Questionnaire erstellt. In den Antworten fehlt noch eine Pflichtantwort.'
          : `Questionnaire erstellt. In den Antworten fehlen noch ${String(count)} Pflichtantworten.`,
    },
    toPlace: 'Zur Stelle',
    toNextPlace: 'Zur nächsten Stelle',
  },
  places: { form: 'Das Formular als Ganzes', details: 'Angaben zum Questionnaire', context: 'Angaben zur Zuweisung', letter: 'Der Brief' },
  list: {
    heading: 'Die Felder',
    field: 'Feld',
    fromForm: 'Es gibt keinen Questionnaire. Die Liste zeigt darum die Felder des Formulars.',
    find: 'Feld suchen',
    none: 'Kein Feld heisst so.',
  },
  why: {
    version: 'Nichts hier liest diese Version der Formular-Spec.',
    unmapped: 'Dafür gibt es im Questionnaire nichts Entsprechendes.',
    required: 'Die Frage ist Pflicht und hat keine Antwort.',
    bound: 'Die Antwort liegt ausserhalb dessen, was die Frage zulässt.',
    grammar: 'Die Angabe hat nicht die Form, die ihr Typ verlangt.',
    range: 'Die Angabe liegt ausserhalb dessen, was ihr Typ zulässt.',
    invalid: 'Schon formancy lässt das im Formular nicht zu.',
    missing: 'Ein nötiger Text fehlt, oder er fehlt in einer der verlangten Sprachen.',
    option: 'Die Antwort ist keine der Optionen, die die Frage bietet.',
    'answer-type': 'Die Antwort ist nicht von der Art, die die Frage verlangt.',
    'language-tag': 'Das ist kein Sprachkürzel, wie es hier geschrieben wird, zum Beispiel fr oder de-CH.',
    'check-digit': 'Die Prüfziffer passt nicht zu den übrigen Ziffern.',
    mismatch: 'Das PDF sagt von sich etwas anderes, als von ihm erklärt wird.',
    other: 'Das Paket lehnt diese Stelle ab.',
  },
  missingIn: (tag) => `Ein Text fehlt in einer verlangten Sprache: ${languageName(tag, 'de-CH')}.`,
  compare: {
    heading: 'Zwei Versionen',
    detail: 'Der Unterschied',
    change: 'Änderung',
    what: 'Worin',
    whole: 'Der Questionnaire selbst',
    example:
      'Zum Ausprobieren: das erfundene Formular und der Entwurf davor. Öffnen Sie Ihr eigenes Formular und danach seine neue Fassung: Die Seite vergleicht die beiden.',
    none: 'Von Ihrem Formular gibt es hier erst eine Version. Öffnen Sie seine neue Fassung, oder eine frühere zum Vergleichen.',
    openBefore: 'Frühere Version öffnen',
    unmade: {
      before: 'Aus der früheren Version wird kein Questionnaire. Verglichen werden kann nur, was beide ergeben.',
      after: 'Aus dieser Version wird kein Questionnaire. Warum, steht bei den Feldern. Verglichen werden kann nur, was beide ergeben.',
    },
    nothing: 'Die Questionnaires der beiden Versionen sind gleich.',
    nothingBeside: 'Hier steht ein Unterschied, sobald es einen gibt.',
    kinds: { added: 'Neu', removed: 'Entfernt', moved: 'Verschoben', changed: 'Geändert' },
    same: (count) => (count === 0 ? 'Kein Item ist gleich.' : count === 1 ? 'Ein Item ist gleich.' : `${String(count)} Items sind gleich.`),
    unchanged: (count) => (count === 1 ? '1 gleiche Zeile' : `${String(count)} gleiche Zeilen`),
    asJson: 'Der Unterschied als JSON',
    lines: (gone, come) => `Zeilen weg: ${String(gone)}, neu: ${String(come)}.`,
    members: {
      text: 'Text',
      _text: 'Übersetzungen',
      type: 'Typ',
      required: 'Pflicht',
      repeats: 'Wiederholt sich',
      answerOption: 'Optionen',
      enableWhen: 'Gezeigt, wenn',
      title: 'Titel',
      version: 'Version',
      status: 'Status',
      code: 'Code',
      unit: 'Einheit',
      observed: 'Observation',
    },
  },
  results: {
    label: 'Ergebnis',
    tabs: { questionnaire: 'Questionnaire', response: 'Antworten', observations: 'Observations', document: 'CH ORF', letter: 'Brief' },
    show: 'Ergebnis ansehen',
    previous: 'Vorheriges Feld',
    next: 'Nächstes Feld',
    close: 'Schliessen',
    earlier: (count) => (count === 1 ? '1 Zeile davor' : `${String(count)} Zeilen davor`),
    later: (count) => (count === 1 ? '1 Zeile danach' : `${String(count)} Zeilen danach`),
    more: (count) => (count === 1 ? 'Und eine weitere Ablehnung.' : `Und ${String(count)} weitere Ablehnungen.`),
    placeInForm: 'Die Stelle im Formular',
    translations: (count) => (count === 1 ? '1 Übersetzung' : `${String(count)} Übersetzungen`),
    long: (letters) => `ganz zeigen (${letters} Zeichen)`,
    copy: 'JSON kopieren',
    copied: 'Kopiert',
    notCopied: 'Kopieren geht hier nicht. Laden Sie die Datei herunter.',
    fresh: (count) => (count === 1 ? 'Eine Zeile ist neu durch Ihre letzte Änderung.' : `${String(count)} Zeilen sind neu durch Ihre letzte Änderung.`),
  },
  program: {
    tab: 'Programm',
    heading: 'Das Programm, das den Questionnaire erstellt',
    code: 'Der Code des Programms',
    intro:
      'Mit Node 22 oder neuer ausgeführt, gibt dieses Programm den Questionnaire aus, den die Seite aus dem Formular erstellt, oder sagt, warum das Formular abgelehnt wird. Legen Sie das Formular daneben und installieren Sie die beiden Pakete, die es importiert.',
    measured:
      'Mit Node 22 oder neuer ausgeführt, gibt dieses Programm den Questionnaire aus und danach für die Antworten des Beispiels jede Observation. Welche Felder Observations sind, mit welchem Code und in welcher Einheit, geben Sie darin unter „observations“ an: Im Formular steht es nicht. Legen Sie das Formular daneben und installieren Sie die beiden Pakete, die es importiert.',
    copy: 'Code kopieren',
  },
  resources: {
    asJson: (resource) => `${resource} als JSON`,
    download: (file) => `${file} herunterladen`,
    madeBy: (maker) => `Erstellt von ${maker}.`,
    corpus: (file) => `Es ist der Korpuseintrag ${file}, Byte für Byte.`,
    refusedBy: (maker) => `Abgelehnt von ${maker}:`,
    failed: 'Das Paket ist mit einem Fehler gescheitert, mit dem es nicht ablehnt, und nichts wurde erstellt.',
  },
  questionnaire: { heading: 'Der Questionnaire' },
  readOut: {
    type: 'Typ',
    types: {
      group: 'eine Gruppe von Items',
      display: 'ein Text zum Lesen, ohne Antwort',
      boolean: 'Ja oder Nein',
      decimal: 'eine Zahl',
      integer: 'eine ganze Zahl',
      date: 'ein Datum',
      dateTime: 'ein Datum mit Uhrzeit',
      time: 'eine Uhrzeit',
      string: 'ein kurzer Text',
      text: 'ein längerer Text',
      choice: 'eine Auswahl unter Optionen',
    },
    required: 'Pflicht',
    repeats: 'Wiederholt sich',
    yes: 'Ja',
    no: 'Nein',
    code: 'Code',
    unit: 'Einheit',
    observed: { label: 'Wird zu', own: 'einer eigenen Observation', component: 'einem Teil der Observation seiner Gruppe', none: 'keiner Observation' },
    options: 'Optionen',
    fromValueSet: 'Aus dem ValueSet',
    shownWhen: 'Gezeigt, wenn',
    joined: { all: 'alle diese Bedingungen gelten:', any: 'mindestens eine dieser Bedingungen gilt:' },
    is: 'ist',
    isNot: 'ist nicht',
    answered: 'ist beantwortet',
    unanswered: 'ist nicht beantwortet',
    numbers: { '>': 'ist grösser als', '<': 'ist kleiner als', '>=': 'ist mindestens', '<=': 'ist höchstens' },
    moments: { '>': 'ist nach', '<': 'ist vor', '>=': 'ist frühestens', '<=': 'ist spätestens' },
    noText: 'Ohne Text',
    untranslated: (language) => `im Questionnaire nicht ins Deutsche übersetzt: sein eigener Text, in ${language}`,
    unnamedLanguage: 'im Questionnaire nicht ins Deutsche übersetzt: sein eigener Text, in einer Sprache, die er nicht nennt',
    toField: 'Zum Feld im Formular',
    toFieldOf: (field) => `Zum Feld im Formular: ${field}`,
    notShown: 'Das Formular zeigt dieses Feld gerade nicht.',
    unread:
      'Diese Seite kann den Questionnaire nicht auslesen. Sein JSON steht daneben, so wie es geschrieben wurde, und die Liste zeigt die Felder des Formulars.',
  },
  response: {
    heading: 'Die Antworten als QuestionnaireResponse',
    notMade: 'Nicht erstellt: Das Formular wird abgelehnt, und ohne Questionnaire gibt es keine Antworten darauf.',
  },
  observations: {
    heading: 'Die Antwort als Observation',
    notMade: 'Darum gibt es auch keine Observations: Sie entstehen aus der QuestionnaireResponse.',
    madeBy: (maker) => `Aus den Antworten erstellt von ${maker}. Den Code und die Einheit gibt Ihr Aufruf an, siehe „Programm“.`,
    none: 'Der Aufruf nennt dieses Feld nicht unter „observations“, darum entsteht aus ihm keine Observation.',
    toAnswers: 'Zu den Antworten',
    unanswered: 'Nicht beantwortet. Ohne Antwort gibt es keine Observation.',
    value: 'Wert',
    missing: 'fehlt, nicht beantwortet',
  },
  document: {
    heading: 'Die Zuweisung als CH-ORF-Dokument',
    notMade: 'Nicht erstellt: Ein CH-ORF-Dokument trägt die QuestionnaireResponse, und die gibt es nicht.',
  },
  letter: {
    heading: 'Der Brief als Dokument',
    intro: (report) =>
      `Der erfundene Brief des Korpus, den Formancy Report ${report} beim Erstellen dieser Seite als PDF/A-2b gerendert hat. Er ändert sich nicht mit Ihren Antworten; das Dokument-Bundle darum wird hier in Ihrem Browser erstellt.`,
    placement: 'Wohin die Bytes des PDF gehen',
    data: 'In den Anhang der DocumentReference',
    binary: 'In ein Binary daneben',
  },
  refused: {
    cases: {
      version: {
        heading: 'Ein Formular in einer Spec-Version, die hier nichts liest',
        what: 'Das Formular sagt, es sei in Version 8 von formancys Spec geschrieben.',
      },
      unmapped: {
        heading: 'Eine Regel, die die Abbildung nicht sagen kann',
        what: 'Das Formular zeigt die Sprache für das Dolmetschen nur, wenn Dolmetschen nötig ist und die Sprache der Patientin oder des Patienten nicht Deutsch ist: ein != unter &&, das ein enableWhen von SDC für eine unbeantwortete Frage nicht sagen kann.',
      },
      ahv: {
        heading: 'Eine AHV-Nummer mit falscher Prüfziffer',
        what: 'Die Patientin trägt eine AHV-Nummer, deren letzte Ziffer nicht die ist, die ihre übrigen Ziffern ergeben.',
      },
      gln: { heading: 'Eine GLN mit falscher Prüfziffer', what: 'Die GLN des Arztes endet auf einer Ziffer, die ihre übrigen Ziffern nicht ergeben.' },
      'not-pdfa': {
        heading: 'Der einfache Brief als PDF/A-2b erklärt',
        what: 'Das PDF des Briefs, ohne die PDF/A-Option von Report gezeichnet, wird als PDF/A-2b erklärt und nennt Formancy Report als Erzeuger; seine eigenen Metadaten sagen nicht PDF/A-2b.',
      },
    },
  },
  about: {
    heading: 'Über diese Demo',
    evaluation: 'Die Demo dient der Erprobung der Software, nicht der Versorgung von Patientinnen und Patienten.',
    making: (formancy) =>
      `Die Formulare sind erfunden, eine Zuweisung und Messwerte, gezeichnet von formancys React-Renderer ${formancy}. Aus dem Formular wird der Questionnaire: jedes Feld ein Item, sein Schlüssel dessen linkId. Jede Ressource wird hier in Ihrem Browser erstellt, von dem Paket, das bei ihr steht. Ein Paket, das ablehnt, sagt auf Englisch, warum: Diese Seite zeigt seine Ablehnung so, wie sie ist, und davor, was sie heisst.`,
    reading:
      'Die Felder sind aus dem JSON daneben gelesen, der Ressource, die health-questionnaire geschrieben hat, nicht aus dem Formular: jedes Item in seiner Reihenfolge und Verschachtelung, sein Text in der Sprache dieser Seite, sein Typ, ob es Pflicht ist oder sich wiederholt, seine Optionen, wann es gezeigt wird und, bei einer Messung, ihr Code, ihre Einheit und was aus der Antwort wird. Der Rest steht nur im JSON, darunter, ob ein Item schreibgeschützt oder verborgen ist, seine Länge und Grenzen und wie oft es beantwortet werden darf. Nur wo das Paket das Formular ablehnt, zeigt die Liste dessen eigene Felder. Das ist kein FHIR-Renderer und validiert nichts: Formancy Health macht aus formancy-Formularen Questionnaires und zeichnet keinen.',
    questionnaire:
      'Ein SDC-Questionnaire des Formulars: seine Items in den vier Sprachen des Formulars, sein Titel in der einen Sprache, in der das Formular ihn gibt. Er hängt nicht von den Antworten ab.',
    observations:
      'Bei den Messwerten sagt der Aufruf, welche Felder Messungen sind, mit welchem Code und in welcher Einheit: Im Formular steht das nicht, und die Pakete leiten nichts aus einer Beschriftung ab. Die Codes sind von LOINC, die Einheiten von UCUM. Niemand wurde gemessen, und nichts hier rechnet, wertet oder warnt.',
    document:
      'Die Zuweisung und ihre Antworten als CH-ORF-Dokument. Patientin, Autor und Auftrag sind erfunden und fest: Kein Feld fragt nach einer Kennung. Es trägt den Questionnaire über seinen Canonical, nicht darin, und kein PDF: Der Brief ist ein Dokument für sich.',
    purpose: 'Formancy Health sagt in einem Satz auf Englisch, was es nicht ist; diese Seite zeigt ihn so, wie seine Regeln ihn festhalten:',
    conformance: (v) =>
      `Was das zeigt und was nicht: In der CI prüft der HL7 FHIR Validator ${v.validator} offline die Ressourcen, die dieser Code aus einem synthetischen Testkorpus erzeugt: den Questionnaire gegen SDC ${v.sdc} auf FHIR R4 ${v.r4}; die QuestionnaireResponse gegen ihren Questionnaire und SDC ${v.sdc}, die der Zuweisung auch gegen das Profil von CH ORF ${v.chOrf} für eine Antwort, und das CH-ORF-Dokument gegen CH ORF ${v.chOrf} und CH Core ${v.chCore} mit CH Term ${v.chTerm}; die Dokument-Bundles des Briefs gegen FHIR R4 ${v.r4}; den Questionnaire der Messwerte auch gegen das Profil von SDC für das Entnehmen von Observations, und diese gegen die Profile von FHIR R4 für Körpergewicht, Körpergrösse und Blutdruck. veraPDF ${v.verapdf} beurteilt das PDF des Briefs, aus seinen Dokument-Bundles dekodiert, als PDF/A-2b und ein einfaches PDF zur Kontrolle als nicht PDF/A-2b. Das Validator-Gate der CI schlägt fehl, wenn der Validator einen Fehler findet oder eine Warnung, die sein Register nicht mit Begründung zulässt. Die Beispielantworten, mit denen diese Seite beginnt, gehören zu diesem Korpus, ebenso jede Ressource, wie sie vor Ihrer ersten Änderung erscheint. Was Sie hier eingeben, wird nicht validiert: Diese Seite führt keinen Validator aus, und ein Dokument aus Ihren Eingaben kann vom Leitfaden abweichen. Offline prüft der Validator Codes nur gegen die Codesysteme, die diese Pakete enthalten: Ein Code aus LOINC oder SNOMED CT, eine Einheit aus UCUM und ein Sprach-Tag werden nicht geprüft. Das ist keine Zertifizierung und keine Billigung durch HL7 oder HL7 Switzerland.`,
    register: 'Die Warnungen, die das Register zulässt, und warum',
    affiliation:
      'CH Core und CH ORF sind Implementierungsleitfäden von HL7 Switzerland. Formancy Health ist weder mit HL7, HL7 Switzerland noch eHealth Suisse verbunden noch von ihnen gebilligt oder zertifiziert.',
    licence: 'Formancy Health ist source-available: frei zum Lesen, Erproben und Entwickeln, in Produktion kostenpflichtig. Es ist nicht Open Source.',
  },
  footer: {
    repository: 'Das Repository',
    licence: 'Die Lizenz',
    notices: 'Lizenzen und Hinweise Dritter',
    legal: 'Impressum (Englisch)',
    privacy: 'Datenschutz (Englisch)',
  },
  broken: 'Die Demo ist mit einem Fehler stehen geblieben, und nichts mehr wird erstellt. Laden Sie die Seite neu, beginnt sie von vorn.',
} satisfies Words
