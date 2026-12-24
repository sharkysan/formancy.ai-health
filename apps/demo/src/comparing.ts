/**
 * The two versions the page compares (0040): a form of the visitor's own
 * with the last other version of it they opened, or the referral with the
 * draft it might have been. Made when it is asked for, and kept while both stay.
 */
import { useMemo } from 'react'
import { compare, type Comparison } from './compare.js'
import { earlierOf, type Opened } from './examples.js'
import { questionnaireOf, type Sample } from './exports.js'
import type { Work } from './work.js'
import type { Language } from './words/index.js'

export type Comparing =
  /** There is one version alone. */
  | { readonly kind: 'none' }
  /** The package makes no Questionnaire of one of them. */
  | { readonly kind: 'unmade'; readonly which: 'before' | 'after' }
  | { readonly kind: 'compared'; readonly comparison: Comparison }

/** `opened` compared with `before`, or, where it is an example, with the referral's draft. */
export function comparing(opened: Opened, before: Opened | undefined, sample: Sample, language: Language): Comparing {
  const after = opened.questionnaire
  const earlier = opened.id === 'own' ? before?.questionnaire : questionnaireOf(earlierOf(sample))
  if (earlier === undefined) return { kind: 'none' }
  if (after.kind !== 'made') return { kind: 'unmade', which: 'after' }
  if (earlier.kind !== 'made') return { kind: 'unmade', which: 'before' }
  return { kind: 'compared', comparison: compare(earlier.json, after.json, language) }
}

/** What is compared, by a function that works it out once it is called: no other view needs it. */
export function useComparing({ opened, before }: Work, sample: Sample, language: Language): () => Comparing {
  return useMemo(() => {
    let kept: Comparing | undefined
    return () => (kept ??= comparing(opened, before, sample, language))
  }, [opened, before, sample, language])
}
