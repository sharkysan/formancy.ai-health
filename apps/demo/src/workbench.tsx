/**
 * The page's work: what is open, what the packages make of it (made.ts),
 * and the three places that show it -- the verdict over everything, the
 * list of fields, the form or two versions compared, and the result beside
 * them, at the lines of the field chosen (0038, 0040). What happens between
 * them is ways.ts's.
 */
import type { Placement } from '@formancy/health-corpus/documents'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Asked, useAsking } from './asking.js'
import { Bar } from './bar.js'
import { CompareDetail } from './compare-detail.js'
import { CompareList, placeOfRow } from './compare-list.js'
import { comparing as comparingOf, useComparing } from './comparing.js'
import { Detail } from './detail.js'
import { isShown } from './engine.js'
import { ExampleNote } from './example-note.js'
import type { Letters, Opened } from './examples.js'
import type { Sample } from './exports.js'
import type { Facts } from './facts.js'
import { FieldList } from './field-list.js'
import { Fill } from './fill.js'
import { Said } from './item-facts.js'
import { useMade } from './made.js'
import { askedAt, nameableOf } from './naming.js'
import { useNarrow } from './narrow.js'
import { takenOf } from './program.js'
import { samePlace, type Place } from './rows.js'
import { VerdictLine } from './verdict-line.js'
import { useWays } from './ways.js'
import { whyOf } from './why.js'
import { titleOf, useWork } from './work.js'
import type { Language, Words } from './words/index.js'

export interface WorkbenchProps {
  readonly sample: Sample
  readonly letters: Letters
  readonly facts: Facts
  readonly language: Language
  readonly onLanguage: (language: Language) => void
  /** Whether the result covers the rest of the page, which then takes no keyboard. */
  readonly covered: boolean
  readonly onCovered: (covered: boolean) => void
  readonly words: Words
  /** What the page says about itself, under its work. */
  readonly children: ReactNode
}

export function Workbench({ sample, letters, facts, language, onLanguage, covered, onCovered, words, children }: WorkbenchProps) {
  const work = useWork(sample, letters, language)
  const [placement, setPlacement] = useState<Placement>('data')
  const made = useMade(work, { sample, letters, facts }, placement, language)
  const answersLine = useRef<HTMLParagraphElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const narrow = useNarrow()
  const comparing = useComparing(work, sample, language)
  const compareWith = (before: Opened) => comparingOf(work.opened, before, sample, language)
  const ways = useWays({ work, made, placement, comparing, compareWith, narrow, onCovered, refs: { answers: answersLine, heading } })
  useEffect(() => {
    if (!narrow) onCovered(false)
  }, [narrow, onCovered])
  const { view, result, chosen, show } = ways
  const { opened } = work
  const asking = useAsking(ways.toOwn, ways.toBefore)
  const onDetails = opened.id === 'own' ? asking.details : undefined
  const { form, questionnaireContext: context } = opened.sample
  const nameable = useMemo(() => (chosen.kind === 'field' ? nameableOf(form, chosen.key) : undefined), [form, chosen])
  // What an Observation waits for: the required answers that are missing, or the field's own, or those of a group's fields.
  const awaited = made.missing > 0 ? made.lacking : nameable === undefined ? [] : [nameable.key, ...(nameable.parts ?? []).map(({ key }) => key)]
  const { engine } = work
  const shown = engine === undefined ? [] : awaited.filter((key) => isShown(engine, key))
  const answering = shown.length === 0 ? undefined : shown
  const taken = useMemo(() => takenOf(opened), [opened])
  const rowOf = (key: string) => made.rows.find((row) => row.key === key)
  const labelOf = (key: string) => {
    const label = rowOf(key)?.label
    return label === undefined ? key : <Said wording={label} />
  }
  const [only, ...others] = made.refused
  const onPress = (place: Place) => {
    show({ chosen: place })
    if (narrow) ways.toResult()
  }
  const compared = view === 'compare' ? comparing() : undefined
  const differs = compared?.kind === 'compared' ? compared.comparison.rows.find((row) => samePlace(placeOfRow(row), chosen)) : undefined
  const pane = { onStep: ways.step, onClose: ways.close, headingRef: heading, covering: covered, stepped: ways.stepped, words }
  return (
    <>
      <Asked asking={asking} form={form} context={context} labelOf={labelOf} onContext={ways.toDescribed} onNamed={ways.toNamed} words={words} />
      <Bar
        example={opened.id}
        own={work.own === undefined ? undefined : titleOf(work.own) || words.form.heading}
        onOpen={asking.form}
        onExample={(id) => {
          asking.moveOn()
          ways.toExample(id)
        }}
        view={view}
        onView={ways.toView}
        language={language}
        onLanguage={onLanguage}
        covered={covered}
        words={words}
      />
      <main id="demo" tabIndex={-1}>
        <div className="work">
          <VerdictLine
            verdict={made.verdict}
            why={only === undefined || others.length > 0 ? undefined : whyOf(only.refusal, only.named, words)}
            answers={made.answers}
            observed={made.observed}
            changed={made.changed}
            missing={made.missing}
            onDetails={onDetails}
            answersRef={answersLine}
            onNextPlace={ways.toNextPlace}
            onReset={ways.reset}
            onShow={narrow && view === 'fill' ? ways.toResult : undefined}
            covered={covered}
            words={words}
          />
          <div className="bench">
            {/* No stop for Tab of its own, as Firefox would make a part that goes by inside its frame: the rows and the fields in it are. */}
            <section
              className="pane"
              tabIndex={-1}
              aria-label={view === 'fields' ? words.list.heading : view === 'compare' ? words.compare.heading : words.form.heading}
              inert={covered}
            >
              {view === 'compare' ? (
                <CompareList
                  comparing={comparing()}
                  chosen={chosen}
                  onChoose={(place) => show({ chosen: place })}
                  onPress={onPress}
                  onBefore={opened.id === 'own' ? asking.before : undefined}
                  words={words}
                />
              ) : view === 'fields' ? (
                <>
                  <ExampleNote example={opened.id} over="fields" words={words} />
                  <FieldList
                    {...made}
                    title={titleOf(opened) || words.form.heading}
                    find={ways.find}
                    onFind={(find) => show({ find })}
                    chosen={chosen}
                    onChoose={(place) => show({ chosen: place })}
                    onPress={onPress}
                    gone={work.gone}
                    words={words}
                  />
                  <div className="about-page">
                    <p>{words.lead}</p>
                    <p className="banner">{words.banner}</p>
                  </div>
                </>
              ) : (
                <>
                  <ExampleNote example={opened.id} over="form" words={words} />
                  <Fill engine={work.engine} generation={work.generation} onField={ways.toTyped} onComplete={ways.toSubmitted} words={words} />
                </>
              )}
            </section>
            {view === 'compare' ? (
              <CompareDetail {...pane} row={differs} />
            ) : (
              <Detail
                {...pane}
                results={made.results}
                offered={made.offered}
                result={result}
                fileOf={made.fileOf}
                onResult={(next) => show({ result: next })}
                chosen={chosen}
                row={chosen.kind === 'field' ? rowOf(chosen.key) : undefined}
                target={ways.target}
                onField={ways.toField}
                onAnswer={answering === undefined ? undefined : () => ways.toAnswer(answering)}
                onAnswers={ways.toAnswers}
                nameOf={(place) => (place.kind === 'field' ? (rowOf(place.key)?.label?.text ?? place.key) : words.places[place.kind])}
                onPlace={ways.toPlace}
                onDetails={onDetails}
                freshOf={made.freshOf}
                form={form}
                context={context}
                missing={made.missing}
                naming={
                  opened.id === 'own'
                    ? { nameable, onName: (key) => asking.observation(askedAt(form, key, context.observations), chosen.kind === 'field' ? chosen.key : key) }
                    : undefined
                }
                observationFile={made.observationFile}
                taken={taken}
                typed={work.answers}
                letter={{
                  is: opened.letter === letters.plain ? 'plain' : 'pdf',
                  pdf: opened.letter,
                  report: facts.report,
                  placement,
                  onPlacement: setPlacement,
                }}
                isCorpus={made.isCorpus}
              />
            )}
          </div>
        </div>
        {children}
      </main>
    </>
  )
}
