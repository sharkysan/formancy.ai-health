/**
 * What differs between two versions of a form, a row for each (0040): how it
 * differs, which field it is of, and in what; what is the same is counted.
 */
import type { ReactNode } from 'react'
import { Choice, listed } from './choice.js'
import type { Compared } from './compare.js'
import type { Comparing } from './comparing.js'
import { Said } from './item-facts.js'
import type { Place } from './rows.js'
import type { Words } from './words/index.js'

/** Where a difference is chosen from: its field, or the form as a whole. */
export const placeOfRow = ({ key }: Compared): Place => (key === undefined ? { kind: 'form' } : { kind: 'field', key })

/** A member of R4's by the page's word for it, where it has one, or by its own name. */
function memberNamed(name: string, words: Words): ReactNode {
  const { members } = words.compare
  return Object.hasOwn(members, name) ? members[name as keyof typeof members] : <code>{name}</code>
}

interface CompareListProps {
  readonly comparing: Comparing
  readonly chosen: Place
  readonly onChoose: (place: Place) => void
  readonly onPress: (place: Place) => void
  /** To an earlier version of the visitor's own form; undefined where an example is open, which has one. */
  readonly onBefore: (() => void) | undefined
  readonly words: Words
}

export function CompareList({ comparing, chosen, onChoose, onPress, onBefore, words }: CompareListProps) {
  const { compare } = words
  const before =
    onBefore === undefined ? null : (
      <p className="note">
        <button type="button" className="quiet" onClick={onBefore}>
          {compare.openBefore}
        </button>
      </p>
    )
  // The way to another version stands last whatever stands before it, so that the keyboard finds it again after the dialog.
  return (
    <>
      <Differences comparing={comparing} chosen={chosen} onChoose={onChoose} onPress={onPress} isExample={onBefore === undefined} words={words} />
      {before}
    </>
  )
}

function Differences({ comparing, chosen, onChoose, onPress, isExample, words }: Omit<CompareListProps, 'onBefore'> & { readonly isExample: boolean }) {
  const { compare } = words
  if (comparing.kind !== 'compared') return <p className="note">{comparing.kind === 'none' ? compare.none : compare.unmade[comparing.which]}</p>
  const { rows, same } = comparing.comparison
  const { onKeyDown, choice } = listed(rows.map(placeOfRow), chosen, onChoose, onPress)
  return (
    <>
      {isExample ? <p className="note">{compare.example}</p> : null}
      {rows.length === 0 ? (
        <p className="note">{compare.nothing}</p>
      ) : (
        <table className="compared">
          <caption>
            <strong>{compare.heading}</strong> <span>{compare.same(same)}</span>
          </caption>
          <thead>
            <tr>
              <th scope="col">{words.list.field}</th>
              <th scope="col">{compare.change}</th>
              <th scope="col" className="key">
                <code>linkId</code>
              </th>
              <th scope="col" className="in">
                {compare.what}
              </th>
            </tr>
          </thead>
          <tbody onKeyDown={onKeyDown}>
            {rows.map((row) => {
              const at = choice(placeOfRow(row))
              return (
                <tr key={row.key ?? ''} className={at.chosen ? 'chosen' : ''} onClick={() => onPress(at.place)}>
                  <td className={`depth-${String(Math.min(row.depth, 4))}`}>
                    <Choice {...at}>
                      <span>{row.key === undefined ? compare.whole : row.label === undefined ? words.readOut.noText : <Said wording={row.label} />}</span>
                    </Choice>
                  </td>
                  <td className={`how ${row.kind}`}>{compare.kinds[row.kind]}</td>
                  <td className="key">
                    <code>{row.key}</code>
                  </td>
                  <td className="in">
                    {row.members.map((name, index) => (
                      <span key={name}>
                        {index === 0 ? '' : ', '}
                        {memberNamed(name, words)}
                      </span>
                    ))}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </>
  )
}
