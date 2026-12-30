// @vitest-environment node
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'
import { sampleOf } from './build/plugin.js'
import { RESULTS } from './results.js'
import { firstLanguage, LANGUAGES, languagesAsked, WORDS, type Language, type Versions } from './words/index.js'

/**
 * The page's words in its four languages, read as the page renders them:
 * every value, a function called with the arguments the page gives it.
 * TypeScript's `satisfies Words` holds that no word is missing; this holds
 * what is said. It reads index.html too, the one text the page has outside
 * them, and says which.
 */
const VERSIONS: Versions = { validator: '7.0.2', r4: '4.0.1', sdc: '4.0.0', chOrf: '3.0.2', chCore: '6.0.0', chTerm: '3.3.0', verapdf: '1.30.3' }

/** Every text of `words`, as rendered: one that counts, for one and for several. */
function texts(words: unknown): string[] {
  if (typeof words === 'string') return [words]
  if (typeof words === 'function') return [VERSIONS, 1, 2].map((argument) => String((words as (argument: unknown) => unknown)(argument)))
  if (typeof words === 'object' && words !== null) return Object.values(words).flatMap(texts)
  return [String(words)]
}

const html = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.html'), 'utf8')

/**
 * Each "open source" in `text`, however it is spelt -- with a space, a
 * no-break space, a hyphen or none, in any case -- that no negation stands
 * shortly before, in any of the page's languages.
 */
function unnegatedOpenSource(text: string): string[] {
  const negation = /(?:^|[\s(’'])(?:not|nicht|kein\w*|pas|non|né)\s[^.]{0,20}$/i
  return [...text.matchAll(/open[\s\u00a0\u2011-]*source/gi)].filter((found) => !negation.test(text.slice(0, found.index))).map((found) => found[0])
}

/**
 * What a statement about cookies, tracking, analytics or measurement looks
 * like in the page's languages: the words, and the stems of the words, a
 * translation of such a statement would use.
 */
const TRACKING =
  /cookie|track|traceur|tra[cç]age|tracciament|suivi|verfolg|reichweit|datenerheb|pistage|mesure d.audience|misurazion|telemetr|analy[st]|analisi|statisti/i

describe("the page's words", () => {
  // An empty word renders as nothing: a button with no name, a heading
  // that says nothing, and TypeScript is satisfied by ''.
  test('are none of them empty, in any language', () => {
    for (const language of LANGUAGES)
      expect(
        texts(WORDS[language]).filter((text) => text.trim() === ''),
        language,
      ).toEqual([])
  })

  // The letter is attached as PDF/A-2b because veraPDF judges it so in
  // CI (0019): the sentence that says what CI checks names that judge, at
  // the release its register pins, in every language.
  test('name veraPDF at its release where they say what CI checks, in every language', () => {
    for (const language of LANGUAGES) expect(WORDS[language].about.conformance(VERSIONS), language).toContain(`veraPDF ${VERSIONS.verapdf}`)
  })

  // HL7 asks a prominent first mention of its marks with ®; the lead is
  // where the page first names the standard, in every language.
  test('name the HL7® FHIR® standard in the lead, in every language', () => {
    for (const language of LANGUAGES) expect(WORDS[language].lead, language).toMatch(/HL7® FHIR®/)
  })

  // A sentence that sends a visitor to «Compilare» where the control says
  // «Compila» sends them nowhere: what is quoted is what a control, a result
  // or a field of the referral is called, in the page's language.
  test('quote only what the page or its form calls something, where they say what to do', () => {
    const referral = sampleOf().form.i18n?.messages
    for (const language of LANGUAGES) {
      const words = WORDS[language]
      const called = [
        ...Object.values(words.views),
        ...Object.values(words.results.tabs),
        words.details.change,
        words.resources.technical(1),
        ...Object.values(referral?.[language] ?? {}).map((text) => String(text).replaceAll("'", '’')),
      ]
      const said = [...texts([words.example.each, words.todo, words.wrongDetail, words.formRule]), words.about.making('0'), words.details.intro]
      const quoted = said.flatMap((text) =>
        [...text.matchAll(/„([^“]+)“|“([^”]+)”|«\u00a0([^»]+)\u00a0»|«([^»]+)»/g)].map(
          (found) =>
            found
              .slice(1)
              .find((part) => part !== undefined)
              ?.trim() ?? '',
        ),
      )
      expect(quoted.length, language).toBeGreaterThan(8)
      expect(
        quoted.filter((name) => !called.includes(name)),
        language,
      ).toEqual([])
    }
  })

  // The chooser is as wide as its longest name, and on a phone it is cut:
  // two examples whose names begin alike would then be one.
  test('name each example shortly, and no two alike, in every language', () => {
    for (const language of LANGUAGES) {
      const names = Object.values(WORDS[language].example.each).map(({ name }) => name)
      expect(
        names.filter((name) => name.length > 32),
        language,
      ).toEqual([])
      expect(new Set(names.map((name) => name.slice(0, 12))).size, language).toBe(names.length)
    }
  })

  // "Never call it open source" (CLAUDE.md): the phrase may stand only
  // where the page says it is not, as NOTICE does. index.html's
  // description is what a search engine shows of the page (0018), so it
  // is read too.
  test('say "open source" only after a negation, in any language or in index.html', () => {
    for (const language of LANGUAGES)
      expect(
        texts(WORDS[language]).flatMap((text) => unnegatedOpenSource(text).map((found) => `${found}: ${text}`)),
        language,
      ).toEqual([])
    expect(unnegatedOpenSource(html), 'index.html').toEqual([])
  })

  // The reading itself, on the spellings a translation would use: German
  // writes "Open-Source", English "opensource" or with a no-break space,
  // and each language negates in its own words.
  test.each([
    ['Es ist Open-Source-Software.', ['Open-Source']],
    ['It is opensource.', ['opensource']],
    ['It is open source.', ['open source']],
    ['Formancy Health is open source.', ['open source']],
    ['Es ist nicht Open Source.', []],
    ['Es ist keine Open-Source-Software.', []],
    ['Ce n’est pas de l’open source.', []],
    ['Non è né gratuito né open source.', []],
  ])('find an unnegated "open source" in "%s": %j', (text, found) => {
    expect(unnegatedOpenSource(text)).toEqual(found)
  })

  // The rightsholder's decision: the page says what it does with what is
  // typed, which its policy and the browser gate hold, and makes no
  // statement about cookies, tracking or analytics, which rest on the
  // zone's settings and no gate of this repository's.
  test('say nothing of cookies, tracking or analytics, in any language or in index.html', () => {
    for (const language of LANGUAGES)
      expect(
        texts(WORDS[language]).filter((text) => TRACKING.test(text)),
        language,
      ).toEqual([])
    expect(html).not.toMatch(TRACKING)
  })

  // The reading itself, on the statement each language would make.
  test.each([
    ['de-CH', 'Es gibt keine Nachverfolgung und keine Reichweitenmessung.'],
    ['fr', 'Sans pistage ni mesure d’audience.'],
    ['it', 'Nessuna misurazione del pubblico.'],
    ['en', 'No telemetry is sent.'],
  ])('would find such a statement in %s: "%s"', (_language, statement) => {
    expect(statement).toMatch(TRACKING)
  })

  // The banner is the page's statement of what its data is and what it
  // does with what is typed, reviewed in each language for its three
  // parts: the data is synthetic, a real patient's does not belong in it,
  // and the page sends what is typed nowhere and keeps none of it. A
  // translation that dropped one would still be a banner, and say less.
  const BANNER: Readonly<Record<Language, readonly string[]>> = {
    'de-CH': ['erfundenen Daten', 'echte Patientendaten gehören nicht hinein', 'sendet es nirgendwohin', 'behält nichts davon'],
    fr: ['données fictives', 'données réelles de patients n’y ont pas leur place', 'ne l’envoie nulle part', 'n’en conserve rien'],
    it: ['dati fittizi', 'dati reali dei pazienti non vanno inseriti', 'non lo invia da nessuna parte', 'non ne conserva nulla'],
    en: ['synthetic data', 'real patient data does not belong in it', 'sends it nowhere', 'keeps none of it'],
  }
  test.each(LANGUAGES)("hold the banner's three statements, in %s", (language) => {
    expect(BANNER[language].filter((part) => !WORDS[language].banner.includes(part))).toEqual([])
  })

  // After a change the Questionnaire and the letter's Bundles are still the
  // corpus's, and say so beside them: the status line names the two
  // resources the answers make, and no other, in every language.
  test('say, once the answers are changed, that the response and the CH ORF document changed, and nothing else', () => {
    for (const language of LANGUAGES) {
      const { changed } = WORDS[language].form
      expect(changed, language).toContain('QuestionnaireResponse')
      expect(changed, language).toMatch(/CH.ORF/)
      expect(changed, language).not.toMatch(/Bundle|Questionnaire(?!Response)/)
    }
  })

  // Of the measurements it is the Observations, and there is no CH ORF document to speak of.
  test('say, once the measurements are changed, that the response and the Observations changed, and nothing else', () => {
    for (const language of LANGUAGES) {
      const { remeasured } = WORDS[language].form
      expect(remeasured, language).toContain('QuestionnaireResponse')
      expect(remeasured, language).toContain('Observation')
      expect(remeasured, language).not.toMatch(/CH.ORF|Bundle|Questionnaire(?!Response)/)
    }
  })

  // The list of fields is a reading of the resource beside it, and the page says
  // what it is not, reviewed in each language for its parts: it is read
  // from the JSON, not from the form; what it does not read is in the JSON
  // alone, a read-only or a hidden item's flag among it, which an item
  // read out as a question would otherwise hide; it is no FHIR renderer;
  // it validates nothing; and Health renders no Questionnaire, which is
  // where it ends and LHC-Forms and their like begin (0013). A translation
  // that dropped one would claim more than the page does.
  const READ_OUT: Readonly<Record<Language, readonly string[]>> = {
    'de-CH': [
      'aus dem JSON daneben',
      'nicht aus dem Formular',
      'Der Rest steht nur im JSON',
      'schreibgeschützt',
      'verborgen',
      'kein FHIR-Renderer',
      'validiert nichts',
      'zeichnet keinen',
    ],
    fr: [
      'du JSON à côté',
      'non du formulaire',
      'Le reste n’est que dans le JSON',
      'lecture seule',
      'caché',
      'pas un moteur de rendu FHIR',
      'ne valide rien',
      'n’en dessine aucun',
    ],
    it: [
      'dal JSON accanto',
      'non dal modulo',
      'Il resto sta solo nel JSON',
      'sola lettura',
      'nascosto',
      'non è un renderer FHIR',
      'non valida nulla',
      'non ne disegna nessuno',
    ],
    en: [
      'from the JSON beside them',
      'not from the form',
      'The rest is in the JSON alone',
      'read-only',
      'hidden',
      'no FHIR renderer',
      'validates nothing',
      'draws none',
    ],
  }
  test.each(LANGUAGES)("hold the read-out's statements of what it is and is not, in %s", (language) => {
    expect(READ_OUT[language].filter((part) => !WORDS[language].about.reading.includes(part))).toEqual([])
  })

  // The Questionnaire's title is a plain string in formancy's spec 0.15.0,
  // written untranslated (0006), and the list says so of it: a page that
  // said the Questionnaire was in four languages would say of the title
  // what the list denies.
  const QUESTIONNAIRE: Readonly<Record<Language, readonly string[]>> = {
    'de-CH': ['seine Items in den vier Sprachen des Formulars', 'sein Titel in der einen Sprache'],
    fr: ['ses items dans les quatre langues du formulaire', 'son titre dans la seule langue'],
    it: ['i suoi item nelle quattro lingue del modulo', 'il titolo nell’unica lingua'],
    en: ['its items in the form’s four languages', 'its title in the one language'],
  }
  test.each(LANGUAGES)('say of the Questionnaire that its items are in four languages and its title in one, in %s', (language) => {
    expect(QUESTIONNAIRE[language].filter((part) => !WORDS[language].about.questionnaire.includes(part))).toEqual([])
  })

  // "Questionnaire ist kein Formular?": the page says of itself that the
  // form is what becomes the Questionnaire, item by item, its keys the
  // linkIds the read-out names, in every language.
  test('say that the form becomes the Questionnaire, its keys the linkIds', () => {
    for (const language of LANGUAGES) expect(WORDS[language].about.making('0.15.0'), language).toMatch(/Questionnaire[^]*linkId/)
  })

  // The verdict is read before anything else, and counts: said of the wrong
  // result, or of several where there is one, it sends a person looking for
  // what is not there. A number past one is in the sentence.
  test('say of each result that it is not made, and how often it is refused, differently for one and for several', () => {
    for (const language of LANGUAGES) {
      const { refused } = WORDS[language].verdict
      const said = RESULTS.flatMap((result) => [refused[result].one('x'), refused[result].several(3)])
      expect(new Set(said).size, language).toBe(2 * RESULTS.length)
      expect(
        RESULTS.filter((result) => !refused[result].several(3).includes('3')),
        language,
      ).toEqual([])
    }
  })

  // The first thing on the page that names the standard names it with HL7's
  // marks (0003): what an example shows stands over the lead (0050), and a
  // word of the page's above it that named the standard bare would be the first.
  test('name the standard above the lead only with its marks', () => {
    for (const language of LANGUAGES) {
      const { home, title, views, example, form, verdict, list, readOut, why, wrongDigit, todo, places } = WORDS[language]
      expect(
        texts([home, title, views, example, form, verdict, list, readOut, why, wrongDigit, todo, places]).filter((text) =>
          /HL7|FHIR/.test(text.replaceAll('HL7® FHIR®', '')),
        ),
        language,
      ).toEqual([])
    }
  })

  // French sets a space before a colon, a question mark and the like, and
  // one that breaks leaves the mark alone at the head of the next line.
  test('hold a French mark to its word by a space that does not break', () => {
    expect(texts(WORDS.fr).filter((text) => / [:;?»]| !(?!=)|« /.test(text))).toEqual([])
  })

  // WCAG 2.2 SC 2.5.3, Label in Name: a way to a field is named by what it
  // shows, then the field, so speaking its visible words presses it.
  test('name each way to a field by its visible words, then the field', () => {
    for (const language of LANGUAGES) {
      const { toField, toFieldOf } = WORDS[language].readOut
      expect(toFieldOf('Fachgebiet').startsWith(toField), language).toBe(true)
      expect(toFieldOf('Fachgebiet').endsWith('Fachgebiet'), language).toBe(true)
    }
  })

  // An untranslated text is said to be, with the language it is in, which
  // the reader is not reading the page in.
  test('name the language an untranslated text is in', () => {
    for (const language of LANGUAGES) expect(WORDS[language].readOut.untranslated('de-CH'), language).toContain('de-CH')
  })

  // The page's language is the form's: a language the page offers and the
  // form's catalogue lacks would draw the form in its default language
  // under another page's words, and the Questionnaire would lack it.
  test("are the form's languages, which the Questionnaire carries", () => {
    const sample = sampleOf()
    expect(Object.keys(sample.form.i18n?.messages ?? {})).toEqual([...LANGUAGES])
    expect(sample.questionnaireContext.languages).toEqual([...LANGUAGES])
  })
})

describe('the language the page opens in', () => {
  // A Swiss visitor's browser says de-CH, fr-CH or it-CH, an Austrian's
  // de-AT: each reads the page in its language, and anyone else in
  // English, never in the first language of the list.
  test('is the first the browser prefers that the page has, by its language, and English otherwise', () => {
    expect(firstLanguage(['de-AT', 'en'])).toBe('de-CH')
    expect(firstLanguage(['fr-CH'])).toBe('fr')
    expect(firstLanguage(['es-ES', 'IT'])).toBe('it')
    expect(firstLanguage(['en-GB', 'de'])).toBe('en')
    expect(firstLanguage(['es'])).toBe('en')
    expect(firstLanguage([])).toBe('en')
  })

  // A visitor who came from an English page with a German browser read a German one: formancy.ai is in
  // English alone, and its link could not say so. One the page does not have is passed over, never an error.
  test('is the one the link asks for before the browser is asked, where the page has it', () => {
    const at = (search: string): Language => firstLanguage(languagesAsked(search, ['de-CH', 'fr']))
    expect(at('?lang=en')).toBe('en')
    expect(at('?example=letter&lang=IT-ch')).toBe('it')
    expect(at('?lang=es')).toBe('de-CH')
    expect(at('?lang=')).toBe('de-CH')
    expect(at('?lang=%F0')).toBe('de-CH')
    expect(at('')).toBe('de-CH')
  })
})
