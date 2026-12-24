/**
 * JSON laid out for reading: each member and item on a line of its own,
 * indented two spaces a level, a space after each colon, and each line with
 * the path of the value it belongs to, so that the page can lead from a
 * field to the lines that say it (0038). `writeJson` writes no whitespace,
 * so a CH ORF document shown as written is one line of some ten thousand
 * characters.
 *
 * Only for showing. The text is walked token by token and nothing in it is
 * parsed or rewritten: whitespace is added between tokens and never inside
 * a string, so what is shown says exactly what the bytes say, and a number
 * keeps every digit it was written with. What is copied and downloaded is
 * the bytes themselves, unchanged.
 *
 * A path is written as health-core writes one (its `member` and `item`), from
 * the root's own members on: `item[1].text`, and '' for the root.
 */
import { item, member } from '@formancy/health-core'

export interface Line {
  readonly text: string
  /** The path of the value that starts on this line; a closing bracket's is that of what it closes. */
  readonly path: string
}

/** A string, a bracket, a comma or a colon, or a number, a true, a false or a null. */
const TOKEN = /"(?:[^"\\]|\\.)*"|[{}[\],:]|[^\s"{}[\],:]+/g

interface Frame {
  readonly array: boolean
  readonly path: string
  /** The index the next item takes. */
  next: number
}

/** `name` of the object at `path`, the root's own members with no dot before them. */
const memberOf = (path: string, name: string): string => (path === '' && /^[A-Za-z_$][\w$]*$/.test(name) ? name : member(path, name))

export function linesOf(json: string): readonly Line[] {
  const tokens = json.match(TOKEN) ?? []
  const lines: Line[] = []
  const open: Frame[] = []
  /** What the line being written starts with: a member's name and its colon. */
  let lead = ''
  let named: string | undefined
  const push = (text: string, path: string) => lines.push({ text: `${'  '.repeat(open.length)}${text}`, path })
  /** Where the value about to be written stands. */
  const place = (): string => {
    const holder = open.at(-1)
    if (holder === undefined) return ''
    if (!holder.array) return memberOf(holder.path, named ?? '')
    holder.next += 1
    return item(holder.path, holder.next - 1)
  }
  for (let at = 0; at < tokens.length; at += 1) {
    const token = tokens[at] ?? ''
    if (token === ',') {
      const last = lines.pop()
      if (last !== undefined) lines.push({ ...last, text: `${last.text},` })
    } else if (token === '}' || token === ']') {
      const closed = open.pop()
      push(token, closed?.path ?? '')
    } else if (tokens[at + 1] === ':') {
      named = JSON.parse(token) as string
      lead = `${token}: `
      at += 1
    } else {
      const path = place()
      const opens = token === '{' || token === '['
      const empty = opens && (tokens[at + 1] === '}' || tokens[at + 1] === ']')
      push(`${lead}${token}${empty ? (tokens[at + 1] ?? '') : ''}`, path)
      lead = ''
      if (empty) at += 1
      else if (opens) open.push({ array: token === '[', path, next: 0 })
    }
  }
  return lines
}

/** Whether `path` is `of` or stands inside it. */
export const within = (path: string, of: string): boolean => of === '' || path === of || path.startsWith(`${of}.`) || path.startsWith(`${of}[`)

/** The path of the item of `linkId` among `lines`, a Questionnaire's, a response's or a Bundle's that holds one; undefined where none is. */
export function itemOf(lines: readonly Line[], linkId: string): string | undefined {
  const said = `"linkId": ${JSON.stringify(linkId)}`
  const found = lines.find(({ text, path }) => path.endsWith('.linkId') && text.trimStart().replace(/,$/, '') === said)
  return found?.path.slice(0, -'.linkId'.length)
}

/**
 * `path`, or the nearest place above it that `lines` hold: a refusal may
 * name a member its form leaves out, and what holds it is the place to look.
 */
export function nearest(lines: readonly Line[], path: string): string {
  const paths = new Set(lines.map((line) => line.path))
  // Its steps as health-core writes them: a name, an index, or a name that is no word, quoted, whatever stands in it.
  const steps: string[] = path.match(/\["(?:[^"\\]|\\.)*"\]|\[\d+\]|\.?[^.[\]]+/g) ?? []
  while (steps.length > 0 && !paths.has(steps.join(''))) steps.pop()
  return steps.join('')
}

/** Lines the page shows as one until they are asked for: a text's translations, or a string of more letters than a person reads. */
export interface Fold {
  /** The first line it stands for, and how many. */
  readonly from: number
  readonly count: number
  /** What it is known by, for as long as the same place is shown. */
  readonly path: string
  readonly kind: 'translations' | 'long'
  /** The translations it holds, or the letters. */
  readonly size: number
  /** What stands of it: the line's beginning. */
  readonly text: string
}

/** The letters of a line past which only its beginning is shown: a PDF's base64 is one line of some thirty thousand; no answer of the demo's form is as long. */
export const LONG = 4_000

/** The letters of a long line that stand. */
const STANDING = 120

/** The folds of `lines`: every `_text` and `_display` that holds translations, and every line longer than LONG. */
export function foldsOf(lines: readonly Line[]): readonly Fold[] {
  const folds: Fold[] = []
  for (let from = 0; from < lines.length; from += 1) {
    const line = lines[from]
    if (line === undefined) break
    if (line.text.length > LONG) folds.push({ from, count: 1, path: line.path, kind: 'long', size: line.text.length, text: `${line.text.slice(0, STANDING)}…` })
    if (!/(?:^|\.)_[A-Za-z]+$/.test(line.path)) continue
    let count = 1
    while (from + count < lines.length && within(lines[from + count]?.path ?? '', line.path)) count += 1
    const size = lines.slice(from, from + count).filter(({ text }) => text.trimStart() === '"url": "lang",').length
    if (size > 0) folds.push({ from, count, path: line.path, kind: 'translations', size, text: line.text.replace(/[{[]$/, '') })
    from += count - 1
  }
  return folds
}
