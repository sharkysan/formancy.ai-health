/**
 * How one list of texts became another: which of them stayed, which went and
 * which came. The lines of a resource, to mark what a changed answer brought
 * (0038), and the items of a Questionnaire, to compare two versions (0040).
 */

/** One text of either list, by its index in each it is in. */
export interface Step {
  readonly kind: 'same' | 'removed' | 'added'
  readonly before?: number
  readonly after?: number
}

/** The comparisons diffOf makes at most: a thousand texts against a thousand, far past what one answer of a form changes. */
const COMPARED = 1_000_000

/**
 * `before` and `after` in one order: the longest run of texts the two share
 * stands, and around it what went, before what came. Both ends the two
 * share are passed over first, which leaves a changed answer's few lines to
 * compare; what is compared is bounded all the same, and past the bound
 * everything between the shared ends is said to have gone and come.
 */
export function diffOf(before: readonly string[], after: readonly string[]): readonly Step[] {
  let start = 0
  while (start < before.length && start < after.length && before[start] === after[start]) start += 1
  let end = 0
  while (end < before.length - start && end < after.length - start && before.at(-1 - end) === after.at(-1 - end)) end += 1
  const old = before.slice(start, before.length - end)
  const now = after.slice(start, after.length - end)
  const steps: Step[] = Array.from({ length: start }, (_, at) => ({ kind: 'same', before: at, after: at }))
  const shared = old.length * now.length > COMPARED ? undefined : sharedBy(old, now)
  let i = 0
  let j = 0
  while (i < old.length || j < now.length) {
    if (shared !== undefined && i < old.length && j < now.length && old[i] === now[j]) {
      steps.push({ kind: 'same', before: start + i, after: start + j })
      i += 1
      j += 1
    } else if (i < old.length && (j === now.length || shared === undefined || shared(i + 1, j) >= shared(i, j + 1))) {
      steps.push({ kind: 'removed', before: start + i })
      i += 1
    } else {
      steps.push({ kind: 'added', after: start + j })
      j += 1
    }
  }
  for (let at = 0; at < end; at += 1) steps.push({ kind: 'same', before: before.length - end + at, after: after.length - end + at })
  return steps
}

/** The most texts `old` from i on and `now` from j on share, in order. */
function sharedBy(old: readonly string[], now: readonly string[]): (i: number, j: number) => number {
  const table = Array.from({ length: old.length + 1 }, () => new Array<number>(now.length + 1).fill(0))
  const at = (i: number, j: number): number => table[i]?.[j] ?? 0
  for (let i = old.length - 1; i >= 0; i -= 1) {
    for (let j = now.length - 1; j >= 0; j -= 1) {
      const row = table[i]
      if (row !== undefined) row[j] = old[i] === now[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1))
    }
  }
  return at
}

/** The indices of `after`'s texts that were not in `before`: what the page marks after an answer changes, so that the change is seen and not looked for. */
export const newLines = (before: readonly string[], after: readonly string[]): ReadonlySet<number> =>
  new Set(diffOf(before, after).flatMap(({ kind, after: at }) => (kind === 'added' && at !== undefined ? [at] : [])))
