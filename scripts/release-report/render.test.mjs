import { describe, expect, test } from 'vitest'
import { FACTS } from '../browsers.mjs'
import { derivedLimitations, renderContent, renderReport, renderSummary } from './render.mjs'
import { buildReport } from './report.mjs'
import { copy, greenCiRun, greenRun, job } from './synthetic-run.mjs'

/**
 * The report's derived limitations and its Markdown (0011;
 * formancy.ai-report 0014), over a run made by hand. A limitation the run
 * shows is a fixed sentence with the run's facts in it; each test here
 * fails when its sentence's template is gone, which is how a limitation
 * stops being said without anybody deciding so.
 */
const report = (change = () => {}) => {
  const inputs = copy(greenRun())
  change(inputs)
  return buildReport(inputs)
}

describe('the limitations a run shows', () => {
  // Node is what the jobs ran and what the install gate ran on; no
  // published package says which Node it supports, and the reader is told.
  test('name the Node every job ran, the install gate’s, and that no package declares one', () => {
    expect(derivedLimitations(report())).toContain(
      'The suites ran on Node v22.20.0; the install gate ran on v22.20.0; no published package declares the Node versions it supports.',
    )
  })

  // No published package has a third-party runtime dependency today; one
  // that arrives as a range admits versions no suite ran, and a clean
  // install on the day is the evidence of one.
  test('say there is no runtime dependency, or whether one is exact, and name one a clean install resolved past the suites', () => {
    expect(derivedLimitations(report())).toContain(
      'No published package depends at run time on anything but its siblings and upstream `@formancy/*` packages, each at an exact version.',
    )
    const exact = derivedLimitations(
      report((inputs) => inputs.facts.runtime.push({ package: '@formancy/health-core', name: 'tslib', range: '2.8.1', loaded: '2.8.1' })),
    )
    expect(exact).toContain('Every runtime dependency is published at an exact version, the one the suites ran.')
    const ranged = derivedLimitations(
      report((inputs) => {
        inputs.facts.runtime.push({ package: '@formancy/health-core', name: 'tslib', range: '^2.8.0', loaded: '2.8.1' })
        job(inputs, 'install').install.consumers[0].resolved.push({ name: 'tslib', version: '2.8.2' })
      }),
    )
    expect(ranged).toContain('`tslib` is published as a range; the suites ran the version *Tested on* names, and an install may resolve another.')
    expect(ranged).toContain('A clean npm install on 2026-10-17 resolved `tslib` 2.8.2 (the suites ran 2.8.1), which no suite ran.')
    expect(derivedLimitations(report()).some((sentence) => sentence.startsWith('A clean npm install'))).toBe(false)
    // What the guide's project resolved beside the tarballs is said as the guide's, never as a consumer's.
    const guide = derivedLimitations(
      report((inputs) => (job(inputs, 'install').install.consumers[1].resolved.find((entry) => entry.name === '@formancy/report-spec').version = '0.1.1')),
    )
    expect(guide).toContain(
      'A clean npm install on 2026-10-17 resolved `@formancy/report-spec` 0.1.1 in the guide’s project (the suites ran 0.1.0), which no suite ran.',
    )
  })

  // The suites can load two versions of one upstream package -- the
  // packages' `@formancy/spec` 0.6.0, and the copy Formancy Report brings
  // health-corpus, 0.5.0 under Report 0.1.0 as here (0015). What a clean install resolved at the top
  // of a project is what the published packages load there, where one
  // depends on the package: so it is held to the versions the suites ran
  // them against, the shipped rows, and Report's copy excuses none of it --
  // held to every row, a consumer handed Report's 0.5.0 would be told
  // nothing. Held to each row alone, the report told a reader that no
  // suite ran the 0.6.0 every suite of the packages loads.
  test('hold what an install resolved of a package a published package depends on to the versions the suites ran the published packages against', () => {
    const twoLoaded = (inputs) => {
      for (const project of job(inputs, 'install').install.consumers)
        for (const entry of project.resolved) if (entry.name === '@formancy/spec') entry.version = '0.6.0'
      inputs.facts.upstream.find((entry) => entry.name === '@formancy/spec').version = '0.6.0'
      inputs.facts.upstream.push({ name: '@formancy/spec', version: '0.5.0', declared: null, direct: false, shipped: false })
    }
    const resolving = (version, project = 0) =>
      derivedLimitations(
        report((inputs) => {
          twoLoaded(inputs)
          job(inputs, 'install').install.consumers[project].resolved.find((entry) => entry.name === '@formancy/spec').version = version
        }),
      ).filter((sentence) => sentence.startsWith('A clean npm install'))
    expect(derivedLimitations(report(twoLoaded)).filter((sentence) => sentence.startsWith('A clean npm install'))).toEqual([])
    expect(resolving('0.6.1')).toEqual(['A clean npm install on 2026-10-17 resolved `@formancy/spec` 0.6.1 (the suites ran 0.6.0), which no suite ran.'])
    expect(resolving('0.5.0')).toEqual(['A clean npm install on 2026-10-17 resolved `@formancy/spec` 0.5.0 (the suites ran 0.6.0), which no suite ran.'])
    expect(resolving('0.5.0', 1)).toEqual([
      'A clean npm install on 2026-10-17 resolved `@formancy/spec` 0.5.0 in the guide’s project (the suites ran 0.6.0), which no suite ran.',
    ])
  })

  // A package no published package depends on is in a project only for
  // what the guide installs beside the tarballs -- Report, and the
  // `@formancy/expressions` Report brings, 0.5.0 under Report 0.1.0 as
  // here, beside the 0.6.0 the demo's engine does -- so any version a suite
  // loaded of it is one a suite ran; said against one row, the other's
  // would read as never run.
  test('count what an install resolved of a package no published package depends on as run when any suite loaded it', () => {
    const guide = (version) =>
      derivedLimitations(
        report((inputs) => {
          inputs.facts.upstream.push(
            { name: '@formancy/expressions', version: '0.5.0', declared: null, direct: false, shipped: false },
            { name: '@formancy/expressions', version: '0.6.0', declared: null, direct: false, shipped: false },
          )
          job(inputs, 'install').install.consumers[1].resolved.push({ name: '@formancy/expressions', version })
        }),
      ).filter((sentence) => sentence.startsWith('A clean npm install'))
    expect(guide('0.5.0')).toEqual([])
    expect(guide('0.6.0')).toEqual([])
    expect(guide('0.4.0')).toEqual([
      'A clean npm install on 2026-10-17 resolved `@formancy/expressions` 0.4.0 in the guide’s project (the suites ran 0.5.0 and 0.6.0), which no suite ran.',
    ])
  })

  // Where the packed packages ran: under Node, and in each browser the
  // install gate opened its page in, by the version the step launched; the
  // demo's gate ran the packages as the workspace builds them, and a reader
  // must not take it for a gate of the packages. A browser the install gate
  // left out is not named, with none it says no gate ran them in a browser,
  // and with no install gate nothing ran them at all.
  test('say where the packed packages ran, or that nothing did, and where the demo ran them as built', () => {
    const demo =
      'the browser gate ran the demo, which bundles the packages as the workspace builds them, in Chromium 156.0.8078.4, Firefox 157.0 and WebKit 27.2 alone'
    const none = 'no gate ran the packed packages in a browser.'
    const leaving =
      (...left) =>
      (inputs) => {
        for (const step of job(inputs, 'install').install.consumers[2].steps)
          if (left.some((name) => step.step === `run in ${name}`)) Object.assign(step, { done: false, said: null, launched: undefined })
      }
    expect(derivedLimitations(report())).toContain(
      `The install gate ran the packed packages under Node v22.20.0 and, bundled by Vite 8.4.4, in Chromium 156.0.8078.4, Firefox 157.0 and WebKit 27.2, where one program made the bytes it made under Node; no gate ran them in another engine or as another bundler bundles them; ${demo}.`,
    )
    expect(derivedLimitations(report(leaving('WebKit')))).toContain(
      `The install gate ran the packed packages under Node v22.20.0 and, bundled by Vite 8.4.4, in Chromium 156.0.8078.4 and Firefox 157.0, where one program made the bytes it made under Node; no gate ran them in another engine or as another bundler bundles them; ${demo}.`,
    )
    expect(derivedLimitations(report(leaving('Chromium', 'Firefox', 'WebKit')))).toContain(
      `The install gate ran the packed packages under Node v22.20.0 alone; ${demo}; ${none}`,
    )
    expect(derivedLimitations(report((inputs) => (job(inputs, 'install').install = null)))).toContain(
      `No install gate ran the packed packages in this run; ${demo}; ${none}`,
    )
    expect(
      derivedLimitations(
        report((inputs) => {
          for (const leg of ['browser-chromium', 'browser-firefox', 'browser-webkit']) job(inputs, leg).browserGates = []
        }),
      ).find((sentence) => sentence.startsWith('The install gate ran the packed packages')),
    ).toMatch(/; no browser gate ran the demo, which bundles the packages as the workspace builds them\.$/)
  })

  // A conformance claim is the validator, the registered packages and the
  // corpus, and nothing more (0005): the run says which, from the gate's
  // own file, and says so when no gate ran.
  test('name the validator the gate ran, on what, and what it judged, or that it did not run', () => {
    expect(derivedLimitations(report())).toContain(
      'The HL7 FHIR validator 7.0.2 ran offline, on Java 17.0.4, against the 2 registered packages, and judged 3 resources of the corpus, 1 of them broken on purpose; a conformance claim is about those resources and no other.',
    )
    expect(derivedLimitations(report((inputs) => (job(inputs, 'validator').validator = null)))).toContain(
      'No validator gate ran in this run: nothing here judged the FHIR the packages write.',
    )
  })

  // Neither the suites' source-not-dist nor which jobs built what npm
  // receives may go unsaid.
  test('say the suites ran the source, and which jobs built the dist/ npm receives', () => {
    const identity = derivedLimitations(report()).find((sentence) => sentence.includes('published dist/'))
    expect(identity).toBe(
      "Each package's own suites ran its source; the published dist/ was run by the install gate, and each package's is byte-identical to its dist/ built in browser-chromium, browser-firefox, browser-webkit, install, validator and verify, and in every other job that built it (*Build identity* names them).",
    )
    expect(derivedLimitations(report((inputs) => (job(inputs, 'install').install = null)))).toContain(
      "Each package's own suites ran its source; no install gate ran the packed dist/ in this run.",
    )
  })
})

describe('the release gates, as a report shows them', () => {
  // A gate with a reason is open whatever its evidence, and the reason is a
  // limitation of every release until the register changes.
  test('say every open gate as a limitation, with its reason, and whether the evidence it has passed', () => {
    const sentences = derivedLimitations(report())
    expect(sentences).toContain('Release gate `G4` is open: Nothing to test yet.')
    expect(sentences).toContain('Release gate `G5` is open: No package reads a guide version to refuse. The evidence it has passed in this run.')
    expect(renderContent(report())).toContain(
      '| G5 | open | `packages/health-questionnaire/src/questionnaire.test.ts`: passed | No package reads a guide version to refuse. |',
    )
  })

  // A document from another commit is stated, with when it last changed and
  // how far behind this commit it is, and never "passed".
  test('show a gate whose only evidence is a document as stated, with its last change, and none as met', () => {
    const built = report()
    const markdown = renderContent(built)
    const gates = markdown.slice(markdown.indexOf('## Release gates'), markdown.indexOf('## Known limitations'))
    expect(gates).toContain(
      '| rehearsal | stated, not exercised by this run | stated in `RELEASING.md`, last changed 2026-10-16 at `1234567`, 3 commit(s) before this one |  |',
    )
    expect(gates).toContain('| G3 | evidence passed in this run | `packages/health-core/src/exactness.test.ts`: passed |  |')
    expect(gates).not.toMatch(/\| [^|]+ \| [^|]*\bmet\b/)
    expect(derivedLimitations(built)).toContain(
      'Release gate `rehearsal` is stated in `RELEASING.md`, last changed 2026-10-16 at `1234567`, 3 commit(s) before this one; not exercised by this run.',
    )
  })

  // On a machine there is no `needs`: a job's evidence is said to have no
  // result there, not to have failed or not run, and in CI it is the job's.
  test('say a job’s evidence has no result outside a gates run, and in CI how the job ended', () => {
    const local = renderContent(report((inputs) => inputs.gatesRegister.gates[1].evidence.push({ job: 'validator' })))
    expect(local).toContain(
      '| G2 | evidence did not pass in this run | `scripts/validator/registers.test.mjs`: passed; `scripts/validator/judge.test.mjs`: passed; the `validator` job: no result outside a gates run |  |',
    )
    expect(renderContent(buildReport(greenCiRun()))).toContain(
      '| G2 | evidence passed in this run | `scripts/validator/registers.test.mjs`: passed; `scripts/validator/judge.test.mjs`: passed; the `validator` job: passed |  |',
    )
  })
})

describe('the Markdown', () => {
  // A blank cell reads as nothing to report; a wall time or a coverage no
  // file of this run gave is said to be not measured.
  test('says a wall time or a coverage this run has no file for is not measured', () => {
    const markdown = renderContent(
      report((inputs) => {
        const suite = job(inputs, 'test-health-core').suites[0]
        suite.task = null
        suite.coverage = null
      }),
    )
    const row = markdown.split('\n').find((line) => line.startsWith('| @formancy/health-core |'))
    expect(row).toMatch(/\| not measured \| [\d.]+ s \| not measured \|$/)
  })

  // The guards' skips are shown with how many of them the validator job's
  // run passed, so a reader sees why a skip did not fail the run; and on a
  // machine that allowed the validator missing, how many were allowed.
  test('shows the guards’ skips with those the validator job passed, or a machine allowed', () => {
    expect(renderContent(report())).toContain(
      "The repository's guards (`pnpm test:repo`): 5 of 6 passed in 5 files; skipped: 1 (1 passed by the validator job).",
    )
    const allowed = renderContent(
      report((inputs) => {
        job(inputs, 'validator').validator = null
        inputs.allowMissing = ['validator']
      }),
    )
    expect(allowed).toContain('5 of 6 passed in 5 files; skipped: 1 (1 allowed, the validator missing).')
  })

  // Tested on names the upstream packages, which of them a consumer
  // installs, the tuple, and the tools. A consumer's clean install is the
  // project that holds the tarballs alone: what the guide's project
  // installs beside them -- Formancy Report's packages -- is shown as the
  // guide's, so the column a consumer reads never names what the tarballs
  // do not bring, which the SBOM leaves out too.
  test('shows the upstream packages, what ships, the tuple and the tools', () => {
    const markdown = renderContent(report())
    expect(markdown).toContain('No published package has a runtime dependency of somebody else’s.')
    expect(markdown).toContain('| Upstream | Declared as | Loaded | Shipped | A consumer’s clean install | The guide’s project |')
    expect(markdown).toContain('| `@formancy/spec` | 0.5.0 | 0.5.0 | yes | 0.5.0 | 0.5.0 |')
    expect(markdown).toContain('| `@formancy/report-spec` | 0.1.0 | 0.1.0 | no: no published package depends on it | not installed by a consumer | 0.1.0 |')
    expect(markdown).toContain(
      'FHIR 4.0.1, as health-core writes it. The validator gate pins the HL7 FHIR validator 7.0.2 (released 2026-10-15, Java 17 or later), and ran 7.0.2 on Java 17.0.4, which loaded 2 packages; the register holds `hl7.fhir.r4.core#4.0.1` and `hl7.fhir.uv.sdc#4.0.0`, and 0 packages they bring.',
    )
    expect(markdown).toContain('pnpm 12.4.2, which CI installs with npm (`pnpm@12.4.2`). Tools, as the workspace loads them: typescript 6.0.3 (`~6.0.3`).')
  })

  // The install gate ran a project per host install-hosts.mjs plans; the
  // report says which, what each installed beside the tarballs, whether it
  // ran the guide's blocks, what the guide's runner said when it held the
  // program's output to the guide's -- never a count typed here -- and, of
  // the page, what each browser launched and said, or that it was not run.
  test('shows each project of the install gate, what the guide’s run said, and the page in each browser', () => {
    const markdown = renderContent(report())
    const results = markdown.slice(markdown.indexOf('## Results'), markdown.indexOf('## Validator'))
    expect(results).toContain('The install gate passed with npm 10.9.0 on Node v22.20.0, in the 3 plain npm projects `scripts/install-hosts.mjs` plans:')
    expect(results).toContain('| node | `consume.ts`: type-check, run | the tarballs alone | none | yes |')
    expect(results).toContain('| guide | `guide-node.ts`: type-check, guide: run | @formancy/spec 0.5.0, @formancy/report-spec 0.1.0 | node, 2 blocks | yes |')
    expect(results).toContain(
      '| browser | `browser/made.ts`: type-check, run, bundle, run in Chromium, run in Firefox, run in WebKit | the tarballs alone | none | yes |',
    )
    expect(results).toContain('| browser | Firefox | firefox 157.0, headless | 1.64.1 | ok: Firefox 157.0 made the same 58 texts, the same 629315 bytes |')
    const left = renderContent(
      report((inputs) => (job(inputs, 'install').install.consumers[2].steps[5] = { step: 'run in WebKit', browser: 'webkit', done: false, said: null })),
    )
    expect(left).toContain('| browser | WebKit | none | not recorded | not run |')
    expect(results).toContain(
      'The last step of the `guide` project, which builds the guide, said: ok: the guide’s program ran and printed the 2 lines the guide shows it printing',
    )
    expect(results).not.toContain('one plain npm project')
  })

  // The Validator section is the gate's own record, held to the register:
  // what it judged, how it came out, and its job's run of the registers.
  test('shows the validator gate’s verdict and its job’s run of the registers', () => {
    const markdown = renderContent(report())
    const section = markdown.slice(markdown.indexOf('## Validator'), markdown.indexOf('## Build identity'))
    expect(section).toContain('| yes | 7.0.2 | 17.0.4 | 2 / 2 | 3 | 2 | 1 | 0 | 1 / 1 / 2 | TERMINOLOGY_TX_WARNING | 24.3 s |')
    expect(section).toContain("The validator job's run of the registers' test: 2 of 2 passed in 1 file(s)")
    expect(renderContent(report((inputs) => (job(inputs, 'validator').validator = null)))).toContain('The validator gate left no results in this run.')
  })

  // veraPDF's verdict is the PDF/A claim's evidence (0019): which veraPDF,
  // how many declared PDFs it judged, and that it refused the control, with
  // a row per file; and a gate that recorded none says so.
  test('shows veraPDF’s version, the PDFs it judged and the control’s verdict', () => {
    const markdown = renderContent(report())
    const section = markdown.slice(markdown.indexOf('## Validator'), markdown.indexOf('## Build identity'))
    expect(section).toContain(
      'veraPDF 1.30.3, run with --flavour 2b, judged 1 PDF the corpus declares PDF/A, and the control, the plain letter as PDF/A-2b, in 2.9 s: the control does not comply.',
    )
    expect(section).toContain(
      '| bundle-document-pdfa-2b-as-data.pdf | bundle-document-pdfa-2b-as-data.json, in data | PDF/A-2b | PDF/A-2b validation profile | compliant | yes | 144 | none |',
    )
    expect(section).toContain(
      '| control-plain-letter.pdf | the control | PDF/A-2b | PDF/A-2b validation profile | non-compliant | no | 142 | 6.2.4.3-2, 6.6.2.1-1 |',
    )
    expect(renderContent(report((inputs) => delete job(inputs, 'validator').validator.gate.pdfa))).toContain('The validator gate recorded no veraPDF run.')
  })

  // Every register line names the record that states it, and a held line
  // says its test passed in this run.
  test('prints a stated limitation with its record, its status and its test', () => {
    // A Status line's relative link to a later record is made absolute: from a report, a relative one goes nowhere.
    const narrowed = renderContent(report((inputs) => (inputs.records[0].status = 'accepted; narrowed by [0009](0009-a-ch-orf-document.md)')))
    expect(narrowed).toContain(
      '(accepted; narrowed by [0009](https://github.com/sharkysan/formancy.ai-health/blob/c0ffee/docs/decisions/0009-a-ch-orf-document.md))',
    )
    expect(renderContent(report())).toContain(
      '- A host must keep a number’s text. — stated by [0004 Write and read FHIR JSON exactly](https://github.com/sharkysan/formancy.ai-health/blob/c0ffee/docs/decisions/0004-fhir-json-is-written-and-read-exactly.md#consequences) (accepted); held by `packages/health-core/src/numbers.test.ts`, passed in this run',
    )
    expect(renderContent(report())).toContain('None: nothing here fails the run.')
  })

  // Every section names where it comes from, so a reader can check one.
  test('says how each section was made', () => {
    const markdown = renderContent(report())
    const method = markdown.slice(markdown.indexOf('## How this report was made'), markdown.indexOf('## Problems'))
    for (const section of ['Subject', 'Tested on', 'Results', 'Validator', 'Browser', 'Build identity', 'Release gates', 'Known limitations', 'Problems'])
      expect(method).toContain(`- **${section}:**`)
  })

  // The Browser section is each gate's own record in each browser: what it
  // launched, how many checks it made and failed, and the passes it made of
  // those it planned; Tested on holds each browser to the build Playwright
  // pins.
  test('shows each browser gate in each browser, and the browser it launched beside the one Playwright pins', () => {
    const markdown = renderContent(report())
    const section = markdown.slice(markdown.indexOf('## Browser'), markdown.indexOf('## Build identity'))
    expect(section).toContain('| apps/demo | Chromium | chromium 156.0.8078.4, headless | 1.64.1 | 10 | 0 | 2 of 2 | 320, 360 | 4.14.0 | 60.0 s |')
    expect(section).toContain('| apps/demo | WebKit | webkit 27.2, headless | 1.64.1 | 10 | 0 | 2 of 2 | 320, 360 | 4.14.0 | 60.0 s |')
    expect(markdown).toContain(
      'Browsers: Playwright 1.64.1 pins chromium-headless-shell 156.0.8078.4 (revision 1248) for Chromium, firefox 157.0 (revision 1555) for Firefox and webkit 27.2 (revision 2370) for WebKit; this run launched Chromium 156.0.8078.4, Firefox 157.0 and WebKit 27.2, with axe-core 4.14.0 in the page.',
    )
    const other = renderContent(report((inputs) => (job(inputs, 'browser-chromium').browserGates[0].browser.version = '155.0.7999.2')))
    expect(other).toContain('this run launched Chromium 155.0.7999.2 (not the 156.0.8078.4 it pins)')
    expect(
      renderContent(
        report((inputs) => {
          for (const leg of ['browser-chromium', 'browser-firefox', 'browser-webkit']) job(inputs, leg).browserGates = []
        }),
      ),
    ).toContain('No browser gate left results in this run.')
  })

  // The README pictures' check (0016), as its own file says it: what it
  // launched, the scenes it walked of those scenes.json gives its app, the
  // ones it did not, and what it found; where that file is read from; and
  // its launch among the browsers Tested on holds to their pins.
  test('shows the README pictures’ check, the scenes it walked of scenes.json’s, and its launch among the browsers', () => {
    const markdown = renderContent(report())
    const section = markdown.slice(markdown.indexOf('## Browser'), markdown.indexOf('## Build identity'))
    // Problems, not pictures: one stale picture gives its part's diff and
    // its caption's misquote, and a column of pictures would say two.
    expect(section).toContain('| Pictures’ check | Launched | Playwright | Scenes walked of scenes.json’s | Not walked | Problems found | Wall time |')
    expect(section).toContain('| apps/demo | chromium 156.0.8078.4, headless | 1.64.1 | 2 of 2 | none | 0 | 2.0 s |')
    expect(markdown).toContain('`test-results/pictures.json`')
    expect(renderContent(report((inputs) => job(inputs, 'browser-chromium').pictures[0].walked.pop()))).toContain(
      '| apps/demo | chromium 156.0.8078.4, headless | 1.64.1 | 1 of 2 | demo-refused | 0 | 2.0 s |',
    )
    expect(renderContent(report((inputs) => (job(inputs, 'browser-chromium').pictures[0].browser.version = '155.0.7999.2')))).toContain(
      'Chromium 155.0.7999.2 (not the 156.0.8078.4 it pins)',
    )
    expect(renderContent(report((inputs) => (job(inputs, 'browser-chromium').pictures = [])))).toContain('No pictures’ check left results in this run.')
  })

  // 0014's table, as the run held it: a reader of the report sees each fact
  // the browsers disagree on, each browser's answer and the checks that
  // hold it, from scripts/browsers.mjs and nowhere else.
  test('shows every row of 0014’s table, with each browser’s answer and the checks that hold it', () => {
    const markdown = renderContent(report())
    const section = markdown.slice(markdown.indexOf('## Browser'), markdown.indexOf('## Build identity'))
    for (const [id, fact] of Object.entries(FACTS)) {
      const row = section.split('\n').find((line) => line.startsWith(`| ${id} |`))
      expect(row, id).toBe(
        `| ${id} | ${fact.says.replaceAll('|', '\\|')} | ${['chromium', 'firefox', 'webkit'].map((browser) => String(fact.values[browser])).join(' | ')} | ${fact.heldBy.gate}: ${fact.heldBy.checks.map((check) => `“${check}”`).join('; ')} |`,
      )
    }
  })
})

describe('the subject and the summary', () => {
  // A report that does not say which run, commit and release it is of
  // cannot be told apart from another one.
  test('name the version, the release, the commit and the run', () => {
    const inputs = copy(greenCiRun())
    inputs.release = 'dry-run'
    const markdown = renderReport(buildReport(inputs))
    expect(markdown).toContain(
      'Formancy Health 0.1.0, a rehearsal (`dry-run`); nothing is published from it. Commit `c0ffee`. Run [42](https://github.com/sharkysan/formancy.ai-health/actions/runs/42) of CI, attempt 1.',
    )
    expect(markdown).toContain('| validator | 1 | ubuntu24 20261012.1 | v22.20.0 | linux x64 |')
    expect(renderReport(report(), { local: true, partial: ['validator'] })).toContain('local: no NEEDS, no artefacts; partial: validator allowed missing.')
    // A local run of a tree with uncommitted changes did not run that commit.
    expect(
      renderReport(
        report((inputs) => (inputs.results[0].dirty = true)),
        { local: true },
      ),
    ).toContain('Commit `c0ffee`, with uncommitted changes.')
    expect(renderReport(report(), { local: true })).toContain('Commit `c0ffee`. Generated')
  })

  // The body says where the whole report is and which changelog section it
  // opens with; a release reader otherwise cannot find either.
  test('carries the link to the full report, the section the notes are from, and the counts', () => {
    const summary = renderSummary(report(), { section: 'Unreleased', link: 'https://example.invalid/report.md' })
    expect(summary).toContain('The full report of the run that gated this: https://example.invalid/report.md')
    expect(summary).toContain('The notes above are CHANGELOG.md’s `Unreleased` section.')
    expect(summary).toContain(
      "5 of 5 tests passed across 4 packages; the install gate passed; the validator gate passed, 3 resources judged as the corpus expects; the demo's browser gate made 30 checks in 6 passes, in Chromium, Firefox and WebKit, and none failed.",
    )
    expect(
      renderSummary(report((inputs) => (job(inputs, 'browser-webkit').browserGates[0].checks.failed = ['phone, 360, fr: the page set no cookie: cookies: a']))),
    ).toContain("the demo's browser gate failed in WebKit.")
  })
})
