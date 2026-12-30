/**
 * The page's words, in its four languages (0012): Swiss German first, then
 * French and Italian, and English, the languages the demo's form is
 * written in and Formancy Report's pages are in.
 *
 * One file per language, each `satisfies Words`, so a word missing from
 * one fails the typecheck rather than showing another language's. What is
 * not here is English in every language, as its owner wrote it: HL7's and
 * LOINC's notices, the sentence of CLAUDE.md that says what the product
 * is not, and the packages' refusals, which the page shows as they are.
 * Every number and version a sentence names is handed in, from the
 * registers the build reads, and never typed here.
 *
 * The German and English notices follow the wording the design read for
 * them; the French and Italian are translations, which the rightsholder
 * reads before they ship.
 */
import type { FormWords } from '@formancy/core/words'
import type { ExampleId, Letters } from '../examples.js'
import type { Unfit } from '../naming.js'
import type { Unopened } from '../own.js'
import type { ItemType } from '../read-out.js'
import type { ResultId } from '../results.js'
import { de } from './de.js'
import { en } from './en.js'
import { fr } from './fr.js'
import { it } from './it.js'

/** The page's languages, as BCP 47 tags in their canonical case, its default first. */
export const LANGUAGES = ['de-CH', 'fr', 'it', 'en'] as const

export type Language = (typeof LANGUAGES)[number]

/** The releases a conformance sentence names: the validator, each guide and veraPDF, as the registers pin them. */
export interface Versions {
  readonly validator: string
  readonly verapdf: string
  readonly r4: string
  readonly sdc: string
  readonly chOrf: string
  readonly chCore: string
  readonly chTerm: string
}

/** R4's orderings, said in words of a number or of a moment. */
export type Ordering = '>' | '<' | '>=' | '<='

/** Something counted, said in the page's language: one of it, or several. */
export type Counted = (count: number) => string

/** The rules of a refusal the page has words of its own for; `other` for the rest. */
export type Reached =
  | 'version'
  | 'unmapped'
  | 'required'
  | 'bound'
  | 'grammar'
  | 'range'
  | 'invalid'
  | 'missing'
  | 'option'
  | 'answer-type'
  | 'language-tag'
  | 'check-digit'
  | 'mismatch'
  | 'other'

export interface Words {
  /** The language's name in itself, as the language select offers it. */
  readonly name: string
  /** The language select's label. */
  readonly language: string
  readonly skip: string
  readonly title: string
  /** The first mention of the standard, with HL7's marks, as HL7 asks of a prominent one. */
  readonly lead: string
  readonly banner: string
  /**
   * The words formancy's renderer draws that the page gives it: the
   * submit control's, and in Italian, which formancy 0.15.0 does not ship,
   * every word the demo's form draws in the states a visitor reaches.
   */
  readonly formancy: FormWords
  /** The way back to formancy.ai, at the head of the page. */
  readonly home: string
  /** What the page's main part shows: the list of fields, or the form to fill in. */
  readonly views: { readonly label: string; readonly fields: string; readonly fill: string; readonly compare: string }
  /** The choice of what is open, in two parts: the examples that are whole, and those broken on purpose (0050). */
  readonly example: {
    readonly label: string
    readonly works: string
    readonly onPurpose: string
    readonly own: (title: string) => string
    /** Each by its name, and what it shows, for somebody who knows neither the standard nor the product; and, of one that works, what is made of it and what to look at, said over its fields alone. */
    readonly each: { readonly [Example in ExampleId]: { readonly name: string; readonly shows: string; readonly makes?: string; readonly look?: string } }
  }
  /** Opening a form of the visitor's own (0039). */
  readonly open: {
    readonly button: string
    readonly heading: string
    readonly file: string
    /** Said beside it: a file may be let go on the page as well. */
    readonly orLetGo: string
    readonly paste: string
    readonly go: string
    /** What becomes of the form: it stays in the browser. */
    readonly stays: string
    /** Said over the page while a file is held over it. */
    readonly letGo: string
    readonly why: Readonly<Record<Unopened | 'unread', string>>
  }
  /** What a Questionnaire needs and a form does not say, for the visitor to say. */
  readonly details: {
    readonly heading: string
    readonly intro: string
    readonly base: string
    readonly baseIs: string
    readonly version: string
    readonly versionIs: string
    readonly status: string
    readonly statuses: Readonly<Record<'draft' | 'active' | 'retired' | 'unknown', string>>
    readonly languages: string
    readonly languagesAre: string
    readonly apply: string
    readonly change: string
  }
  /** The form, and what the page says of the answers it holds. */
  readonly form: {
    readonly heading: string
    readonly sample: string
    readonly changed: string
    /** The same of the measurements. */
    readonly remeasured: string
    readonly broken: string
    /** Of a form of the visitor's own, answered or not. */
    readonly own: string
    /** Where formancy's engine cannot run the form. */
    readonly undrawn: string
    readonly reset: string
  }
  /** The one thing said of everything made, at the head of the page (src/results.ts). */
  readonly verdict: {
    readonly made: string
    /** Of the measurements, and how many Observations are made of them. */
    readonly observed: Counted
    /** What there is none of, and why: of the one place that is refused, or how many are (0050). */
    readonly refused: Readonly<Record<ResultId, { readonly one: (why: string) => string; readonly several: Counted }>>
    /** Of a form of the visitor's own, of which two results are made; `missing` while required answers are. */
    readonly own: { readonly made: string; readonly missing: Counted }
    readonly toPlace: string
    readonly toNextPlace: string
  }
  /** What a refusal is about where no field is. */
  readonly places: { readonly form: string; readonly details: string; readonly context: string; readonly letter: string }
  readonly list: {
    readonly heading: string
    readonly field: string
    /** Said over the form's own fields, where there is no Questionnaire to read. */
    readonly fromForm: string
    /** The search over a long list, and what it says where nothing is found. */
    readonly find: string
    readonly none: string
  }
  /**
   * What a refusal's rule means, said before the package's own words: for
   * the rules the page's examples and a visitor's typing reach, and for any
   * other, that the package refuses.
   */
  readonly why: Readonly<Record<Reached, string>>
  /** The same of a wrong check digit, where the page knows whose: of an AHV number, or a GLN. */
  readonly wrongDigit: { readonly ahvn13: string; readonly gln: string }
  /** The same of a rule of the form, which is not to be read as one of the field it is about; and what to do. */
  readonly formRule: { readonly why: string; readonly todo: string }
  /** What somebody can do about it (0050): of a version, use one of those that are read, the first to the last. */
  readonly todo: Readonly<Record<Exclude<Reached, 'version'>, string>> & { readonly version: (first: string, last: string) => string }
  /** The same of what is said beside a form of the visitor's own, in a dialog and not in an answer. */
  readonly wrongDetail: string
  /** That a text is missing in a language asked for, by its tag: the refusal names it, and so does the page. */
  readonly missingIn: (tag: string) => string
  /** Two versions of a form, compared as their Questionnaires (0040). */
  readonly compare: {
    readonly heading: string
    readonly detail: string
    readonly change: string
    readonly what: string
    /** The Questionnaire apart from its items. */
    readonly whole: string
    readonly example: string
    readonly none: string
    readonly openBefore: string
    readonly unmade: Readonly<Record<'before' | 'after', string>>
    readonly nothing: string
    readonly nothingBeside: string
    readonly kinds: Readonly<Record<'added' | 'removed' | 'moved' | 'changed', string>>
    /** The items that are the same: a field's help is one of its own, so they are not said to be fields. */
    readonly same: Counted
    /** Lines that are the same, folded. */
    readonly unchanged: Counted
    readonly asJson: string
    readonly lines: (gone: number, come: number) => string
    /** R4's members the page has a word for, and what an observation's extensions say; any other is named as R4 names it. */
    readonly members: Readonly<
      Record<
        'text' | '_text' | 'type' | 'required' | 'repeats' | 'answerOption' | 'enableWhen' | 'title' | 'version' | 'status' | 'code' | 'unit' | 'observed',
        string
      >
    >
  }
  /** The program that makes the Questionnaire, beside what it makes (0041). */
  readonly program: {
    readonly tab: string
    readonly heading: string
    /** The text itself, within what the heading names. */
    readonly code: string
    readonly intro: string
    /** Of the measurements, whose program goes on to their Observations. */
    readonly measured: string
    /** Of a form of the visitor's own whose Observations it goes on to: the answers stand beside it (0048). */
    readonly own: string
    readonly copy: string
  }
  /** What was made, beside the list or the form. */
  readonly results: {
    readonly label: string
    /** Short: with the program's, they stand in one line beside the list and on a phone. */
    readonly tabs: Readonly<Record<ResultId, string>>
    /** The way to the result where the window is too narrow to hold it beside the list. */
    readonly show: string
    readonly previous: string
    readonly next: string
    readonly close: string
    /** The lines not drawn, before those that are and after them. */
    readonly earlier: Counted
    readonly later: Counted
    readonly more: Counted
    /** Over the form's own text, which stands where a resource would: whose it is. */
    readonly placeInForm: string
    readonly translations: Counted
    readonly long: (letters: string) => string
    readonly copy: string
    readonly copied: string
    readonly notCopied: string
    readonly fresh: Counted
  }
  readonly resources: {
    readonly asJson: (resource: string) => string
    readonly download: (file: string) => string
    readonly madeBy: (maker: string) => string
    readonly corpus: (file: string) => string
    /** Before the package's own words, which stand folded under the page's. */
    readonly refusedBy: (maker: string) => string
    readonly technical: Counted
    readonly failed: string
  }
  readonly questionnaire: { readonly heading: string }
  /** The Questionnaire read out from its JSON, item by item (0013). */
  readonly readOut: {
    readonly type: string
    /** Each item type the read-out reads, in words. */
    readonly types: Readonly<Record<ItemType, string>>
    readonly required: string
    readonly repeats: string
    readonly yes: string
    readonly no: string
    /** Of an observation (0047): its code, the unit its number is in, and what is made of its answer. */
    readonly code: string
    readonly unit: string
    readonly observed: { readonly label: string; readonly own: string; readonly component: string; readonly none: string }
    readonly options: string
    /** Said before the canonical of the value set a question's options come from, which the resource does not hold. */
    readonly fromValueSet: string
    readonly shownWhen: string
    /** How several conditions join: R4's enableBehavior `all` and `any`. */
    readonly joined: { readonly all: string; readonly any: string }
    readonly is: string
    readonly isNot: string
    readonly answered: string
    readonly unanswered: string
    /** An ordering of a number. */
    readonly numbers: Readonly<Record<Ordering, string>>
    /** An ordering of a date, a time, or both. */
    readonly moments: Readonly<Record<Ordering, string>>
    /** The heading of an item with no text, which a hidden field is. */
    readonly noText: string
    /** Said of a text the resource holds no translation of into the page's language: its own, in `language`. */
    readonly untranslated: (language: string) => string
    /** The same, where the resource names no language. */
    readonly unnamedLanguage: string
    readonly toField: string
    /** The way to a field's name: its visible words, then the field's. */
    readonly toFieldOf: (field: string) => string
    readonly notShown: string
    /** What the page says where the read-out stopped: the JSON alone stands. */
    readonly unread: string
  }
  readonly response: { readonly heading: string; readonly notMade: string }
  /** The Observation a field's answer is in (0047). */
  readonly observations: {
    readonly heading: string
    readonly notMade: string
    /** Who made it, of what, and who gives the code and the unit. */
    readonly madeBy: (maker: string) => string
    /** Of a field the host does not say is one, and the way to its answer. */
    readonly none: string
    readonly toAnswers: string
    /** Of a field of the visitor's own form they have not said is one, while required answers are missing, and who gave what (0048). */
    readonly unnamed: string
    readonly unfinished: Counted
    readonly madeOfYours: (maker: string) => string
    /** The ways to where it is answered, and to the required answer that is missing. */
    readonly answer: string
    readonly toMissing: string
    /** Why none can be made of a field. */
    readonly cannot: Readonly<Record<Unfit, string>>
    readonly unanswered: string
    readonly value: string
    /** Of a panel's number nobody typed, and of one nobody was asked for. */
    readonly missing: string
    readonly unasked: string
  }
  /** What a visitor says of a field of their own form that is an observation (0048). */
  readonly naming: {
    /** The ways to it: from a field that is none yet, and from one that is. */
    readonly start: string
    readonly change: string
    readonly remove: string
    /** The dialog's, before the field's name. */
    readonly heading: string
    readonly intro: string
    readonly group: string
    /** What nobody checks of it. */
    readonly unchecked: string
    readonly code: string
    readonly codeIs: string
    readonly groupCodeIs: string
    readonly display: string
    readonly displayIs: string
    readonly unit: string
    readonly unitIs: string
    readonly unitText: string
    readonly unitTextIs: string
    readonly category: string
    readonly categoryIs: string
    /** No category. */
    readonly none: string
    readonly system: string
    readonly systemIs: string
    /** Before the names of the group's fields that can be no component. */
    readonly left: string
    /** Of the fields, by key, that something was said of and nothing is in this version of the form: it has them no more, or not as they were. */
    readonly gone: (keys: string) => string
    /** What is missing, and what to do: at the input it is typed in. */
    readonly needs: { readonly [Needed in 'code' | 'unit' | 'category' | 'system' | 'components']: string }
    /** Why it is refused, where the package's rule alone does not say it. */
    readonly twice: string
    readonly unfit: string
  }
  readonly document: { readonly heading: string; readonly notMade: string }
  readonly letter: {
    readonly heading: string
    /** What the PDF is: the PDF/A-2b render, or the plain one, which an example declares PDF/A-2b on purpose. */
    readonly is: { readonly [Render in keyof Letters]: (report: string) => string }
    readonly placement: string
    readonly data: string
    readonly binary: string
  }
  readonly about: {
    readonly heading: string
    readonly evaluation: string
    /** The form, what becomes of it, and who makes and refuses each resource. */
    readonly making: (formancy: string) => string
    /** What the list of fields is read from, and what it is not (0013). */
    readonly reading: string
    readonly questionnaire: string
    /** Where an observation's code and unit come from, and what the page's measurements are not. */
    readonly observations: string
    readonly document: string
    readonly purpose: string
    readonly conformance: (versions: Versions) => string
    readonly register: string
    readonly affiliation: string
    readonly licence: string
  }
  /**
   * The footer's links: the repository, its licence, the notices of what the
   * page bundles, and formancy.ai's legal notice and privacy notice, whose
   * words say the pages they open are in English.
   */
  readonly footer: {
    readonly repository: string
    readonly licence: string
    readonly notices: string
    readonly legal: string
    readonly privacy: string
  }
  /** What the page says when something throws that no package refuses with. */
  readonly broken: string
}

export const WORDS: Readonly<Record<Language, Words>> = { 'de-CH': de, fr, it, en }

/**
 * What `firstLanguage` is asked with: the language the address asks for, as
 * `?lang=en` in `search`, before what the browser prefers. A page that links
 * the demo is in a language of its own, which the browser does not know.
 */
export const languagesAsked = (search: string, preferred: readonly string[]): readonly string[] => [...new URLSearchParams(search).getAll('lang'), ...preferred]

/**
 * The page's language for a browser that prefers `preferred`, in its
 * order: the first whose language is one of the page's, by its primary
 * subtag, so `de-AT` reads the Swiss German page and `fr-CH` the French;
 * English when none is.
 */
export function firstLanguage(preferred: readonly string[]): Language {
  for (const tag of preferred) {
    const primary = tag.split('-')[0]?.toLowerCase()
    const found = LANGUAGES.find((language) => language.split('-')[0] === primary)
    if (found !== undefined) return found
  }
  return 'en'
}
