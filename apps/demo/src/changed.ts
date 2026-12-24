/**
 * Which lines of a text shown again were not in it before: what the page
 * marks after an answer changes, so that the change is seen and not looked
 * for (0038).
 */

/**
 * The indices of `after`'s lines that are no part of the longest run of
 * lines it shares with `before`, in order. Both ends the two share are
 * passed over first, which leaves a changed answer's few lines to compare;
 * what is compared is bounded all the same, and past the bound every line
 * between the shared ends is said to be new.
 */
export function newLines(before: readonly string[], after: readonly string[]): ReadonlySet<number> {
  let start = 0
  while (start < before.length && start < after.length && before[start] === after[start]) start += 1
  let end = 0
  while (end < before.length - start && end < after.length - start && before.at(-1 - end) === after.at(-1 - end)) end += 1
  const old = before.slice(start, before.length - end)
  const now = after.slice(start, after.length - end)
  if (old.length * now.length > COMPARED) return new Set(now.map((_, at) => start + at))
  // table[i][j]: the most lines old from i on and now from j on share, in order.
  const table = Array.from({ length: old.length + 1 }, () => new Array<number>(now.length + 1).fill(0))
  const at = (i: number, j: number): number => table[i]?.[j] ?? 0
  for (let i = old.length - 1; i >= 0; i -= 1) {
    for (let j = now.length - 1; j >= 0; j -= 1) {
      const row = table[i]
      if (row !== undefined) row[j] = old[i] === now[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1))
    }
  }
  const fresh = new Set<number>()
  let i = 0
  let j = 0
  while (j < now.length) {
    if (i < old.length && old[i] === now[j]) {
      i += 1
      j += 1
    } else if (i < old.length && at(i + 1, j) >= at(i, j + 1)) i += 1
    else {
      fresh.add(start + j)
      j += 1
    }
  }
  return fresh
}

/** The comparisons newLines makes at most: a thousand lines against a thousand, far past what one answer of a form changes. */
const COMPARED = 1_000_000
