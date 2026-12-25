/**
 * What an item of the Questionnaire says, in the page's language: its
 * linkId, type, whether it is required or repeats, its code, its unit and
 * what is made of its answer where it is an observation, its options, and the
 * conditions that show it, as `readOut` reads them of the bytes shown below
 * (0013). A text the resource holds in another language than the page's is
 * marked with that language, for a screen reader to read it in, and said to
 * be untranslated. Nothing here is a value of a person's: the texts are the
 * resource's.
 */
import { useId } from 'react'
import type { ReadAnswer, ReadCode, ReadCondition, ReadItem, Wording } from './read-out.js'
import type { Words } from './words/index.js'

type ReadOutWords = Words['readOut']

/** A text, marked with its language where it stands in for the page's. */
export function Said({ wording }: { readonly wording: Wording }) {
  // lang="" says the language is unknown, which is what a resource that names none leaves it.
  return wording.untranslated ? <span lang={wording.lang ?? ''}>{wording.text}</span> : <>{wording.text}</>
}

/** That a text is the resource's own, standing in for a translation it lacks, and in which language. */
export function Untranslated({ wording, words }: { readonly wording: Wording; readonly words: ReadOutWords }) {
  if (!wording.untranslated) return null
  return (
    <>
      {' '}
      <span className="untranslated">({wording.lang === undefined ? words.unnamedLanguage : words.untranslated(wording.lang)})</span>
    </>
  )
}

/** The code system's name a person knows it by, or its uri. */
const systemOf = (system: string): string => (system === 'http://loinc.org' ? 'LOINC' : system)

/** A code as the resource has it, and its system's own word for it, which is English. */
export function Code({ of: { system, code, display } }: { readonly of: ReadCode }) {
  return (
    <>
      <code>{code}</code>
      {display === undefined ? null : <span lang="en"> {display}</span>} ({systemOf(system)})
    </>
  )
}

interface ItemFactsProps {
  readonly item: ReadItem
  /** Whether some answer of the form is an observation, so that of one that is none it is said. */
  readonly observing?: boolean
  readonly words: ReadOutWords
}

export function ItemFacts({ item, observing = false, words }: ItemFactsProps) {
  const id = useId()
  return (
    <dl className="facts">
      <dt>
        <code>linkId</code>
      </dt>
      <dd>
        <code>{item.linkId}</code>
      </dd>
      <dt>{words.type}</dt>
      <dd>
        {words.types[item.type]} (<code>{item.type}</code>)
      </dd>
      <dt>{words.required}</dt>
      <dd>{item.required ? words.yes : words.no}</dd>
      <dt>{words.repeats}</dt>
      <dd>{item.repeats ? words.yes : words.no}</dd>
      {item.codes.length === 0 ? null : (
        <>
          <dt>{words.code}</dt>
          {item.codes.map((code) => (
            <dd key={`${code.system}|${code.code}`}>
              <Code of={code} />
            </dd>
          ))}
        </>
      )}
      {item.unit === undefined ? null : (
        <>
          <dt>{words.unit}</dt>
          <dd>{item.unit}</dd>
        </>
      )}
      {item.observed === undefined && !observing ? null : (
        <>
          <dt>{words.observed.label}</dt>
          <dd>{words.observed[item.observed ?? 'none']}</dd>
        </>
      )}
      {item.valueSet === undefined ? null : (
        <>
          <dt>{words.options}</dt>
          <dd>
            {words.fromValueSet} <code>{item.valueSet}</code>
          </dd>
        </>
      )}
      {item.options.length === 0 ? null : (
        <>
          <dt id={`${id}-options`}>{words.options}</dt>
          <dd>
            <ul aria-labelledby={`${id}-options`}>
              {item.options.map(({ code, display }) => (
                <li key={code}>
                  {display === undefined ? <code>{code}</code> : <Said wording={display} />}
                  {display === undefined ? null : <Untranslated wording={display} words={words} />}
                </li>
              ))}
            </ul>
          </dd>
        </>
      )}
      {item.conditions.length === 0 ? null : (
        <>
          <dt id={`${id}-when`}>{words.shownWhen}</dt>
          <dd>
            {item.behaviour === undefined ? null : <p>{words.joined[item.behaviour]}</p>}
            <ul aria-labelledby={`${id}-when`}>
              {item.conditions.map((condition, index) => (
                // Conditions have no identity of their own but their place in the resource's list.
                <li key={index}>
                  <Condition condition={condition} words={words} />
                </li>
              ))}
            </ul>
          </dd>
        </>
      )}
    </dl>
  )
}

/** A condition in words: the question by its text and linkId, the operator, and the answer. */
export function Condition({ condition, words }: { readonly condition: ReadCondition; readonly words: ReadOutWords }) {
  const { question, questionText, operator, answer } = condition
  const asked = (
    <>
      {questionText === undefined ? null : (
        <>
          <q>
            <Said wording={questionText} />
          </q>{' '}
        </>
      )}
      (<code>{question}</code>)
    </>
  )
  if (operator === 'exists') {
    return (
      <>
        {asked} {answer.kind === 'boolean' && answer.value ? words.answered : words.unanswered}
      </>
    )
  }
  const said = operator === '=' ? words.is : operator === '!=' ? words.isNot : answer.kind === 'moment' ? words.moments[operator] : words.numbers[operator]
  return (
    <>
      {asked} {said} <Answer answer={answer} words={words} />
    </>
  )
}

function Answer({ answer, words }: { readonly answer: ReadAnswer; readonly words: ReadOutWords }) {
  switch (answer.kind) {
    case 'boolean':
      return <q>{answer.value ? words.yes : words.no}</q>
    case 'option':
      return answer.display === undefined ? (
        <code>{answer.code}</code>
      ) : (
        <q>
          <Said wording={answer.display} />
        </q>
      )
    case 'string':
      return <q>{answer.value}</q>
    case 'number':
    case 'moment':
      return <>{answer.value}</>
  }
}
