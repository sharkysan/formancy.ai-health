/**
 * Two versions of a form as the Questionnaires the package made of them:
 * which items came, went, moved or changed, in the form's order, and what of
 * each (0040). Read from the resources and not from the forms: a receiver
 * meets the resource, and a change of the form that changes nothing there
 * is none to them.
 */
import { readJson, writeJson, type FhirJson } from '@formancy/health-core'
import { diffOf } from './changed.js'
import { readOut, type ReadItem, type Wording } from './read-out.js'

/** One thing that differs: an item, or, where `key` is undefined, the Questionnaire apart from its items. */
export interface Compared {
  readonly kind: 'added' | 'removed' | 'moved' | 'changed'
  /** The item's linkId, which is its field's key (0006). */
  readonly key: string | undefined
  readonly depth: number
  readonly label: Wording | undefined
  /** R4's names of the members that differ; none of an item that came, went or only moved. */
  readonly members: readonly string[]
  /** The item as it was and as it is, as FHIR JSON, without the items it holds: each of those is compared for itself. */
  readonly before: string | undefined
  readonly after: string | undefined
}

export interface Comparison {
  readonly rows: readonly Compared[]
  /** How many items are the same in both. */
  readonly same: number
}

type Members = Readonly<Record<string, FhirJson>>

interface Item {
  readonly key: string
  readonly depth: number
  /** The group it stands in, by its linkId: an item under another group has moved. */
  readonly within: string
  /** Its members but the items it holds. */
  readonly own: Members
}

const isMembers = (value: FhirJson | undefined): value is Members => typeof value === 'object' && value !== null && !Array.isArray(value)

const without = (members: Members, name: string): Members => Object.fromEntries(Object.entries(members).filter(([each]) => each !== name))

function itemsOf(items: FhirJson | undefined, depth = 0, within = ''): readonly Item[] {
  if (!Array.isArray(items)) return []
  return (items as readonly FhirJson[]).filter(isMembers).flatMap((item) => {
    const { linkId } = item
    const key = typeof linkId === 'string' ? linkId : ''
    return [{ key, depth, within, own: without(item, 'item') }, ...itemsOf(item['item'], depth + 1, key)]
  })
}

const membersThatDiffer = (before: Members, after: Members): readonly string[] =>
  [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((name) => {
    const [was, is] = [before[name], after[name]]
    return was === undefined || is === undefined || writeJson(was) !== writeJson(is)
  })

/** Each item's text in `language`, by its linkId, as the list of fields has it; none of a Questionnaire that cannot be read out. */
function textsOf(json: string, language: string): ReadonlyMap<string, Wording | undefined> {
  const read = readOut(json, language)
  const entries = (items: readonly ReadItem[]): (readonly [string, Wording | undefined])[] =>
    items.flatMap((item) => [[item.linkId, item.text] as const, ...entries(item.items)])
  return new Map(read.ok ? entries(read.items) : [])
}

/** `before` and `after`, Questionnaires as writeJson wrote them, compared; each item's text in `language`, as the list of fields has it. */
export function compare(before: string, after: string, language: string): Comparison {
  const [was, is] = [readJson(before), readJson(after)] as readonly [FhirJson, FhirJson]
  if (!isMembers(was) || !isMembers(is)) return { rows: [], same: 0 }
  const [old, now] = [itemsOf(was['item']), itemsOf(is['item'])]
  const [oldBy, nowBy] = [new Map(old.map((item) => [item.key, item])), new Map(now.map((item) => [item.key, item]))]
  const [oldTexts, texts] = [textsOf(before, language), textsOf(after, language)]
  const rows: Compared[] = []
  const whole = [without(was, 'item'), without(is, 'item')] as const
  const members = membersThatDiffer(...whole)
  if (members.length > 0)
    rows.push({ kind: 'changed', key: undefined, depth: 0, label: undefined, members, before: writeJson(whole[0]), after: writeJson(whole[1]) })
  let same = 0
  // An item is where it was while its place among the others, and its group, are.
  const place = ({ key, within }: Item): string => JSON.stringify([within, key])
  for (const { kind, before: from, after: to } of diffOf(old.map(place), now.map(place))) {
    const item = to === undefined ? old[from ?? 0] : now[to]
    if (item === undefined) continue
    const { key, depth } = item
    const [earlier, later] = [oldBy.get(key), nowBy.get(key)]
    // Gone from here and in the other version all the same, it is said where it is now.
    if (kind === 'removed' && later !== undefined) continue
    const label = (later === undefined ? oldTexts : texts).get(key)
    const both = { before: earlier && writeJson(earlier.own), after: later && writeJson(later.own) }
    if (earlier === undefined || later === undefined) {
      rows.push({ kind: later === undefined ? 'removed' : 'added', key, depth, label, members: [], ...both })
      continue
    }
    const differ = membersThatDiffer(earlier.own, later.own)
    if (kind === 'added') rows.push({ kind: 'moved', key, depth, label, members: differ, ...both })
    else if (differ.length > 0) rows.push({ kind: 'changed', key, depth, label, members: differ, ...both })
    else same += 1
  }
  return { rows, same }
}
