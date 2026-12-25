/**
 * Whether `value` is an object as JSON holds one: plain data, not an array,
 * not an instance of anything. What an instance has by its class -- a
 * getter's value, a method -- is no member of the object, so one read by its
 * members would lose it without a word.
 */
export function isPlain(value: unknown): value is Readonly<Record<string, unknown>> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const prototype: unknown = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}

/** Whether objects and lists stand in one another in `value` more than `levels` deep, walked with a stack of its own; one that holds itself does. */
export function deeperThan(value: unknown, levels: number): boolean {
  const stack: { readonly value: unknown; readonly depth: number }[] = [{ value, depth: 1 }]
  for (let next = stack.pop(); next !== undefined; next = stack.pop()) {
    if (typeof next.value !== 'object' || next.value === null) continue
    if (next.depth > levels) return true
    for (const inner of Object.values(next.value)) stack.push({ value: inner, depth: next.depth + 1 })
  }
  return false
}
