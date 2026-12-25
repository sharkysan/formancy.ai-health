/** The head of the page: the way back to formancy.ai, what is open, what of it is shown, and the page's language. */
import { EXAMPLES, isOnPurpose, type OpenedId } from './examples.js'
import { Icon } from './icons.js'
import { LINKS } from './links.js'
import { LANGUAGES, WORDS, type Language, type Words } from './words/index.js'

/** What the page's main part shows. */
export type View = 'fields' | 'fill' | 'compare'

const VIEWS: readonly View[] = ['fields', 'fill', 'compare']

interface BarProps {
  readonly example: OpenedId
  readonly onExample: (id: OpenedId) => void
  /** The visitor's own form's title, once there is one: it stays in the choice beside the examples. */
  readonly own: string | undefined
  readonly onOpen: () => void
  readonly view: View
  readonly onView: (view: View) => void
  readonly language: Language
  readonly onLanguage: (language: Language) => void
  readonly covered: boolean
  readonly words: Words
}

export function Bar({ example, onExample, own, onOpen, view, onView, language, onLanguage, covered, words }: BarProps) {
  return (
    <header className="bar" inert={covered}>
      <a className="home" href={LINKS.home} aria-label={words.home}>
        <Icon name="back" />
        <span>formancy.ai</span>
      </a>
      <h1>{words.title}</h1>
      <div className="tabs" role="group" aria-label={words.views.label}>
        {VIEWS.map((each) => (
          <button key={each} type="button" aria-pressed={each === view} onClick={() => onView(each)}>
            {words.views[each]}
          </button>
        ))}
      </div>
      <label className="choose example">
        <span>{words.example.label}</span>
        <select value={example} onChange={(event) => onExample(event.target.value as OpenedId)}>
          {own === undefined ? null : <option value="own">{words.example.own(own)}</option>}
          {EXAMPLES.map((each) => (
            <option key={each} value={each}>
              {isOnPurpose(each) ? words.refused.cases[each].heading : words.example[each]}
            </option>
          ))}
        </select>
      </label>
      <button type="button" className="primary open" onClick={onOpen}>
        {words.open.button}
      </button>
      <label className="choose">
        <span>{words.language}</span>
        <select value={language} onChange={(event) => onLanguage(event.target.value as Language)}>
          {LANGUAGES.map((each) => (
            <option key={each} value={each} lang={each}>
              {WORDS[each].name}
            </option>
          ))}
        </select>
      </label>
    </header>
  )
}
