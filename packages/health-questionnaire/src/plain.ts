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
