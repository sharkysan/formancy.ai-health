import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { sampleOf } from './build/plugin.js'
import { Detail, type DetailProps } from './detail.js'
import { ErrorBoundary } from './error-boundary.js'
import { engineFor } from './engine.js'
import { FieldList } from './field-list.js'
import { Fill } from './fill.js'
import { VerdictLine } from './verdict-line.js'
import { readOut } from './read-out.js'
import { RESULTS } from './results.js'
import { rowsOf } from './rows.js'
import { WORDS } from './words/index.js'

/**
 * What the page shows when a package or formancy's engine does what none
 * should: throws, or writes what the page cannot read. No package does
 * today, so these are drawn here with the outcome each would give; the page
 * must still say what happened rather than go blank or show half of
 * anything.
 */
const en = WORDS.en
const { form } = sampleOf()

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

/** The result pane over `results`, with nothing chosen that is a field's. */
const pane = ({ observations, ...results }: Partial<DetailProps['results']>, result: DetailProps['result']) => (
  <Detail
    results={{ questionnaire: undefined, response: undefined, document: undefined, letter: undefined, observations, ...results }}
    offered={RESULTS}
    result={result}
    fileOf={() => 'a.json'}
    onResult={() => undefined}
    chosen={{ kind: 'form' }}
    row={undefined}
    target={undefined}
    onField={() => undefined}
    onAnswer={() => undefined}
    onAnswers={() => undefined}
    nameOf={() => 'elsewhere'}
    onPlace={() => undefined}
    onDetails={undefined}
    onStep={() => undefined}
    onClose={() => undefined}
    freshOf={() => new Set()}
    form={form}
    context={{ base: 'https://praxis.example/fhir', status: 'draft', observations: { a: { code: [] } } }}
    taken={undefined}
    typed={undefined}
    missing={0}
    naming={undefined}
    observationFile={() => ''}
    letter={{ is: 'pdf', pdf: new Uint8Array(), report: '0.3.0', placement: 'data', onPlacement: () => undefined }}
    isCorpus={() => false}
    headingRef={null}
    covering={false}
    stepped={false}
    words={en}
  />
)

describe('a failure the page did not expect', () => {
  // A throw while drawing -- the engine's, or a package's bug -- would
  // otherwise unmount the whole page and leave it blank.
  test('is said in place of what it stopped, and the rest of the page stands', () => {
    // React reports a caught error on the console; main.tsx sends it nowhere.
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const Throwing = (): never => {
      throw new Error('a bug')
    }
    render(
      <>
        <ErrorBoundary fallback={<p role="alert">{en.broken}</p>}>
          <Throwing />
        </ErrorBoundary>
        <p>after</p>
      </>,
    )
    expect(screen.getByRole('alert').textContent).toBe(en.broken)
    expect(screen.getByText('after')).toBeDefined()
  })

  // A form of a visitor's own may be one formancy's engine runs and its
  // renderer cannot draw: said in the form's place, the rest of the page
  // standing, and the next form is drawn all the same.
  test('of the renderer is said where the form would be, and the next form is drawn', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const engine = engineFor(form, 'en', {})
    const broken = new Proxy(engine, {
      get: (target, name, receiver) => {
        if (name === 'getFieldSnapshot') throw new Error('a bug')
        return Reflect.get(target, name, receiver) as unknown
      },
    })
    const fill = (which: typeof engine, generation: number) => (
      <Fill engine={which} generation={generation} onField={() => undefined} onComplete={() => undefined} words={en} />
    )
    const { rerender } = render(fill(broken, 0))
    expect(screen.getByText(en.form.undrawn)).toBeDefined()
    expect(screen.queryByRole('textbox')).toBeNull()
    rerender(fill(engine, 1))
    expect(screen.queryByText(en.form.undrawn)).toBeNull()
    expect(screen.getAllByRole('textbox').length).toBeGreaterThan(0)
  })

  // Half a resource shown as made would be a resource nobody wrote: nothing
  // to read, to copy or to keep.
  test('of a package that throws is said, and nothing of it is shown', () => {
    render(
      pane(
        { questionnaire: { kind: 'made', json: '{}' }, response: { kind: 'made', json: '{}' }, document: { kind: 'failed' }, letter: undefined },
        'document',
      ),
    )
    expect(screen.getByText(en.resources.failed)).toBeDefined()
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.queryByRole('region', { name: en.resources.asJson(en.document.heading) })).toBeNull()
    expect(screen.queryByRole('button', { name: en.results.copy })).toBeNull()
  })

  // A result nothing was asked for, since what it is made of was refused,
  // says why it is not there rather than stand empty.
  test('is not what a result not made is: it says what it lacks', () => {
    render(pane({ questionnaire: { kind: 'refused', refusals: [] }, response: undefined, document: undefined, letter: undefined }, 'response'))
    expect(screen.getByText(en.response.notMade)).toBeDefined()
    cleanup()
    render(pane({ questionnaire: { kind: 'refused', refusals: [] }, response: undefined, document: undefined, letter: undefined }, 'document'))
    expect(screen.getByText(en.document.notMade)).toBeDefined()
    cleanup()
    render(pane({ questionnaire: { kind: 'made', json: '{}' }, response: { kind: 'refused', refusals: [] } }, 'observations'))
    expect(screen.getByText(en.observations.notMade)).toBeDefined()
  })

  // What was not asked for since its maker failed was not refused: said to
  // be, the page would send a person looking for a refusal there is not.
  test('leaves what is made of it unmade for the failure, and for no refusal', () => {
    render(pane({ questionnaire: { kind: 'failed' }, response: undefined, document: undefined, letter: undefined }, 'response'))
    expect(screen.getByText(en.resources.failed)).toBeDefined()
    expect(screen.queryByText(en.response.notMade)).toBeNull()
  })

  // The verdict is what a screen reader hears: a failure said as "made"
  // would tell a visitor resources stand that do not, and one said as a
  // refusal would offer a place to go that there is not.
  test('is the verdict, with no place to go to', () => {
    render(
      <VerdictLine
        verdict={{ kind: 'failed', result: 'document' }}
        why={undefined}
        answers="changed"
        observed={undefined}
        changed
        missing={0}
        onDetails={undefined}
        answersRef={null}
        onNextPlace={() => undefined}
        onReset={() => undefined}
        onShow={undefined}
        covered={false}
        words={en}
      />,
    )
    expect(screen.getByRole('status').textContent).toBe(en.resources.failed)
    expect(screen.queryByRole('button', { name: en.verdict.toPlace })).toBeNull()
  })

  // A Questionnaire the read-out cannot read whole is read out not at all:
  // part of a form shown as the resource would be a form it does not say.
  // The list then shows the form's own fields, and says so.
  test('of the read-out is said, and the list is the form’s own fields', () => {
    const read = readOut('{"resourceType":"Questionnaire","status":"active","item":[{"linkId":"a","type":"url"}]}', 'en')
    expect(read.ok).toBe(false)
    render(
      <FieldList
        rows={rowsOf(read, form, 'en')}
        read={read}
        title={form.title}
        refused={[]}
        chosen={{ kind: 'field', key: 'question' }}
        onChoose={() => undefined}
        onPress={() => undefined}
        find=""
        onFind={() => undefined}
        gone={[]}
        words={en}
      />,
    )
    expect(screen.getByText(en.readOut.unread)).toBeDefined()
    expect(screen.getAllByRole('button').map(({ textContent }) => textContent)).toEqual(rowsOf(undefined, form, 'en').map(({ label }) => label?.text))
  })
})
