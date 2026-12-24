/**
 * How one list of texts became another: which of them stayed, which went and
 * which came. The lines of a resource, to mark what a changed answer brought
 * (0038) and what differs between two versions of an item (0040).
 */

/** One text of either list, by its index in each it is in. */
export interface Step {
  readonly kind: 'same' | 'removed' | 'added'
  readonly before?: number
  readonly after?: number
}

/** The comparisons made of one stretch at most, each text of the one with each of the other: a thousand against a thousand. */
const COMPARED = 1_000_000

/** A stretch of both lists still to be compared: from `i` up to `iEnd` in the one, and from `j` up to `jEnd` in the other. */
type Stretch = readonly [i: number, iEnd: number, j: number, jEnd: number]

/**
 * `before` and `after` in one order: the texts the two share stand, and
 * around them what went, before what came. A stretch short enough is
 * compared text by text, for the most the two share; a longer one is first
 * cut at the texts that are in both of its sides once, in the order most of
 * them have, and what is left between two of those is compared in its turn.
 * Only a long stretch with no such text is said to have gone and come whole.
 */
export function diffOf(before: readonly string[], after: readonly string[]): readonly Step[] {
  const steps: Step[] = []
  const stay = (i: number, j: number) => steps.push({ kind: 'same', before: i, after: j })
  // What is left to do, the next of it last: stretches, and pairs that stay.
  const left: (Stretch | readonly [i: number, j: number])[] = [[0, before.length, 0, after.length]]
  for (let next = left.pop(); next !== undefined; next = left.pop()) {
    if (next.length === 2) {
      stay(...next)
      continue
    }
    let [i, iEnd, j, jEnd] = next
    for (; i < iEnd && j < jEnd && before[i] === after[j]; i += 1, j += 1) stay(i, j)
    const ends: (readonly [number, number])[] = []
    for (; i < iEnd && j < jEnd && before[iEnd - 1] === after[jEnd - 1]; iEnd -= 1, jEnd -= 1) ends.push([iEnd - 1, jEnd - 1])
    left.push(...ends)
    const long = (iEnd - i) * (jEnd - j) > COMPARED
    const anchors = long ? anchorsOf(before, after, [i, iEnd, j, jEnd]) : []
    if (anchors.length === 0) {
      steps.push(...stepsOf(before, after, [i, iEnd, j, jEnd], long))
      continue
    }
    const parts: (Stretch | readonly [number, number])[] = []
    for (const [at, to] of anchors) {
      parts.push([i, at, j, to], [at, to])
      ;[i, j] = [at + 1, to + 1]
    }
    left.push(...[...parts, [i, iEnd, j, jEnd] as const].reverse())
  }
  return steps
}

/** The texts that stand once in either side of a stretch, by where they do, as many as are in the same order in both. */
function anchorsOf(before: readonly string[], after: readonly string[], [i, iEnd, j, jEnd]: Stretch): readonly (readonly [number, number])[] {
  const once = (texts: readonly string[], from: number, end: number): ReadonlyMap<string, number> => {
    const at = new Map<string, number>()
    const twice = new Set<string>()
    for (let index = from; index < end; index += 1) {
      const text = texts[index] ?? ''
      if (at.has(text)) twice.add(text)
      at.set(text, index)
    }
    for (const text of twice) at.delete(text)
    return at
  }
  const now = once(after, j, jEnd)
  const pairs = [...once(before, i, iEnd)].flatMap(([text, at]) => {
    const to = now.get(text)
    return to === undefined ? [] : [[at, to] as const]
  })
  const kept = inOrder(pairs.map(([, to]) => to))
  return pairs.filter((_, index) => kept.has(index))
}

/** The indices of as many of `places` as rise from first to last: those that kept their order, of which the others moved. */
export function inOrder(places: readonly number[]): ReadonlySet<number> {
  // The last index of the best run of each length so far, and what stands before each index in its own.
  const ends: number[] = []
  const previous: number[] = []
  for (const [index, place] of places.entries()) {
    let [low, high] = [0, ends.length]
    while (low < high) {
      const middle = (low + high) >> 1
      if ((places[ends[middle] ?? 0] ?? 0) < place) low = middle + 1
      else high = middle
    }
    previous.push(low === 0 ? -1 : (ends[low - 1] ?? -1))
    ends[low] = index
  }
  const kept = new Set<number>()
  for (let index = ends.at(-1) ?? -1; index >= 0; index = previous[index] ?? -1) kept.add(index)
  return kept
}

/** A stretch compared text by text, or, where it is too `long` for that, gone and come whole. */
function stepsOf(before: readonly string[], after: readonly string[], [i, iEnd, j, jEnd]: Stretch, long: boolean): readonly Step[] {
  const shared = long ? undefined : sharedBy(before.slice(i, iEnd), after.slice(j, jEnd))
  const steps: Step[] = []
  let [a, b] = [i, j]
  while (a < iEnd || b < jEnd) {
    if (shared !== undefined && a < iEnd && b < jEnd && before[a] === after[b]) {
      steps.push({ kind: 'same', before: a, after: b })
      a += 1
      b += 1
    } else if (a < iEnd && (b === jEnd || shared === undefined || shared(a - i + 1, b - j) >= shared(a - i, b - j + 1))) {
      steps.push({ kind: 'removed', before: a })
      a += 1
    } else {
      steps.push({ kind: 'added', after: b })
      b += 1
    }
  }
  return steps
}

/** The most texts `old` from i on and `now` from j on share, in order. */
function sharedBy(old: readonly string[], now: readonly string[]): (i: number, j: number) => number {
  const width = now.length + 1
  const table = new Uint32Array((old.length + 1) * width)
  const at = (i: number, j: number): number => table[i * width + j] ?? 0
  for (let i = old.length - 1; i >= 0; i -= 1) {
    for (let j = now.length - 1; j >= 0; j -= 1) table[i * width + j] = old[i] === now[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1))
  }
  return at
}

/** The indices of `after`'s texts that were not in `before`: what the page marks after an answer changes, so that the change is seen and not looked for. */
export const newLines = (before: readonly string[], after: readonly string[]): ReadonlySet<number> =>
  new Set(diffOf(before, after).flatMap(({ kind, after: at }) => (kind === 'added' && at !== undefined ? [at] : [])))
