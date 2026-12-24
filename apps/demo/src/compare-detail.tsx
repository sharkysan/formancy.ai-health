/**
 * One difference between two versions, beside the list of them (0040): the
 * item's JSON as it is, with the lines that came and those that went where
 * they went, and what is the same between them folded until it is asked for.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { diffOf, type Step } from './changed.js'
import type { Compared } from './compare.js'
import { Drawn } from './drawn.js'
import { Said } from './item-facts.js'
import { linesOf } from './lines.js'
import { Pane, type PaneProps } from './pane.js'

interface CompareDetailProps extends PaneProps {
  /** The difference chosen; undefined where there is none. */
  readonly row: Compared | undefined
}

export function CompareDetail({ row, ...pane }: CompareDetailProps) {
  const { words } = pane
  const { compare } = words
  const name = row === undefined ? compare.heading : row.key === undefined ? compare.whole : (row.label?.text ?? row.key)
  return (
    <Pane
      {...pane}
      label={compare.detail}
      name={name}
      heading={row?.label === undefined ? name : <Said wording={row.label} />}
      beside={row?.key === undefined ? null : <code>{row.key}</code>}
    >
      {row === undefined ? <p className="made">{compare.nothingBeside}</p> : <Lines key={row.key ?? ''} row={row} words={words} up={pane.covering} />}
    </Pane>
  )
}

const textsOf = (json: string | undefined): readonly string[] => (json === undefined ? [] : linesOf(json).map(({ text }) => text))

/** How many lines that are the same stand around those that differ, and the fewest that are folded: a fold of two says more than the two. */
const AROUND = 2
const FOLDED = 4

/** What is shown of `steps`: each as it is, or a run of the same between two differences as how many lines it is. */
function shownOf(steps: readonly Step[], open: ReadonlySet<number>): readonly ({ readonly step: Step } | { readonly from: number; readonly count: number })[] {
  const near = new Set(steps.flatMap(({ kind }, at) => (kind === 'same' ? [] : Array.from({ length: 2 * AROUND + 1 }, (_, by) => at - AROUND + by))))
  const shown: ({ readonly step: Step } | { readonly from: number; readonly count: number })[] = []
  for (let at = 0; at < steps.length; at += 1) {
    let count = 0
    while (at + count < steps.length && !near.has(at + count)) count += 1
    if (count >= FOLDED && !open.has(at)) shown.push({ from: at, count })
    else shown.push(...steps.slice(at, at + Math.max(count, 1)).map((step) => ({ step })))
    at += Math.max(count, 1) - 1
  }
  return shown
}

function Lines({ row, words, up }: { readonly row: Compared; readonly words: PaneProps['words']; readonly up: boolean }) {
  const [was, is] = useMemo(() => [textsOf(row.before), textsOf(row.after)], [row])
  const steps = useMemo(() => diffOf(was, is), [was, is])
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set())
  const shown = useMemo(() => shownOf(steps, open), [steps, open])
  const pre = useRef<HTMLPreElement>(null)
  // To the first line that differs, with two above it, as the result goes to a field's.
  useEffect(() => {
    const region = pre.current
    if (region === null) return
    const first = region.querySelector<HTMLElement>('ins, del')
    region.scrollTop = first === null ? 0 : Math.max(0, first.offsetTop - 2 * first.offsetHeight)
  }, [steps, up])
  const count = (kind: Step['kind']) => steps.filter((step) => step.kind === kind).length
  return (
    <>
      <p className="made">
        {words.compare.kinds[row.kind]}. {words.compare.lines(count('removed'), count('added'))}
      </p>
      <pre className="json diff" tabIndex={0} role="region" aria-label={words.compare.asJson} ref={pre}>
        <Drawn lines={shown} first={shown.findIndex((each) => 'step' in each && each.step.kind !== 'same')} region={pre} words={words}>
          {(each) =>
            'step' in each ? (
              <Line step={each.step} was={was} is={is} />
            ) : (
              <span className="line">
                <button
                  type="button"
                  className="unfold"
                  onClick={() => {
                    setOpen(new Set([...open, each.from]))
                    // The control goes with its fold, and the keyboard would go with it.
                    pre.current?.focus({ preventScroll: true })
                  }}
                >
                  {words.compare.unchanged(each.count)}
                </button>
                {'\n'}
              </span>
            )
          }
        </Drawn>
      </pre>
    </>
  )
}

/** One line of either version, marked as what it is for a reader that does not see its colour or its sign. */
function Line({ step: { kind, before, after }, was, is }: { readonly step: Step; readonly was: readonly string[]; readonly is: readonly string[] }) {
  const text = `${(after === undefined ? was[before ?? 0] : is[after]) ?? ''}\n`
  if (kind === 'removed') return <del className="line went">{text}</del>
  if (kind === 'added') return <ins className="line came">{text}</ins>
  return <span className="line">{text}</span>
}
