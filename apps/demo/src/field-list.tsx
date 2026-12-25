/**
 * The fields, a row each: what the Questionnaire says of its items, or the
 * form's own fields where there is none (rows.ts). A refusal stands at the
 * row it is about, in the page's words, and what no field is about stands
 * above them all. Choosing a row brings its lines up beside the list; the
 * arrow keys go from row to row (0038).
 */
import type { Refusal } from '@formancy/health-core'
import { foldForMatch } from '@formancy/spec'
import { useId, useMemo } from 'react'
import { Choice, listed, type Chooses } from './choice.js'
import { isOnPurpose, type OpenedId } from './examples.js'
import { Icon } from './icons.js'
import { Condition, Said, Untranslated } from './item-facts.js'
import type { ReadOut } from './read-out.js'
import { eachOnce, placeId, type Place, type Row } from './rows.js'
import type { Reached, Words } from './words/index.js'

/** A refusal and what it is about. */
export interface Placed {
  readonly refusal: Refusal
  readonly place: Place
  /** Whether the field it is about is said to be an observation. */
  readonly named: boolean
}

/** What of an observation is missing at `path`. */
const neededAt = (path: string): 'components' | 'unit' | 'category' | 'code' =>
  path.endsWith('.components') ? 'components' : /\.unit(?:\.code)?$/.test(path) ? 'unit' : path.endsWith('.category') ? 'category' : 'code'

/**
 * What a refusal means, in the page's words, or that the package refuses: by
 * its rule, and of what is said to be an observation (0048) by where it is
 * too, since what is missing or does not fit there is a detail somebody can
 * put right, and not the form. `named` is whether the field it is about is
 * said to be one: the answer it starts with is then what is in the way.
 */
export function whyOf({ rule, language, path }: Pick<Refusal, 'rule' | 'language' | 'path'>, named: boolean, words: Words): string {
  if (path.startsWith('context.observations')) {
    if (rule === 'unmapped') return words.naming[path.endsWith(']') ? 'twice' : 'unfit']
    if (path.endsWith('.system')) return words.naming.needs.system
    if (rule === 'absent') return words.naming.needs[neededAt(path)]
  }
  if (named && rule === 'unmapped' && path.endsWith('.default')) return words.observations.cannot.default
  if (rule === 'missing' && language !== undefined) return words.missingIn(language)
  return Object.hasOwn(words.why, rule) ? words.why[rule as Reached] : words.why.other
}

interface FieldListProps {
  readonly rows: readonly Row[]
  /** The Questionnaire read out, where there is one. */
  readonly read: ReadOut | undefined
  /** The form's own title, which stands where there is no Questionnaire to read one of. */
  readonly title: string
  readonly refused: readonly Placed[]
  readonly chosen: Place
  /** A row the arrow keys came to. */
  readonly onChoose: (place: Place) => void
  /** A row pressed, by a pointer or the keyboard. */
  readonly onPress: (place: Place) => void
  /** What is looked for in it, where it is long enough to have a search. */
  readonly find: string
  readonly onFind: (find: string) => void
  readonly example: OpenedId
  /** The fields the version before was said to have observations of, and this one has not. */
  readonly gone: readonly string[]
  readonly words: Words
}

const NONE: readonly Placed[] = []

/** The rows past which the list has a search: as many as a window shows at once, about. */
const SEARCHED = 20

/** Every refusal by the place it is about. */
function byPlace(refused: readonly Placed[]): ReadonlyMap<string, readonly Placed[]> {
  const found = new Map<string, Placed[]>()
  for (const each of refused) {
    const at = found.get(placeId(each.place))
    if (at === undefined) found.set(placeId(each.place), [each])
    else at.push(each)
  }
  return found
}

export function FieldList({ rows: all, read, title, refused, chosen, onChoose, onPress, find, onFind, example, gone, words }: FieldListProps) {
  // As formancy matches a list's options: whatever its case and its accents.
  const wanted = foldForMatch(find.trim())
  const rows = wanted === '' ? all : all.filter(({ label, name }) => foldForMatch(`${label?.text ?? ''} ${name ?? ''}`).includes(wanted))
  const placed = useMemo(() => byPlace(refused), [refused])
  // What no field is about comes first, once each: a refusal of the whole form is above every field.
  const above = eachOnce(refused.map(({ place }) => place)).filter(({ kind }) => kind !== 'field')
  const order: readonly Place[] = [...above, ...rows.map(({ key }): Place => ({ kind: 'field', key }))]
  const { onKeyDown, choice } = listed(order, chosen, onChoose, onPress)
  const at = (place: Place) => placed.get(placeId(place)) ?? NONE
  // When a field is shown and what its answer is a measurement of are the
  // Questionnaire's to say: a column of either stands where a field has one,
  // since an empty one of the form's own fields would say always, or none.
  const columns = { conditions: all.some(({ item }) => (item?.conditions.length ?? 0) > 0), codes: all.some(({ item }) => (item?.codes.length ?? 0) > 0) }
  return (
    <>
      {isOnPurpose(example) ? <p className="note">{words.refused.cases[example].what}</p> : null}
      {read?.ok === true ? null : <p className="note">{read === undefined ? words.list.fromForm : words.readOut.unread}</p>}
      {gone.length === 0 ? null : <p className="note">{words.naming.gone(gone.join(', '))}</p>}
      {all.length <= SEARCHED ? null : (
        <label className="find">
          <span>{words.list.find}</span>
          <input type="search" autoComplete="off" value={find} onChange={(event) => onFind(event.target.value)} />
        </label>
      )}
      <table className={columns.conditions ? undefined : 'own'}>
        <caption>{read?.ok === true && read.title !== undefined ? <Title wording={read.title} words={words} /> : <strong>{title}</strong>}</caption>
        <thead>
          <tr>
            <th scope="col">{words.list.field}</th>
            <th scope="col" className="key">
              <code>linkId</code>
            </th>
            <th scope="col">{words.readOut.type}</th>
            <th scope="col" className="required">
              {words.readOut.required}
            </th>
            {columns.codes ? (
              <>
                <th scope="col" className="code">
                  {words.readOut.code}
                </th>
                <th scope="col" className="unit">
                  {words.readOut.unit}
                </th>
              </>
            ) : null}
            {columns.conditions ? (
              <th scope="col" className="when">
                {words.readOut.shownWhen}
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody onKeyDown={onKeyDown}>
          {above.map((place) => (
            <PlaceRow key={place.kind} name={place.kind === 'field' ? '' : words.places[place.kind]} refused={at(place)} choice={choice(place)} words={words} />
          ))}
          {rows.map((row) => (
            <FieldRow
              key={row.key}
              row={row}
              columns={columns}
              refused={at({ kind: 'field', key: row.key })}
              choice={choice({ kind: 'field', key: row.key })}
              words={words}
            />
          ))}
        </tbody>
      </table>
      {rows.length === 0 && wanted !== '' ? <p className="note">{words.list.none}</p> : null}
    </>
  )
}

/** The Questionnaire's title, which formancy's spec gives in one language (0006), said to be where it is not the page's. */
function Title({ wording, words }: { readonly wording: NonNullable<Extract<ReadOut, { ok: true }>['title']>; readonly words: Words }) {
  return (
    <>
      <strong>
        <Said wording={wording} />
      </strong>
      <Untranslated wording={wording} words={words.readOut} />
    </>
  )
}

const classOf = (chosen: boolean, refused: boolean): string => [...(chosen ? ['chosen'] : []), ...(refused ? ['bad'] : [])].join(' ')

/** The row of what no field is about: the form as a whole, the referral's details, the letter. */
function PlaceRow({ name, refused, choice, words }: Omit<FieldRowProps, 'row' | 'columns'> & { readonly name: string }) {
  const why = useId()
  return (
    <>
      <tr className={classOf(choice.chosen, true)} onClick={() => choice.onPress(choice.place)}>
        <td colSpan={7}>
          <Choice {...choice} why={why}>
            {name}
          </Choice>
        </td>
      </tr>
      <Why id={why} refused={refused} chosen={choice.chosen} words={words} />
    </>
  )
}

interface FieldRowProps {
  readonly row: Row
  /** Which of the columns that not every form has are there. */
  readonly columns: { readonly conditions: boolean; readonly codes: boolean }
  readonly refused: readonly Placed[]
  readonly choice: Chooses
  readonly words: Words
}

/** How deep a row is drawn at most: deeper ones stand at this depth, since a class says it and no style is written by a script. */
const DEEPEST = 4

function FieldRow({ row, columns, refused, choice, words }: FieldRowProps) {
  const { label, item } = row
  const bad = refused.length > 0
  const why = useId()
  return (
    <>
      <tr className={classOf(choice.chosen, bad)} onClick={() => choice.onPress(choice.place)}>
        <td className={`depth-${String(Math.min(row.depth, DEEPEST))}`}>
          <Choice {...choice} why={bad ? why : undefined}>
            {bad ? <Icon name="refused" /> : null}
            <span>{label === undefined ? words.readOut.noText : <Said wording={label} />}</span>
          </Choice>
        </td>
        <td className="key">
          <code>{row.name}</code>
        </td>
        <td>
          <code>{row.type}</code>
        </td>
        <td className="required">{row.required ? words.readOut.yes : ''}</td>
        {columns.codes ? (
          <>
            <td className="code">
              {item?.codes.map(({ code }) => (
                <code key={code}>{code}</code>
              ))}
            </td>
            <td className="unit">{item?.unit}</td>
          </>
        ) : null}
        {columns.conditions ? (
          <td className="when">
            {item?.behaviour === undefined ? null : `${words.readOut.joined[item.behaviour]} `}
            {item?.conditions.map((condition, index) => (
              <span key={index}>
                {index === 0 ? '' : ', '}
                <Condition condition={condition} words={words.readOut} />
              </span>
            ))}
          </td>
        ) : null}
      </tr>
      <Why id={why} refused={refused} chosen={choice.chosen} words={words} />
    </>
  )
}

/** Why each refusal at a row is one, under the row and said with its control: the page's words, and the package's beside the list. */
function Why({ id, refused, chosen, words }: { readonly id: string; readonly refused: readonly Placed[]; readonly chosen: boolean; readonly words: Words }) {
  if (refused.length === 0) return null
  return (
    <tr className={`why ${classOf(chosen, false)}`}>
      <td colSpan={7} id={id}>
        {[...new Set(refused.map(({ refusal, named }) => whyOf(refusal, named, words)))].map((why) => (
          <p key={why}>{why}</p>
        ))}
      </td>
    </tr>
  )
}
