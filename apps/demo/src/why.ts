/**
 * What a refusal means and what somebody can do about it, in the page's
 * words (0050): the package's own are for a program and its developer, and
 * stand folded under these.
 */
import type { Refusal } from '@formancy/health-core'
import { SPEC_VERSIONS_MAPPED } from '@formancy/health-questionnaire'
import type { Reached, Words } from './words/index.js'

/** What of an observation is missing at `path`. */
const neededAt = (path: string): 'components' | 'unit' | 'category' | 'code' =>
  path.endsWith('.components') ? 'components' : /\.unit(?:\.code)?$/.test(path) ? 'unit' : path.endsWith('.category') ? 'category' : 'code'

const isReached = (rule: string, words: Words): rule is Exclude<Reached, 'version'> => rule !== 'version' && Object.hasOwn(words.why, rule)

/** What to do, by where it is: how something is written is put right in the answer, beside the form, or in the form itself. */
function todoOf(rule: string, path: string, words: Words): string {
  if (rule === 'grammar' && path.startsWith('context.')) return words.wrongDetail
  // A text missing in no language that was asked for is the form's to have.
  if ((rule === 'grammar' && path.startsWith('form.')) || rule === 'missing') return words.todo.invalid
  return words.todo[isReached(rule, words) ? rule : 'other']
}

/**
 * By its rule, or that the package refuses; and of what is said to be an
 * observation (0048) by where it is too, since what is missing or does not
 * fit there is a detail somebody can put right, and not the form. `named` is
 * whether the field it is about is said to be one: the answer it starts with
 * is then what is in the way. `todo` is undefined where `why` says it.
 */
export function meaningOf(
  { rule, language, path }: Pick<Refusal, 'rule' | 'language' | 'path'>,
  named: boolean,
  words: Words,
): { readonly why: string; readonly todo?: string } {
  if (path.startsWith('context.observations')) {
    if (rule === 'unmapped') return { why: words.naming[path.endsWith(']') ? 'twice' : 'unfit'] }
    if (path.endsWith('.system')) return { why: words.naming.needs.system }
    if (rule === 'absent') return { why: words.naming.needs[neededAt(path)] }
  }
  if (named && rule === 'unmapped' && path.endsWith('.default')) return { why: words.observations.cannot.default }
  // A rule stands at the field it shows or hides, which has nothing wrong with it.
  if (rule === 'unmapped' && path.startsWith('form.logic.rules')) return words.formRule
  if (rule === 'version') return { why: words.why.version, todo: words.todo.version(SPEC_VERSIONS_MAPPED[0], SPEC_VERSIONS_MAPPED.at(-1) ?? '') }
  if (rule === 'missing' && language !== undefined) return { why: words.missingIn(language), todo: words.todo.missing }
  const todo = todoOf(rule, path, words)
  if (rule === 'check-digit') {
    // Two numbers of a referral have one: which of them it is, the path says.
    if (path.endsWith('.ahvn13')) return { why: words.wrongDigit.ahvn13, todo }
    if (path.endsWith('.gln')) return { why: words.wrongDigit.gln, todo }
  }
  return { why: words.why[isReached(rule, words) ? rule : 'other'], todo }
}

/** What it means alone, where there is a line for it and no more. */
export const whyOf = (refusal: Pick<Refusal, 'rule' | 'language' | 'path'>, named: boolean, words: Words): string => meaningOf(refusal, named, words).why
