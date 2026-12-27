/**
 * The page in Italian, addressed as "voi". formancy 0.15.0 ships no
 * Italian, so the words its renderer draws for the demo's form are given
 * here too (`formancy`), and an Italian page draws none of them in English.
 */
import type { Words } from './index.js'
import { languageName } from './language-name.js'

export const it = {
  name: 'Italiano',
  language: 'Lingua',
  skip: 'Vai alla demo',
  title: 'Formancy Health – Demo',
  lead: 'Formancy Health esporta i moduli formancy, le risposte di una persona e i PDF resi da Formancy Report come risorse dello standard HL7® FHIR®, adattate ai profili di un paese: per ora, CH Core e CH ORF della Svizzera. Qui funziona nel vostro browser, su una richiesta di consulto fittizia, su misure fittizie o su un vostro modulo.',
  banner:
    'Questa demo funziona con dati fittizi: i dati reali dei pazienti non vanno inseriti qui. Ciò che inserite o aprite viene trasformato qui, nel vostro browser, in risorse FHIR: questa pagina non lo invia da nessuna parte e non ne conserva nulla. Se ricaricate o chiudete la pagina, va tutto perso.',
  // 'form.submit' labels the submit control in every language; in Italian
  // 'form.required' too, the hint a required group says, so that a group
  // the form gains is not announced in English; the count of characters
  // under a field with a maximum length; and the errors a visitor's typing
  // reaches in the demo's two forms: an answer missing, too long, a day
  // before the earliest, or a number out of its bounds or between its steps.
  formancy: {
    'form.submit': 'Alle risorse',
    'form.required': 'obbligatorio',
    'count.limit': { one: 'Potete inserire fino a {count} carattere.', other: 'Potete inserire fino a {count} caratteri.' },
    'count.left': { one: 'Vi resta {count} carattere.', other: 'Vi restano {count} caratteri.' },
    'count.over': { one: 'Avete {count} carattere di troppo.', other: 'Avete {count} caratteri di troppo.' },
    'error.required': 'Questa domanda richiede una risposta.',
    'error.maxLength': { one: 'Inserite al massimo {count} carattere.', other: 'Inserite al massimo {count} caratteri.' },
    'error.earliest': 'Al più presto: {earliest}.',
    'error.min': 'Inserite {min} o più.',
    'error.max': 'Inserite {max} o meno.',
    'error.step': 'Inserite un valore a passi di {step}.',
  },
  home: 'A formancy.ai',
  views: { label: 'Vista', fields: 'Campi', fill: 'Compila', compare: 'Confrontare' },
  example: {
    label: 'Esempio',
    works: 'Funziona',
    onPurpose: 'Sbagliato di proposito',
    own: (title) => `Il vostro modulo: ${title}`,
    each: {
      sample: {
        name: 'Richiesta di consulto',
        shows: 'Uno studio medico invia una paziente da uno specialista e compila a tal fine questo modulo.',
        makes:
          'Formancy Health ne fa dati nello standard HL7® FHIR®, che altri sistemi sanno leggere: il modulo stesso come Questionnaire, le risposte e la richiesta secondo CH ORF, la guida svizzera prevista per questo. Si aggiunge una lettera fittizia in PDF, in un documento di scambio a sé.',
        look: 'Scegliete un campo per vedere che cosa diventa. Il modulo compilato si trova sotto «Compila».',
      },
      vitals: {
        name: 'Misure',
        shows: 'Uno studio medico annota peso, statura e pressione arteriosa.',
        makes:
          'Ogni misura diventa un’Observation: così lo standard HL7® FHIR® chiama un valore misurato, con la sua unità e un codice che dice che cosa è stato misurato. La pressione dà una sola Observation, con due numeri.',
        look: 'Scegliete il peso, la statura o la pressione per vedere la sua Observation. Inserite altri numeri sotto «Compila».',
      },
      version: {
        name: 'Versione del modulo sconosciuta',
        shows:
          'Questo modulo è scritto nella versione 8 del formato di formancy, che Formancy Health non conosce. Invece di indovinare che cosa potrebbe voler dire, Formancy Health rifiuta l’intero modulo, e non ne viene fatto nulla.',
      },
      unmapped: {
        name: 'Regola non trasferibile',
        shows:
          'Questo modulo mostra la «Lingua dell’interpretariato» se serve un interprete e la lingua della paziente non è il tedesco. Finché la sua lingua non è indicata, il modulo mostra comunque il campo. Con le condizioni semplici di un Questionnaire resterebbe nascosto. Invece di riprendere la regola in modo inesatto, Formancy Health rifiuta il modulo, e non ne viene fatto nulla.',
      },
      ahv: {
        name: 'Numero AVS digitato male',
        shows:
          'L’ultima cifra di un numero AVS è una cifra di controllo: risulta dalle altre. Nel numero di questa paziente è sbagliata, come dopo un errore di battitura. Formancy Health fa quindi tutto tranne il documento CH ORF, cioè la richiesta stessa. Qui non vedete il numero: non è nel modulo. Nell’uso reale lo fornisce il software dello studio.',
      },
      gln: {
        name: 'GLN digitato male',
        shows:
          'Il GLN indica nella sanità un professionista o uno studio. La sua ultima cifra è una cifra di controllo, che risulta dalle altre. Nel GLN del medico richiedente è sbagliata, e Formancy Health fa quindi tutto tranne il documento CH ORF, cioè la richiesta stessa. Qui non vedete il GLN: non è nel modulo. Nell’uso reale lo fornisce il software dello studio.',
      },
      'not-pdfa': {
        name: 'Lettera detta PDF/A a torto',
        shows:
          'PDF/A-2b è una forma di PDF per l’archiviazione. L’applicazione che consegna questa lettera dice che è in PDF/A-2b, ma è un PDF comune. Formancy Health guarda nel file, nota la contraddizione e fa tutto tranne il documento di scambio con la lettera.',
      },
    },
  },
  open: {
    button: 'Il vostro modulo',
    heading: 'Aprire il vostro modulo',
    file: 'Scegliere un file JSON',
    orLetGo: 'o rilasciarlo in un punto qualsiasi della pagina',
    paste: 'Oppure incollare qui il JSON',
    go: 'Aprire',
    stays:
      'Il modulo resta in questo browser: questa pagina non lo invia da nessuna parte e non ne conserva nulla. I dati reali dei pazienti non vanno inseriti.',
    letGo: 'Rilasciare qui il modulo',
    why: {
      long: 'È troppo grande o troppo annidato per questa pagina.',
      json: 'Questo non è JSON.',
      form: 'Questo JSON non è un modulo formancy: non ha un «model».',
      unread: 'Il browser non riesce a leggere il file.',
    },
  },
  details: {
    heading: 'Indicazioni sul Questionnaire',
    intro:
      'Ciò che un modulo non dice di sé. Nella vostra applicazione lo fornisce la chiamata. Quali campi sono Observation, lo indicate al campo stesso, sotto «Observation».',
    base: 'Base dei canonici',
    baseIs: 'Un nome sotto cui stanno le vostre definizioni. Nessuno lo richiama.',
    version: 'Versione',
    versionIs: 'Il numero della versione pubblicata; vuoto finché non ce n’è una.',
    status: 'Stato',
    statuses: { draft: 'Bozza (draft)', active: 'Attivo (active)', retired: 'Ritirato (retired)', unknown: 'Sconosciuto (unknown)' },
    languages: 'Altre lingue',
    languagesAre: 'Ogni testo deve esistere in ciascuna. Separate da virgole, per esempio de, fr.',
    apply: 'Applicare',
    change: 'Modificare le indicazioni',
  },
  form: {
    heading: 'Il modulo',
    sample: 'L’esempio, invariato: un validatore controlla proprio questi dati a ogni modifica di Formancy Health.',
    changed: 'Modificati da voi e non validati: la QuestionnaireResponse e il documento CH ORF.',
    remeasured: 'Modificati da voi e non validati: la QuestionnaireResponse e ogni Observation che è cambiata.',
    broken: 'Questo esempio è fatto così di proposito: qualcosa viene rifiutato.',
    own: 'Il vostro modulo. Nessun validatore controlla qui ciò che ne viene fatto.',
    undrawn: 'formancy non può disegnare questo modulo qui.',
    reset: 'Ripristina',
  },
  verdict: {
    made: 'Tutto è fatto: il Questionnaire, le risposte, il documento CH ORF e la lettera.',
    observed: (count) =>
      count === 1
        ? 'Tutto è fatto: il Questionnaire, le risposte e un’Observation.'
        : `Tutto è fatto: il Questionnaire, le risposte e ${String(count)} Observation.`,
    refused: {
      questionnaire: { one: (why) => `Nessun Questionnaire: ${why}`, several: (count) => `Nessun Questionnaire: ${String(count)} punti sono rifiutati.` },
      response: {
        one: (why) => `Nessuna QuestionnaireResponse: ${why}`,
        several: (count) => `Nessuna QuestionnaireResponse: ${String(count)} risposte sono rifiutate.`,
      },
      observations: { one: (why) => `Nessun’Observation: ${why}`, several: (count) => `Nessun’Observation: ${String(count)} indicazioni sono rifiutate.` },
      document: {
        one: (why) => `Nessun documento CH ORF: ${why}`,
        several: (count) => `Nessun documento CH ORF: ${String(count)} indicazioni sono rifiutate.`,
      },
      letter: {
        one: (why) => `Nessun documento di scambio con la lettera: ${why}`,
        several: (count) => `Nessun documento di scambio con la lettera: ${String(count)} indicazioni sono rifiutate.`,
      },
    },
    own: {
      made: 'Fatto: il Questionnaire e le risposte.',
      missing: (count) =>
        count === 1
          ? 'Il Questionnaire è fatto. Manca ancora una risposta obbligatoria.'
          : `Il Questionnaire è fatto. Mancano ancora ${String(count)} risposte obbligatorie.`,
    },
    toPlace: 'Al punto',
    toNextPlace: 'Al punto seguente',
  },
  places: { form: 'Il modulo nel suo insieme', details: 'Indicazioni sul Questionnaire', context: 'Dati dal software dello studio', letter: 'La lettera' },
  list: {
    heading: 'I campi',
    field: 'Campo',
    fromForm: 'Poiché non c’è alcun Questionnaire, la lista mostra i campi come sono nel modulo.',
    find: 'Cercare un campo',
    none: 'Nessun campo si chiama così.',
  },
  why: {
    version: 'Formancy Health non conosce questa versione del formato dei moduli.',
    unmapped: 'Il Questionnaire non ha nulla che lo dica.',
    required: 'La domanda è obbligatoria e non ha risposta.',
    bound: 'La risposta è fuori da ciò che la domanda consente.',
    grammar: 'Questa indicazione non ha la forma che il suo tipo richiede.',
    range: 'Questa indicazione è fuori da ciò che il suo tipo consente.',
    invalid: 'formancy stesso non ammette questo in un modulo.',
    missing: 'Manca un testo necessario, o manca in una delle lingue richieste.',
    option: 'La risposta non è una delle opzioni che la domanda offre.',
    'answer-type': 'La risposta non è del genere che la domanda richiede.',
    'language-tag': 'Questo non è un codice di lingua come si scrive qui, per esempio fr o de-CH.',
    'check-digit': 'La cifra di controllo di un numero è sbagliata.',
    mismatch: 'L’applicazione dice che la lettera è in PDF/A-2b, ma il file stesso non lo dice.',
    other: 'Formancy Health rifiuta questo punto.',
  },
  wrongDigit: { ahvn13: 'La cifra di controllo del numero AVS è sbagliata.', gln: 'La cifra di controllo del GLN è sbagliata.' },
  formRule: { why: 'Una regola del modulo non può essere ripresa con esattezza.', todo: 'Semplificate la regola nel modulo, o toglietela.' },
  todo: {
    version: (first, last) => `Formancy Health legge le versioni da ${first} a ${last}. Salvate il modulo in una di queste.`,
    unmapped: 'Modificate questo punto del modulo, o toglietelo.',
    required: 'Rispondete alla domanda sotto «Compila».',
    bound: 'Modificate la risposta sotto «Compila».',
    grammar: 'Scrivete la risposta come è richiesta: un numero intero senza decimali, un anno di quattro cifre.',
    range: 'Modificate il valore: è troppo grande o troppo piccolo.',
    invalid: 'Correggete il modulo e apritelo di nuovo.',
    missing: 'Aggiungete il testo al modulo, o non richiedete la lingua sotto «Modificare le indicazioni».',
    option: 'Scegliete una delle opzioni sotto «Compila».',
    'answer-type': 'Rispondete di nuovo alla domanda sotto «Compila».',
    'language-tag': 'Correggete il codice nel modulo o sotto «Modificare le indicazioni».',
    'check-digit': 'Controllate nel software dello studio che il numero non contenga errori di battitura.',
    mismatch: 'Dichiarate la lettera come PDF comune nella vostra applicazione, o createla come PDF/A-2b con Formancy Report.',
    other: 'Il messaggio tecnico ne dice il motivo.',
  },
  wrongDetail: 'Controllate come è scritto sotto «Modificare le indicazioni»: la versione è un numero intero da 1, e la base non contiene spazi.',
  missingIn: (tag) => `Manca un testo in una lingua richiesta: ${languageName(tag, 'it')}.`,
  compare: {
    heading: 'Due versioni',
    detail: 'La differenza',
    change: 'Modifica',
    what: 'In che cosa',
    whole: 'Il Questionnaire stesso',
    example: 'Per provare: il modulo fittizio e la bozza che lo precede. Aprite un vostro modulo e poi la sua nuova versione, e la pagina confronta le due.',
    none: 'Del vostro modulo c’è qui per ora una sola versione. Aprite la sua nuova versione, o una precedente da confrontare.',
    openBefore: 'Aprire una versione precedente',
    unmade: {
      before: 'Dalla versione precedente non risulta un Questionnaire. Si può confrontare solo ciò che risulta da entrambe.',
      after: 'Da questa versione non risulta un Questionnaire; i campi dicono perché. Si può confrontare solo ciò che risulta da entrambe.',
    },
    nothing: 'I Questionnaire delle due versioni sono uguali.',
    nothingBeside: 'Una differenza sta qui non appena ce n’è una.',
    kinds: { added: 'Nuovo', removed: 'Tolto', moved: 'Spostato', changed: 'Modificato' },
    same: (count) => (count === 0 ? 'Nessun item è rimasto uguale.' : count === 1 ? 'Un item è rimasto uguale.' : `${String(count)} item sono rimasti uguali.`),
    unchanged: (count) => (count === 1 ? '1 riga uguale' : `${String(count)} righe uguali`),
    asJson: 'La differenza come JSON',
    lines: (gone, come) => `Righe tolte: ${String(gone)}, nuove: ${String(come)}.`,
    members: {
      text: 'Testo',
      _text: 'Traduzioni',
      type: 'Tipo',
      required: 'Obbligatorio',
      repeats: 'Si ripete',
      answerOption: 'Opzioni',
      enableWhen: 'Mostrato quando',
      title: 'Titolo',
      version: 'Versione',
      status: 'Stato',
      code: 'Codice',
      unit: 'Unità',
      observed: 'Observation',
    },
  },
  results: {
    label: 'Risultato',
    tabs: { questionnaire: 'Questionnaire', response: 'Risposte', observations: 'Observation', document: 'CH ORF', letter: 'Lettera' },
    show: 'Vedi il risultato',
    previous: 'Campo precedente',
    next: 'Campo seguente',
    close: 'Chiudi',
    earlier: (count) => (count === 1 ? '1 riga prima' : `${String(count)} righe prima`),
    later: (count) => (count === 1 ? '1 riga dopo' : `${String(count)} righe dopo`),
    more: (count) => (count === 1 ? 'E un altro rifiuto.' : `E altri ${String(count)} rifiuti.`),
    placeInForm: 'Così com’è nel modulo',
    translations: (count) => (count === 1 ? '1 traduzione' : `${String(count)} traduzioni`),
    long: (letters) => `mostra tutto (${letters} caratteri)`,
    copy: 'Copia il JSON',
    copied: 'Copiato',
    notCopied: 'Qui la copia non funziona. Scaricate invece il file.',
    fresh: (count) => (count === 1 ? 'Una riga è nuova dalla vostra ultima modifica.' : `${String(count)} righe sono nuove dalla vostra ultima modifica.`),
  },
  program: {
    tab: 'Programma',
    heading: 'Il programma che produce il Questionnaire',
    code: 'Il codice del programma',
    intro:
      'Eseguito con Node 22 o più recente, questo programma mostra il Questionnaire che la pagina produce dal modulo, o dice perché il modulo è rifiutato. Mettete il modulo accanto e installate i due pacchetti che importa.',
    measured:
      'Eseguito con Node 22 o più recente, questo programma stampa il Questionnaire e poi, per le risposte dell’esempio, ogni Observation. Quali campi sono Observation, con quale codice e in quale unità, lo indicate voi sotto «observations»: il modulo non lo dice. Mettete il modulo accanto e installate i due pacchetti che importa.',
    own: 'Eseguito con Node 22 o più recente, questo programma stampa il Questionnaire e poi, per le vostre risposte, ogni Observation. Il programma stesso non contiene nessuna delle vostre risposte: le legge da un file a parte. Mettete il modulo e le risposte accanto e installate i due pacchetti che importa.',
    copy: 'Copia il codice',
  },
  resources: {
    asJson: (resource) => `${resource} in JSON`,
    download: (file) => `Scarica ${file}`,
    madeBy: (maker) => `Fatto da ${maker}.`,
    corpus: (file) => `Il validatore controlla proprio questo file: ${file}.`,
    refusedBy: (maker) => `Testo di ${maker}, in inglese:`,
    technical: (count) => (count === 1 ? 'Messaggio tecnico' : 'Messaggi tecnici'),
    failed: 'Il pacchetto è fallito con un errore che non è un suo rifiuto, e nulla è stato fatto.',
  },
  questionnaire: { heading: 'Il Questionnaire' },
  readOut: {
    type: 'Tipo',
    types: {
      group: 'un gruppo di item',
      display: 'un testo da leggere, senza risposta',
      boolean: 'sì o no',
      decimal: 'un numero',
      integer: 'un numero intero',
      date: 'una data',
      dateTime: 'una data con ora',
      time: 'un’ora del giorno',
      string: 'un testo breve',
      text: 'un testo più lungo',
      choice: 'una scelta tra opzioni',
    },
    required: 'Obbligatorio',
    repeats: 'Si ripete',
    yes: 'sì',
    no: 'no',
    code: 'Codice',
    unit: 'Unità',
    observed: { label: 'Diventa', own: 'un’Observation a sé', component: 'un componente dell’Observation del suo gruppo', none: 'nessun’Observation' },
    options: 'Opzioni',
    fromValueSet: 'Dal ValueSet',
    shownWhen: 'Mostrato se',
    joined: { all: 'valgono tutte queste condizioni:', any: 'vale almeno una di queste condizioni:' },
    is: 'è',
    isNot: 'non è',
    answered: 'ha una risposta',
    unanswered: 'non ha risposta',
    numbers: { '>': 'è maggiore di', '<': 'è minore di', '>=': 'è almeno', '<=': 'è al massimo' },
    moments: { '>': 'è dopo', '<': 'è prima di', '>=': 'è al più presto', '<=': 'è al più tardi' },
    noText: 'Senza testo',
    untranslated: (language) => `non tradotto in italiano nel Questionnaire: il suo testo, in ${language}`,
    unnamedLanguage: 'non tradotto in italiano nel Questionnaire: il suo testo, in una lingua che non nomina',
    toField: 'Al campo del modulo',
    toFieldOf: (field) => `Al campo del modulo: ${field}`,
    notShown: 'Il modulo non mostra questo campo per ora.',
    unread: 'Questa pagina non può leggere il Questionnaire. Il suo JSON è accanto, così come è stato scritto, e l’elenco mostra i campi del modulo.',
  },
  response: {
    heading: 'Le risposte, come QuestionnaireResponse',
    notMade: 'Non fatto: il modulo è rifiutato, e senza Questionnaire non ci sono risposte a esso.',
  },
  observations: {
    heading: 'La risposta come Observation',
    notMade: 'Perciò non ci sono nemmeno Observation: provengono dalla QuestionnaireResponse.',
    madeBy: (maker) => `Fatta dalle risposte da ${maker}. Il codice e l’unità sono quelli che indica la vostra chiamata, vedi «Programma».`,
    none: 'La chiamata non nomina questo campo sotto «observations», quindi non se ne ricava nessun’Observation.',
    toAnswers: 'Alle risposte',
    unnamed: 'Non avete indicato questo campo come Observation, quindi non se ne ricava nessuna.',
    unfinished: (count) =>
      count === 1
        ? 'Non ancora: le Observation si ricavano da risposte complete, e manca ancora una risposta obbligatoria.'
        : `Non ancora: le Observation si ricavano da risposte complete, e mancano ancora ${String(count)} risposte obbligatorie.`,
    madeOfYours: (maker) =>
      `Fatta dalle risposte da ${maker}. Che cosa misura lo avete indicato voi, e la persona curata è inventata. Nella vostra applicazione dice entrambe le cose la chiamata.`,
    answer: 'Rispondere nel modulo',
    toMissing: 'Alla risposta mancante',
    cannot: {
      answerless: 'Da questo campo non si può ricavare nessun’Observation: non ha una risposta che possa contenere.',
      repeated: 'Da questo campo non si può ricavare nessun’Observation: è chiesto una volta per ogni riga, e un’Observation non direbbe per quale.',
      default: 'Da questo campo non si può ricavare nessun’Observation: inizia con una risposta, e in seguito nessuno sa se qualcuno l’ha data.',
    },
    unanswered: 'Nessuna risposta, quindi nessun’Observation.',
    value: 'Valore',
    missing: 'mancante, senza risposta',
    unasked: 'mancante, non chiesta',
  },
  naming: {
    start: 'Indicare come Observation',
    change: 'Modificare l’Observation',
    remove: 'Togliere l’Observation',
    heading: 'Come Observation:',
    intro: 'Il modulo non dice che cosa misura la risposta. Nella vostra applicazione lo dice la chiamata.',
    group:
      'Il gruppo diventa una sola Observation, e ogni campo qui sotto a cui date un codice una sua componente. Un numero ha bisogno della sua unità come codice UCUM, per esempio mm[Hg].',
    unchecked: 'Nulla qui verifica se il codice e l’unità esistono, né se sono adatti alla domanda.',
    code: 'Codice',
    codeIs: 'Per esempio 29463-7 per il peso corporeo in LOINC.',
    groupCodeIs: 'Per esempio 85354-9 per una pressione arteriosa in LOINC.',
    display: 'Denominazione',
    displayIs: 'Come sta nel sistema di codici. Un codice LOINC va accompagnato dalla sua denominazione.',
    unit: 'Unità come codice UCUM',
    unitIs: 'Per esempio kg o mm[Hg], e 1 per un conteggio.',
    unitText: 'Unità come viene mostrata',
    unitTextIs: 'Se il campo resta vuoto, vale il codice UCUM.',
    category: 'Categoria',
    categoryIs: 'I profili FHIR dei parametri vitali richiedono vital-signs.',
    none: 'Nessuna',
    system: 'Sistema di codici',
    systemIs: 'Il suo URI: quello di LOINC, o uno vostro.',
    left: 'Questi campi non possono essere componenti, perché iniziano con una risposta, ne accettano più di una o sono chiesti per ogni riga:',
    gone: (keys) => `Ciò che avevate indicato di questi campi come Observation non vale più per questa versione ed è perso: ${keys}.`,
    needs: {
      code: 'Indicate il codice.',
      unit: 'Un numero ha bisogno della sua unità, per esempio kg o mm[Hg].',
      category: 'Scegliete una categoria: il gruppo che lo contiene ne ha una, che altrimenti varrebbe anche qui.',
      system: 'Indicate il sistema di codici come URI senza spazi, per esempio http://loinc.org.',
      components: 'Date un codice ad almeno un campo del gruppo.',
    },
    twice: 'Due componenti hanno lo stesso codice, e nessuno potrebbe distinguerle.',
    unfit: 'Ciò che è indicato di questo campo come Observation non gli si adatta. Verificatelo e applicatelo di nuovo, o toglietelo.',
  },
  document: {
    heading: 'La richiesta, come documento CH ORF',
    notMade: 'Non fatto: un documento CH ORF porta la QuestionnaireResponse, e non ce n’è una.',
  },
  letter: {
    heading: 'La lettera, come documento',
    is: {
      pdf: (report) =>
        `Una lettera fittizia, che Formancy Report ${report} ha creato per questa pagina in PDF/A-2b. Non cambia con le vostre risposte. Il documento di scambio che la contiene è fatto qui, nel vostro browser.`,
      plain: (report) => `Una lettera fittizia, che Formancy Report ${report} ha creato per questa pagina, qui di proposito come PDF comune e non in PDF/A-2b.`,
    },
    placement: 'Dove vanno i byte del PDF',
    data: 'Nell’allegato della DocumentReference',
    binary: 'In un Binary accanto',
  },
  about: {
    heading: 'Su questa demo',
    evaluation: 'Questa demo serve a valutare il software, non a curare pazienti.',
    making: (formancy) =>
      `I moduli sono fittizi, una richiesta di consulto e delle misure, disegnati dal renderer React di formancy ${formancy}. È il modulo a diventare il Questionnaire: ogni campo un item, la sua chiave il linkId di questo. Ogni risorsa è fatta qui, nel vostro browser, dal pacchetto indicato con essa. Quando un pacchetto rifiuta, questa pagina dice che cosa significa e che cosa fare. Le parole del pacchetto, in inglese e invariate, stanno sotto «Messaggio tecnico».`,
    reading:
      'I campi sono letti dal JSON accanto, la risorsa scritta da health-questionnaire, non dal modulo: ogni item nel suo ordine e annidamento, il suo testo nella lingua di questa pagina, il suo tipo, se è obbligatorio o si ripete, le sue opzioni, quando è mostrato e, per una misura, il suo codice, la sua unità e che cosa diventa la risposta. Il resto sta solo nel JSON, tra cui se un item è di sola lettura o nascosto, la sua lunghezza, i suoi limiti e quante volte può ricevere una risposta. Solo dove il pacchetto rifiuta il modulo, l’elenco mostra i campi di questo. Questo non è un renderer FHIR e non valida nulla: Formancy Health fa Questionnaire dei moduli formancy, e non ne disegna nessuno.',
    questionnaire:
      'Un Questionnaire SDC del modulo: i suoi item nelle quattro lingue del modulo, il titolo nell’unica lingua in cui il modulo lo dà. Non dipende dalle risposte.',
    observations:
      'Per le misure, la chiamata dice quali campi sono misure, con quale codice e in quale unità: il modulo non lo dice, e i pacchetti non deducono nulla da un’etichetta. Per un modulo vostro, lo indicate al campo. I codici sono di LOINC, le unità di UCUM. Nessuno è stato misurato, e nulla qui calcola, valuta o avverte.',
    document:
      'La richiesta e le sue risposte come documento CH ORF. La paziente, l’autore e l’incarico sono fittizi e fissi: nessun campo chiede un identificativo. Porta il Questionnaire tramite il suo canonical, non al suo interno, e nessun PDF: la lettera è un documento a sé.',
    purpose: 'Formancy Health dice in una frase, in inglese, che cosa non è; questa pagina la mostra come le sue regole la tengono:',
    conformance: (v) =>
      `Che cosa mostra, e che cosa no. In CI, il validatore HL7 FHIR ${v.validator} verifica offline le risorse che questo codice fa di un corpus di test sintetico: il Questionnaire contro SDC ${v.sdc} su FHIR R4 ${v.r4}; la QuestionnaireResponse contro il suo Questionnaire e SDC ${v.sdc}, quella della richiesta di consulto anche contro il profilo di risposta di CH ORF ${v.chOrf}, e il documento CH ORF contro CH ORF ${v.chOrf} e CH Core ${v.chCore}, con CH Term ${v.chTerm}; i Bundle di documento della lettera contro FHIR R4 ${v.r4}; il Questionnaire delle misure anche contro il profilo di SDC per ricavare Observation, e queste contro i profili di FHIR R4 per peso corporeo, statura e pressione arteriosa. veraPDF ${v.verapdf} giudica il PDF della lettera, decodificato dai suoi Bundle di documento, conforme a PDF/A-2b, e un PDF semplice di controllo non conforme. Il controllo del validatore in CI fallisce se il validatore trova un errore, o un avviso che il suo registro non accetta con una ragione. Le risposte d’esempio da cui parte questa pagina sono in quel corpus, e così ogni risorsa, come appare prima della vostra prima modifica. Ciò che inserite qui non è validato: questa pagina non esegue alcun validatore, e un documento fatto dei vostri dati può non essere conforme. Offline, il validatore verifica i codici solo rispetto ai sistemi di codici che quei pacchetti contengono: un codice LOINC o SNOMED CT, un’unità UCUM e un tag di lingua non sono verificati. Non è una certificazione, né un’approvazione di HL7 o di HL7 Switzerland.`,
    register: 'Gli avvisi che il registro accetta, e perché',
    affiliation:
      'CH Core e CH ORF sono guide di implementazione pubblicate da HL7 Switzerland. Formancy Health non è affiliato a HL7, a HL7 Switzerland o a eHealth Suisse, né approvato o certificato da loro.',
    licence: 'Formancy Health è source-available: libero da leggere, valutare e con cui sviluppare, a pagamento in produzione. Non è open source.',
  },
  footer: {
    repository: 'Il repository',
    licence: 'La licenza',
    notices: 'Licenze e avvisi di terzi',
    legal: 'Note legali (in inglese)',
    privacy: 'Protezione dei dati (in inglese)',
  },
  broken: 'La demo si è fermata per un errore, e nulla più viene fatto. Ricaricare la pagina la fa ripartire.',
} satisfies Words
