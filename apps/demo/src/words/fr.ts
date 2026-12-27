/**
 * The page in French: "vous", and a no-break space before `:` and `;`, as
 * French typography asks and formancy's own French keeps.
 */
import type { Words } from './index.js'
import { languageName } from './language-name.js'

export const fr = {
  name: 'Français',
  language: 'Langue',
  skip: 'Aller à la démo',
  title: 'Formancy Health – Démo',
  lead: 'Formancy Health exporte les formulaires formancy, les réponses d’une personne à ceux-ci et les PDF que rend Formancy Report en ressources du standard HL7® FHIR®, adaptées aux profils d’un pays : pour l’instant, CH Core et CH ORF, ceux de la Suisse. Ici, il s’exécute dans votre navigateur, sur une demande de transfert fictive, sur des mesures fictives ou sur votre propre formulaire.',
  banner:
    'Cette démo fonctionne avec des données fictives, et les données réelles de patients n’y ont pas leur place. Ce que vous saisissez ou ouvrez est transformé ici, dans votre navigateur, en ressources FHIR : cette page ne l’envoie nulle part et n’en conserve rien. Si vous rechargez ou fermez la page, tout cela est perdu.',
  formancy: { 'form.submit': 'Vers les ressources' },
  home: 'Vers formancy.ai',
  views: { label: 'Vue', fields: 'Champs', fill: 'Remplir', compare: 'Comparer' },
  example: {
    label: 'Exemple',
    works: 'Fonctionne',
    onPurpose: 'Volontairement erroné',
    own: (title) => `Votre formulaire : ${title}`,
    each: {
      sample: {
        name: 'Demande de transfert',
        shows: 'Un cabinet adresse une patiente à un spécialiste et remplit pour cela ce formulaire.',
        makes:
          'Formancy Health en fait des données au standard HL7® FHIR®, que d’autres systèmes savent lire : le formulaire lui-même en Questionnaire, les réponses et la demande selon CH ORF, le guide suisse prévu pour cela. S’y ajoute une lettre fictive en PDF, dans un document d’échange à part.',
        look: 'Choisissez un champ pour voir ce qu’il devient. Le formulaire rempli se trouve sous « Remplir ».',
      },
      vitals: {
        name: 'Mesures',
        shows: 'Un cabinet note le poids, la taille et la tension artérielle.',
        makes:
          'Chaque mesure devient une Observation : c’est ainsi que le standard HL7® FHIR® nomme une valeur mesurée, avec son unité et un code qui dit ce qui a été mesuré. La tension ne donne qu’une seule Observation, avec deux nombres.',
        look: 'Choisissez le poids, la taille ou la tension pour voir son Observation. Saisissez d’autres nombres sous « Remplir ».',
      },
      version: {
        name: 'Version de formulaire inconnue',
        shows:
          'Ce formulaire est écrit dans la version 8 du format de formancy, que Formancy Health ne connaît pas. Plutôt que de deviner ce qu’il pourrait vouloir dire, Formancy Health refuse le formulaire entier, et rien n’en est fait.',
      },
      unmapped: {
        name: 'Règle non transposable',
        shows:
          'Ce formulaire montre la « Langue d’interprétation » si un interprète est nécessaire et que la langue de la patiente n’est pas l’allemand. Tant que sa langue n’est pas indiquée, le formulaire montre aussi le champ. Avec les conditions simples d’un Questionnaire, il resterait caché. Plutôt que de reprendre la règle de manière inexacte, Formancy Health refuse le formulaire, et rien n’en est fait.',
      },
      ahv: {
        name: 'Numéro AVS avec faute de frappe',
        shows:
          'Le dernier chiffre d’un numéro AVS est un chiffre de contrôle : il découle des autres. Dans le numéro de cette patiente, il est faux, comme après une faute de frappe. Formancy Health fait donc tout sauf le document CH ORF, c’est-à-dire la demande elle-même. Vous ne voyez pas le numéro ici : il n’est pas dans le formulaire. En usage réel, c’est le logiciel du cabinet qui le fournit.',
      },
      gln: {
        name: 'GLN avec faute de frappe',
        shows:
          'Le GLN désigne un professionnel ou un cabinet dans le domaine de la santé. Son dernier chiffre est un chiffre de contrôle, qui découle des autres. Dans le GLN du médecin qui fait la demande, il est faux, et Formancy Health fait donc tout sauf le document CH ORF, c’est-à-dire la demande elle-même. Vous ne voyez pas le GLN ici : il n’est pas dans le formulaire. En usage réel, c’est le logiciel du cabinet qui le fournit.',
      },
      'not-pdfa': {
        name: 'Lettre dite PDF/A à tort',
        shows:
          'PDF/A-2b est une forme de PDF destinée à l’archivage. L’application qui remet cette lettre dit qu’elle est en PDF/A-2b, mais c’est un PDF ordinaire. Formancy Health regarde dans le fichier, remarque la contradiction et fait tout sauf le document d’échange avec la lettre.',
      },
    },
  },
  open: {
    button: 'Votre formulaire',
    heading: 'Ouvrir votre formulaire',
    file: 'Choisir un fichier JSON',
    orLetGo: 'ou le déposer n’importe où sur la page',
    paste: 'Ou coller le JSON ici',
    go: 'Ouvrir',
    stays:
      'Le formulaire reste dans ce navigateur : cette page ne l’envoie nulle part et n’en conserve rien. Les données réelles de patients n’y ont pas leur place.',
    letGo: 'Déposer le formulaire ici',
    why: {
      long: 'C’est trop grand ou trop imbriqué pour cette page.',
      json: 'Ce n’est pas du JSON.',
      form: 'Ce JSON n’est pas un formulaire formancy : il n’a pas de « model ».',
      unread: 'Le navigateur ne peut pas lire le fichier.',
    },
  },
  details: {
    heading: 'Indications sur le Questionnaire',
    intro:
      'Ce qu’un formulaire ne dit pas de lui-même. Dans votre application, c’est l’appel qui le donne. Quels champs sont des Observations, vous l’indiquez au champ même, sous « Observations ».',
    base: 'Base des canoniques',
    baseIs: 'Un nom sous lequel se trouvent vos définitions. Personne ne l’appelle.',
    version: 'Version',
    versionIs: 'Le numéro de la version publiée ; vide tant qu’il n’y en a pas.',
    status: 'Statut',
    statuses: { draft: 'Brouillon (draft)', active: 'Actif (active)', retired: 'Retiré (retired)', unknown: 'Inconnu (unknown)' },
    languages: 'Autres langues',
    languagesAre: 'Chaque texte doit exister dans chacune d’elles. Séparées par des virgules, par exemple de, it.',
    apply: 'Appliquer',
    change: 'Modifier les indications',
  },
  form: {
    heading: 'Le formulaire',
    sample: 'L’exemple, inchangé : un validateur contrôle ces données mêmes à chaque modification de Formancy Health.',
    changed: 'Modifiés par vous et non validés : la QuestionnaireResponse et le document CH ORF.',
    remeasured: 'Modifiés par vous et non validés : la QuestionnaireResponse et chaque Observation qui a changé.',
    broken: 'Cet exemple est fait ainsi exprès : quelque chose y est refusé.',
    own: 'Votre formulaire. Aucun validateur ne contrôle ici ce qui en est fait.',
    undrawn: 'formancy ne peut pas dessiner ce formulaire ici.',
    reset: 'Réinitialiser',
  },
  verdict: {
    made: 'Tout est fait : le Questionnaire, les réponses, le document CH ORF et la lettre.',
    observed: (count) =>
      count === 1
        ? 'Tout est fait : le Questionnaire, les réponses et une Observation.'
        : `Tout est fait : le Questionnaire, les réponses et ${String(count)} Observations.`,
    refused: {
      questionnaire: { one: (why) => `Pas de Questionnaire : ${why}`, several: (count) => `Pas de Questionnaire : ${String(count)} endroits sont refusés.` },
      response: {
        one: (why) => `Pas de QuestionnaireResponse : ${why}`,
        several: (count) => `Pas de QuestionnaireResponse : ${String(count)} réponses sont refusées.`,
      },
      observations: { one: (why) => `Pas d’Observations : ${why}`, several: (count) => `Pas d’Observations : ${String(count)} indications sont refusées.` },
      document: { one: (why) => `Pas de document CH ORF : ${why}`, several: (count) => `Pas de document CH ORF : ${String(count)} indications sont refusées.` },
      letter: {
        one: (why) => `Pas de document d’échange avec la lettre : ${why}`,
        several: (count) => `Pas de document d’échange avec la lettre : ${String(count)} indications sont refusées.`,
      },
    },
    own: {
      made: 'Fait : le Questionnaire et les réponses.',
      missing: (count) =>
        count === 1
          ? 'Le Questionnaire est fait. Il manque encore une réponse obligatoire.'
          : `Le Questionnaire est fait. Il manque encore ${String(count)} réponses obligatoires.`,
    },
    toPlace: 'À l’endroit',
    toNextPlace: 'À l’endroit suivant',
  },
  places: {
    form: 'Le formulaire dans son ensemble',
    details: 'Indications sur le Questionnaire',
    context: 'Indications du logiciel du cabinet',
    letter: 'La lettre',
  },
  list: {
    heading: 'Les champs',
    field: 'Champ',
    fromForm: 'Comme il n’y a pas de Questionnaire, la liste montre les champs tels qu’ils sont dans le formulaire.',
    find: 'Chercher un champ',
    none: 'Aucun champ ne porte ce nom.',
  },
  why: {
    version: 'Formancy Health ne connaît pas cette version du format de formulaire.',
    unmapped: 'Le Questionnaire n’a rien qui dise cela.',
    required: 'La question est obligatoire et n’a pas de réponse.',
    bound: 'La réponse est hors de ce que la question permet.',
    grammar: 'Cette indication n’a pas la forme que demande son type.',
    range: 'Cette indication est hors de ce que permet son type.',
    invalid: 'formancy lui-même n’admet pas cela dans un formulaire.',
    missing: 'Un texte nécessaire manque, ou manque dans une des langues demandées.',
    option: 'La réponse n’est aucune des options que propose la question.',
    'answer-type': 'La réponse n’est pas du genre que demande la question.',
    'language-tag': 'Ce n’est pas un code de langue tel qu’il s’écrit ici, par exemple fr ou de-CH.',
    'check-digit': 'Le chiffre de contrôle d’un numéro est faux.',
    mismatch: 'L’application dit que la lettre est en PDF/A-2b, mais le fichier lui-même ne le dit pas.',
    other: 'Formancy Health refuse cet endroit.',
  },
  wrongDigit: { ahvn13: 'Le chiffre de contrôle du numéro AVS est faux.', gln: 'Le chiffre de contrôle du GLN est faux.' },
  formRule: { why: 'Une règle du formulaire ne peut pas être reprise exactement.', todo: 'Simplifiez la règle dans le formulaire, ou retirez-la.' },
  todo: {
    version: (first, last) => `Formancy Health lit les versions ${first} à ${last}. Enregistrez le formulaire dans l’une d’elles.`,
    unmapped: 'Modifiez cet endroit du formulaire, ou retirez-le.',
    required: 'Répondez à la question sous « Remplir ».',
    bound: 'Modifiez la réponse sous « Remplir ».',
    grammar: 'Écrivez la réponse comme elle est demandée : un nombre entier sans décimales, une année à quatre chiffres.',
    range: 'Modifiez la valeur : elle est trop grande ou trop petite.',
    invalid: 'Corrigez le formulaire et ouvrez-le à nouveau.',
    missing: 'Ajoutez le texte au formulaire, ou ne demandez pas cette langue sous « Modifier les indications ».',
    option: 'Choisissez une des options sous « Remplir ».',
    'answer-type': 'Répondez à nouveau à la question sous « Remplir ».',
    'language-tag': 'Corrigez le code dans le formulaire ou sous « Modifier les indications ».',
    'check-digit': 'Vérifiez dans le logiciel du cabinet que le numéro ne contient pas de faute de frappe.',
    mismatch: 'Déclarez la lettre comme PDF ordinaire dans votre application, ou créez-la en PDF/A-2b avec Formancy Report.',
    other: 'Le message technique en donne la raison.',
  },
  wrongDetail: 'Vérifiez l’écriture sous « Modifier les indications » : la version est un nombre entier à partir de 1, et la base ne contient pas d’espace.',
  missingIn: (tag) => `Un texte manque dans une langue demandée : ${languageName(tag, 'fr')}.`,
  compare: {
    heading: 'Deux versions',
    detail: 'La différence',
    change: 'Changement',
    what: 'En quoi',
    whole: 'Le Questionnaire lui-même',
    example:
      'Pour essayer : le formulaire fictif et le brouillon qui le précède. Ouvrez votre propre formulaire, puis sa nouvelle version, et la page compare les deux.',
    none: 'Il n’y a ici encore qu’une version de votre formulaire. Ouvrez sa nouvelle version, ou une version antérieure à comparer.',
    openBefore: 'Ouvrir une version antérieure',
    unmade: {
      before: 'La version antérieure ne donne pas de Questionnaire. Seul ce que donnent les deux peut être comparé.',
      after: 'Cette version ne donne pas de Questionnaire ; les champs disent pourquoi. Seul ce que donnent les deux peut être comparé.',
    },
    nothing: 'Les Questionnaires des deux versions sont les mêmes.',
    nothingBeside: 'Une différence se trouve ici dès qu’il y en a une.',
    kinds: { added: 'Nouveau', removed: 'Retiré', moved: 'Déplacé', changed: 'Modifié' },
    same: (count) =>
      count === 0 ? 'Aucun item n’est resté le même.' : count === 1 ? 'Un item est resté le même.' : `${String(count)} items sont restés les mêmes.`,
    unchanged: (count) => (count === 1 ? '1 ligne identique' : `${String(count)} lignes identiques`),
    asJson: 'La différence en JSON',
    lines: (gone, come) => `Lignes retirées : ${String(gone)}, nouvelles : ${String(come)}.`,
    members: {
      text: 'Texte',
      _text: 'Traductions',
      type: 'Type',
      required: 'Obligatoire',
      repeats: 'Se répète',
      answerOption: 'Options',
      enableWhen: 'Montré quand',
      title: 'Titre',
      version: 'Version',
      status: 'Statut',
      code: 'Code',
      unit: 'Unité',
      observed: 'Observation',
    },
  },
  results: {
    label: 'Résultat',
    tabs: { questionnaire: 'Questionnaire', response: 'Réponses', observations: 'Observations', document: 'CH ORF', letter: 'Lettre' },
    show: 'Voir le résultat',
    previous: 'Champ précédent',
    next: 'Champ suivant',
    close: 'Fermer',
    earlier: (count) => (count === 1 ? '1 ligne avant' : `${String(count)} lignes avant`),
    later: (count) => (count === 1 ? '1 ligne après' : `${String(count)} lignes après`),
    more: (count) => (count === 1 ? 'Et un refus de plus.' : `Et ${String(count)} refus de plus.`),
    placeInForm: 'Tel qu’il est dans le formulaire',
    translations: (count) => (count === 1 ? '1 traduction' : `${String(count)} traductions`),
    long: (letters) => `tout afficher (${letters} caractères)`,
    copy: 'Copier le JSON',
    copied: 'Copié',
    notCopied: 'La copie ne fonctionne pas ici. Téléchargez plutôt le fichier.',
    fresh: (count) =>
      count === 1 ? 'Une ligne est nouvelle depuis votre dernière modification.' : `${String(count)} lignes sont nouvelles depuis votre dernière modification.`,
  },
  program: {
    tab: 'Programme',
    heading: 'Le programme qui produit le Questionnaire',
    code: 'Le code du programme',
    intro:
      'Exécuté avec Node 22 ou plus récent, ce programme affiche le Questionnaire que la page produit à partir du formulaire, ou dit pourquoi le formulaire est refusé. Placez le formulaire à côté et installez les deux paquets qu’il importe.',
    measured:
      'Exécuté avec Node 22 ou plus récent, ce programme affiche le Questionnaire puis, pour les réponses de l’exemple, chaque Observation. Quels champs sont des Observations, sous quel code et dans quelle unité, c’est vous qui l’y indiquez sous « observations » : le formulaire ne le dit pas. Placez le formulaire à côté et installez les deux paquets qu’il importe.',
    own: 'Exécuté avec Node 22 ou plus récent, ce programme affiche le Questionnaire puis, pour vos réponses, chaque Observation. Le programme lui-même ne contient aucune de vos réponses : il les lit dans un fichier à part. Placez le formulaire et les réponses à côté et installez les deux paquets qu’il importe.',
    copy: 'Copier le code',
  },
  resources: {
    asJson: (resource) => `${resource} en JSON`,
    download: (file) => `Télécharger ${file}`,
    madeBy: (maker) => `Fait par ${maker}.`,
    corpus: (file) => `Le validateur contrôle ce fichier même : ${file}.`,
    refusedBy: (maker) => `Texte de ${maker}, en anglais :`,
    technical: (count) => (count === 1 ? 'Message technique' : 'Messages techniques'),
    failed: 'Le paquet a échoué sur une erreur qui n’est pas un de ses refus, et rien n’a été fait.',
  },
  questionnaire: { heading: 'Le Questionnaire' },
  readOut: {
    type: 'Type',
    types: {
      group: 'un groupe d’items',
      display: 'un texte à lire, sans réponse',
      boolean: 'oui ou non',
      decimal: 'un nombre',
      integer: 'un nombre entier',
      date: 'une date',
      dateTime: 'une date et une heure',
      time: 'une heure',
      string: 'un texte court',
      text: 'un texte plus long',
      choice: 'un choix parmi des options',
    },
    required: 'Obligatoire',
    repeats: 'Se répète',
    yes: 'oui',
    no: 'non',
    code: 'Code',
    unit: 'Unité',
    observed: { label: 'Devient', own: 'une Observation à part', component: 'une composante de l’Observation de son groupe', none: 'aucune Observation' },
    options: 'Options',
    fromValueSet: 'Du ValueSet',
    shownWhen: 'Affiché si',
    joined: { all: 'toutes ces conditions sont remplies :', any: 'au moins une de ces conditions est remplie :' },
    is: 'est',
    isNot: 'n’est pas',
    answered: 'a une réponse',
    unanswered: 'n’a pas de réponse',
    numbers: { '>': 'est supérieur à', '<': 'est inférieur à', '>=': 'est au moins', '<=': 'est au plus' },
    moments: { '>': 'est après', '<': 'est avant', '>=': 'est au plus tôt', '<=': 'est au plus tard' },
    noText: 'Sans texte',
    untranslated: (language) => `non traduit en français dans le Questionnaire : son propre texte, en ${language}`,
    unnamedLanguage: 'non traduit en français dans le Questionnaire : son propre texte, dans une langue qu’il ne nomme pas',
    toField: 'Au champ du formulaire',
    toFieldOf: (field) => `Au champ du formulaire : ${field}`,
    notShown: 'Le formulaire n’affiche pas ce champ pour l’instant.',
    unread: 'Cette page ne peut pas lire le Questionnaire. Son JSON est à côté, tel qu’il a été écrit, et la liste montre les champs du formulaire.',
  },
  response: {
    heading: 'Les réponses, en QuestionnaireResponse',
    notMade: 'Pas fait : le formulaire est refusé, et sans Questionnaire il n’y a pas de réponses à celui-ci.',
  },
  observations: {
    heading: 'La réponse sous forme d’Observation',
    notMade: 'Il n’y a donc pas d’Observations non plus : elles proviennent de la QuestionnaireResponse.',
    madeBy: (maker) => `Faite à partir des réponses par ${maker}. Le code et l’unité sont ceux que donne votre appel, voir « Programme ».`,
    none: 'L’appel ne nomme pas ce champ sous « observations », aucune Observation n’en est donc faite.',
    toAnswers: 'Aux réponses',
    unnamed: 'Vous n’avez pas indiqué ce champ comme Observation, aucune n’en est donc faite.',
    unfinished: (count) =>
      count === 1
        ? 'Pas encore : les Observations se font à partir de réponses complètes, et il manque encore une réponse obligatoire.'
        : `Pas encore : les Observations se font à partir de réponses complètes, et il manque encore ${String(count)} réponses obligatoires.`,
    madeOfYours: (maker) =>
      `Faite à partir des réponses par ${maker}. Ce qu’elle mesure, vous l’avez indiqué, et la personne traitée est fictive. Dans votre application, c’est l’appel qui dit les deux.`,
    answer: 'Répondre dans le formulaire',
    toMissing: 'À la réponse manquante',
    cannot: {
      answerless: 'Aucune Observation ne peut être faite de ce champ : il n’a pas de réponse qu’elle puisse contenir.',
      repeated: 'Aucune Observation ne peut être faite de ce champ : il est demandé une fois par ligne, et une Observation ne dirait pas pour laquelle.',
      default: 'Aucune Observation ne peut être faite de ce champ : il commence avec une réponse, et personne ne peut dire ensuite si quelqu’un l’a donnée.',
    },
    unanswered: 'Pas de réponse, donc pas d’Observation.',
    value: 'Valeur',
    missing: 'absente, sans réponse',
    unasked: 'absente, non demandée',
  },
  naming: {
    start: 'Indiquer comme Observation',
    change: 'Modifier l’Observation',
    remove: 'Retirer l’Observation',
    heading: 'Comme Observation :',
    intro: 'Le formulaire ne dit pas ce que mesure la réponse. Dans votre application, c’est l’appel qui le dit.',
    group:
      'Le groupe devient une seule Observation, et chaque champ ci-dessous auquel vous donnez un code, un de ses composants. Un nombre a besoin de son unité en code UCUM, par exemple mm[Hg].',
    unchecked: 'Rien ici ne vérifie si le code et l’unité existent, ni s’ils conviennent à la question.',
    code: 'Code',
    codeIs: 'Par exemple 29463-7 pour le poids corporel dans LOINC.',
    groupCodeIs: 'Par exemple 85354-9 pour une tension artérielle dans LOINC.',
    display: 'Libellé',
    displayIs: 'Tel qu’il figure dans le système de codes. Un code LOINC s’accompagne de son libellé.',
    unit: 'Unité en code UCUM',
    unitIs: 'Par exemple kg ou mm[Hg], et 1 pour un comptage.',
    unitText: 'Unité telle qu’elle s’affiche',
    unitTextIs: 'Si ce champ reste vide, c’est le code UCUM.',
    category: 'Catégorie',
    categoryIs: 'Les profils FHIR des signes vitaux demandent vital-signs.',
    none: 'Aucune',
    system: 'Système de codes',
    systemIs: 'Son URI : celle de LOINC, ou une à vous.',
    left: 'Ces champs ne peuvent pas être des composants, car ils commencent avec une réponse, en acceptent plusieurs ou sont demandés à chaque ligne :',
    gone: (keys) => `Ce que vous aviez indiqué de ces champs comme Observations ne vaut plus pour cette version et est perdu : ${keys}.`,
    needs: {
      code: 'Indiquez le code.',
      unit: 'Un nombre a besoin de son unité, par exemple kg ou mm[Hg].',
      category: 'Choisissez une catégorie : le groupe qui l’entoure en a une, qui vaudrait sinon ici aussi.',
      system: 'Indiquez le système de codes par un URI sans espaces, par exemple http://loinc.org.',
      components: 'Donnez un code à au moins un champ du groupe.',
    },
    twice: 'Deux composants ont le même code, et personne ne pourrait les distinguer.',
    unfit: 'Ce qui est indiqué de ce champ comme Observation ne lui convient pas. Vérifiez-le et appliquez-le à nouveau, ou retirez-le.',
  },
  document: {
    heading: 'La demande de transfert, en document CH ORF',
    notMade: 'Pas fait : un document CH ORF porte la QuestionnaireResponse, et il n’y en a pas.',
  },
  letter: {
    heading: 'La lettre, en document',
    is: {
      pdf: (report) =>
        `Une lettre fictive, que Formancy Report ${report} a créée pour cette page en PDF/A-2b. Elle ne change pas avec vos réponses. Le document d’échange qui la contient est fait ici, dans votre navigateur.`,
      plain: (report) => `Une lettre fictive, que Formancy Report ${report} a créée pour cette page, ici exprès en PDF ordinaire et non en PDF/A-2b.`,
    },
    placement: 'Où vont les octets du PDF',
    data: 'Dans la pièce jointe de la DocumentReference',
    binary: 'Dans un Binary à côté',
  },
  about: {
    heading: 'À propos de cette démo',
    evaluation: 'Cette démo sert à évaluer le logiciel, pas à soigner des patientes et des patients.',
    making: (formancy) =>
      `Les formulaires sont fictifs, une demande de transfert et des mesures, dessinés par le moteur de rendu React de formancy ${formancy}. C’est le formulaire qui devient le Questionnaire : chaque champ un item, sa clé le linkId de celui-ci. Chaque ressource est faite ici, dans votre navigateur, par le paquet nommé avec elle. Quand un paquet refuse, cette page dit ce que cela signifie et ce qu’il faut faire. Les mots du paquet, en anglais et inchangés, se trouvent sous « Message technique ».`,
    reading:
      'Les champs sont lus du JSON à côté, la ressource qu’a écrite health-questionnaire, non du formulaire : chaque item dans son ordre et son imbrication, son texte dans la langue de cette page, son type, s’il est obligatoire ou se répète, ses options, quand il est affiché et, pour une mesure, son code, son unité et ce que devient la réponse. Le reste n’est que dans le JSON, dont le fait qu’un item soit en lecture seule ou caché, sa longueur, ses bornes et combien de fois il peut recevoir une réponse. Ce n’est que là où le paquet refuse le formulaire que la liste montre les champs de celui-ci. Ce n’est pas un moteur de rendu FHIR, et il ne valide rien : Formancy Health fait des Questionnaires de formulaires formancy, et n’en dessine aucun.',
    questionnaire:
      'Un Questionnaire SDC du formulaire : ses items dans les quatre langues du formulaire, son titre dans la seule langue que le formulaire lui donne. Il ne dépend pas des réponses.',
    observations:
      'Pour les mesures, l’appel dit quels champs sont des mesures, sous quel code et dans quelle unité : le formulaire ne le dit pas, et les paquets ne déduisent rien d’un libellé. Pour votre propre formulaire, vous l’indiquez au champ. Les codes sont de LOINC, les unités d’UCUM. Personne n’a été mesuré, et rien ici ne calcule, n’évalue ni n’avertit.',
    document:
      'La demande et ses réponses en document CH ORF. Sa patiente, son auteur et son mandat sont fictifs et fixes : aucun champ ne demande un identifiant. Il porte le Questionnaire par son canonical, pas en lui-même, et aucun PDF : la lettre est un document à part.',
    purpose: 'Formancy Health dit en une phrase, en anglais, ce qu’il n’est pas ; cette page la montre telle que ses règles la tiennent :',
    conformance: (v) =>
      `Ce que cela montre, et ce que cela ne montre pas. En CI, le validateur HL7 FHIR ${v.validator} vérifie hors ligne les ressources que ce code fait d’un corpus de test synthétique : le Questionnaire contre SDC ${v.sdc} sur FHIR R4 ${v.r4} ; la QuestionnaireResponse contre son Questionnaire et SDC ${v.sdc}, celle de la demande de transfert aussi contre le profil de réponse de CH ORF ${v.chOrf}, et le document CH ORF contre CH ORF ${v.chOrf} et CH Core ${v.chCore}, avec CH Term ${v.chTerm} ; les Bundles de document de la lettre contre FHIR R4 ${v.r4} ; le Questionnaire des mesures aussi contre le profil de SDC pour l’extraction d’Observations, et celles-ci contre les profils de FHIR R4 pour le poids, la taille et la tension artérielle. veraPDF ${v.verapdf} juge le PDF de la lettre, décodé de ses Bundles de document, conforme à PDF/A-2b, et un PDF simple de contrôle non conforme. Le contrôle du validateur en CI échoue si le validateur trouve une erreur, ou un avertissement que son registre n’accepte pas avec une raison. Les réponses d’exemple dont part cette page sont dans ce corpus, et chaque ressource aussi, telle qu’elle s’affiche avant votre première modification. Ce que vous saisissez ici n’est pas validé : cette page n’exécute aucun validateur, et un document fait de votre saisie peut ne pas être conforme. Hors ligne, le validateur ne vérifie les codes que contre les systèmes de codes que ces paquets contiennent : un code LOINC ou SNOMED CT, une unité UCUM et une étiquette de langue ne sont pas vérifiés. Ce n’est pas une certification, ni une approbation de HL7 ou de HL7 Switzerland.`,
    register: 'Les avertissements que le registre accepte, et pourquoi',
    affiliation:
      'CH Core et CH ORF sont des guides d’implémentation publiés par HL7 Switzerland. Formancy Health n’est ni affilié à HL7, à HL7 Switzerland ou à eHealth Suisse, ni approuvé ou certifié par eux.',
    licence: 'Formancy Health est source-available : libre à lire, à évaluer et pour développer, payant en production. Ce n’est pas de l’open source.',
  },
  footer: {
    repository: 'Le dépôt',
    licence: 'La licence',
    notices: 'Licences et avis des tiers',
    legal: 'Mentions légales (en anglais)',
    privacy: 'Protection des données (en anglais)',
  },
  broken: 'La démo s’est arrêtée sur une erreur, et plus rien n’est fait. Recharger la page la recommence.',
} satisfies Words
