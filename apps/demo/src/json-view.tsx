/**
 * A resource's bytes as the page shows them: laid out, a number at each
 * line, the lines of the field chosen brought to the top and drawn apart,
 * those a change brought marked, and what a person rarely looks for -- a
 * text's translations, a PDF's base64 -- in one line until it is asked for
 * (0038). `data-json` holds the bytes themselves, which are what is copied
 * and downloaded, folded or not.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Drawn } from './drawn.js'
import { foldsOf, linesOf, within, type Fold, type Line } from './lines.js'
import type { Words } from './words/index.js'

interface JsonViewProps {
  readonly json: string
  /** The region's name, which says what it is the JSON of. */
  readonly name: string
  /** The path of the lines to bring to the top and draw apart: the field's chosen. */
  readonly focus?: string | undefined
  /** What was chosen: a new value each time something is, so that the same field chosen again is gone to again. */
  readonly asked?: unknown
  /** The lines the last change brought, by their index. */
  readonly fresh?: ReadonlySet<number> | undefined
  /** Whether it has come up over the page: until then it is not drawn, and has nothing to scroll. */
  readonly up: boolean
  readonly words: Words
}

/** How many lines stand above the ones brought to the top, so that what holds them is seen. */
const ABOVE = 2

const NONE: ReadonlySet<number> = new Set()

/** A line, or the fold that stands for it and those after it. */
type Shown = { readonly at: number; readonly line: Line; readonly fold?: Fold }

/** What is shown of `lines`: every fold not `opened`, but one that holds a line a change brought. */
function shownOf(lines: readonly Line[], opened: ReadonlySet<string>, fresh: ReadonlySet<number>): readonly Shown[] {
  const folds = new Map(foldsOf(lines).map((fold) => [fold.from, fold]))
  const shown: Shown[] = []
  for (let at = 0; at < lines.length; at += 1) {
    const line = lines[at]
    if (line === undefined) break
    const fold = folds.get(at)
    const folded = fold !== undefined && !opened.has(fold.path) && !Array.from({ length: fold.count }, (_, k) => at + k).some((index) => fresh.has(index))
    shown.push(folded ? { at, line, fold } : { at, line })
    if (folded) at += fold.count - 1
  }
  return shown
}

export function JsonView({ json, name, focus, asked, fresh = NONE, up, words }: JsonViewProps) {
  const lines = useMemo(() => linesOf(json), [json])
  const [opened, setOpened] = useState<ReadonlySet<string>>(NONE_OPENED)
  const shown = useMemo(() => shownOf(lines, opened, fresh), [lines, opened, fresh])
  const pre = useRef<HTMLPreElement>(null)
  const chosen = useMemo(() => (focus === undefined ? -1 : lines.findIndex(({ path }) => within(path, focus))), [lines, focus])
  // What a person did last decides what is in view: a change shows what it
  // brought, once, as it comes; anything after it, the field chosen.
  const [goal, setGoal] = useState({ chosen, asked, fresh, first: chosen })
  if (goal.chosen !== chosen || goal.asked !== asked || goal.fresh !== fresh)
    setGoal({ chosen, asked, fresh, first: fresh !== goal.fresh && fresh.size > 0 ? Math.min(...fresh) : chosen })
  useEffect(() => {
    const region = pre.current
    if (region === null) return
    const line = goal.first < 0 ? null : region.querySelector<HTMLElement>(`[data-line="${String(Math.max(0, goal.first - ABOVE) + 1)}"]`)
    region.scrollTop = line === null ? 0 : line.offsetTop
  }, [goal, up])
  const unfold = (path: string) => {
    setOpened(new Set([...opened, path]))
    // The control goes with its fold, and the keyboard would go with it.
    pre.current?.focus({ preventScroll: true })
  }
  return (
    <pre className="json" tabIndex={0} role="region" aria-label={name} data-json={json} ref={pre}>
      <Drawn lines={shown} first={goal.first < 0 ? -1 : shown.findIndex(({ at, fold }) => at + (fold?.count ?? 1) > goal.first)} region={pre} words={words}>
        {({ at, line, fold }) => (
          <span className={classOf(line, at, focus, fresh)} data-line={at + 1}>
            {fold === undefined ? line.text : <Folded fold={fold} words={words} onOpen={() => unfold(fold.path)} />}
            {'\n'}
          </span>
        )}
      </Drawn>
    </pre>
  )
}

const NONE_OPENED: ReadonlySet<string> = new Set()

const classOf = (line: Line, at: number, focus: string | undefined, fresh: ReadonlySet<number>): string =>
  ['line', ...(focus !== undefined && focus !== '' && within(line.path, focus) ? ['chosen'] : []), ...(fresh.has(at) ? ['fresh'] : [])].join(' ')

function Folded({ fold, words, onOpen }: { readonly fold: Fold; readonly words: Words; readonly onOpen: () => void }) {
  const { results } = words
  return (
    <>
      {fold.text}
      <button type="button" className="unfold" onClick={onOpen}>
        {fold.kind === 'translations' ? results.translations(fold.size) : results.long(String(fold.size))}
      </button>
    </>
  )
}
