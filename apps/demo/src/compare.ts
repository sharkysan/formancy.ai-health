/**
 * Two versions of a form as the Questionnaires the package made of them:
 * which items came, went, moved or changed, in the form's order, and what of
 * each (0040). Read from the resources and not from the forms: a receiver
 * meets the resource, and a change of the form that changes nothing there
 * is none to them.
 */
import { readJson, writeJson, type FhirJson } from '@formancy/health-core'
import { inOrder } from './changed.js'
import { CATEGORY, EXTRACT, readOut, UNIT, type ReadItem, type Wording } from './read-out.js'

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
  /** Its members but the items it holds. */
  readonly own: Members
  /** The group it stands in, by its linkId, and its place among those there. */
  readonly within: string
  readonly place: number
}

/** The items of one version, by their linkIds, which are each its item's alone (0006), and those of each group in their order. */
interface Version {
  readonly items: ReadonlyMap<string, Item>
  readonly held: ReadonlyMap<string, readonly Item[]>
}

/** The Questionnaire itself, as what holds the items in no group: no item's linkId is empty. */
const TOP = ''

const isMembers = (value: FhirJson | undefined): value is Members => typeof value === 'object' && value !== null && !Array.isArray(value)

const without = (members: Members, name: string): Members => Object.fromEntries(Object.entries(members).filter(([each]) => each !== name))

function versionOf(questionnaire: Members): Version {
  const items = new Map<string, Item>()
  const held = new Map<string, readonly Item[]>()
  const walk = (holder: Members, within: string, depth: number): void => {
    const listed = Array.isArray(holder['item']) ? (holder['item'] as readonly FhirJson[]).filter(isMembers) : []
    const here = listed.map(({ item: _, ...own }, place): Item => ({ key: typeof own['linkId'] === 'string' ? own['linkId'] : '', depth, own, within, place }))
    held.set(within, here)
    for (const each of here) items.set(each.key, each)
    for (const [index, each] of listed.entries()) walk(each, here[index]?.key ?? '', depth + 1)
  }
  walk(questionnaire, TOP, 0)
  return { items, held }
}

/** What an item's extensions say of it that the page has a word for: the unit its number is in, and what becomes of its answer. */
const SAID: Readonly<Record<string, string>> = { [UNIT]: 'unit', [EXTRACT]: 'observed', [CATEGORY]: 'observed' }

/** The extensions that differ, each by what it says, or together as R4 names them. */
function extensionsThatDiffer(before: FhirJson | undefined, after: FhirJson | undefined): readonly string[] {
  const read = (value: FhirJson | undefined) =>
    new Map(
      (Array.isArray(value) ? (value as readonly FhirJson[]) : [])
        .filter(isMembers)
        .map((each) => [typeof each['url'] === 'string' ? each['url'] : '', writeJson(each)]),
    )
  const [was, is] = [read(before), read(after)]
  return [...new Set([...was.keys(), ...is.keys()])].filter((url) => was.get(url) !== is.get(url)).map((url) => SAID[url] ?? 'extension')
}

const membersThatDiffer = (before: Members, after: Members): readonly string[] => {
  const differ = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((name) => {
    const [was, is] = [before[name], after[name]]
    return was === undefined || is === undefined || writeJson(was) !== writeJson(is)
  })
  return [...new Set(differ.flatMap((name) => (name === 'extension' ? extensionsThatDiffer(before[name], after[name]) : [name])))]
}

/** Each item's text in `language`, by its linkId, as the list of fields has it; none of a Questionnaire that cannot be read out. */
function textsOf(json: string, language: string): ReadonlyMap<string, Wording | undefined> {
  const read = readOut(json, language)
  const entries = (items: readonly ReadItem[]): (readonly [string, Wording | undefined])[] =>
    items.flatMap((item) => [[item.linkId, item.text] as const, ...entries(item.items)])
  return new Map(read.ok ? entries(read.items) : [])
}

/**
 * The items of the group `within` in both versions, in the order of the
 * later one, each that is no longer there behind the one it stood behind;
 * and which of those that stayed in it changed their place among them.
 */
function held(within: string, was: Version, is: Version): { readonly order: readonly Item[]; readonly moved: ReadonlySet<string> } {
  const [old, now] = [was.held.get(within) ?? [], is.held.get(within) ?? []]
  const stayed = now.filter(({ key }) => was.items.get(key)?.within === within)
  const kept = inOrder(stayed.map(({ key }) => was.items.get(key)?.place ?? 0))
  const moved = new Set(stayed.filter((_, index) => !kept.has(index)).map(({ key }) => key))
  // What went stands behind the last one before it that is still here, and what went after that.
  const behind = new Map<string, Item[]>()
  let last = TOP
  for (const each of old) {
    if (is.items.get(each.key)?.within === within) last = each.key
    else if (!is.items.has(each.key)) behind.set(last, [...(behind.get(last) ?? []), each])
  }
  return { order: [...(behind.get(TOP) ?? []), ...now.flatMap((each) => [each, ...(behind.get(each.key) ?? [])])], moved }
}

/** `before` and `after`, Questionnaires as writeJson wrote them, compared; each item's text in `language`, as the list of fields has it. */
export function compare(before: string, after: string, language: string): Comparison {
  const [earlier, later] = [readJson(before), readJson(after)] as readonly [FhirJson, FhirJson]
  if (!isMembers(earlier) || !isMembers(later)) return { rows: [], same: 0 }
  const [oldTexts, texts] = [textsOf(before, language), textsOf(after, language)]
  const [was, is] = [versionOf(earlier), versionOf(later)]
  const rows: Compared[] = []
  const whole = [without(earlier, 'item'), without(later, 'item')] as const
  const members = membersThatDiffer(...whole)
  if (members.length > 0)
    rows.push({ kind: 'changed', key: undefined, depth: 0, label: undefined, members, before: writeJson(whole[0]), after: writeJson(whole[1]) })
  let same = 0
  const walk = (within: string): void => {
    const { order, moved } = held(within, was, is)
    for (const { key, depth } of order) {
      const [old, now] = [was.items.get(key), is.items.get(key)]
      const both = { key, depth, before: old && writeJson(old.own), after: now && writeJson(now.own) }
      if (old === undefined || now === undefined) {
        const label = (now === undefined ? oldTexts : texts).get(key)
        rows.push({ kind: now === undefined ? 'removed' : 'added', label, members: [], ...both })
      } else {
        const differ = membersThatDiffer(old.own, now.own)
        const kind = moved.has(key) || old.within !== now.within ? 'moved' : differ.length > 0 ? 'changed' : undefined
        if (kind === undefined) same += 1
        else rows.push({ kind, label: texts.get(key), members: differ, ...both })
      }
      walk(key)
    }
  }
  walk(TOP)
  return { rows, same }
}
