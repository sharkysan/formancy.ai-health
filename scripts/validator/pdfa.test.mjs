import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { describe, expect, test } from 'vitest'
import { CONTROL, FLAVOURS, JVM_OPTIONS, judgePdfa, pdfsOf, PROFILE_NAMES, readVeraPdf, veraPdfArguments } from './pdfa.mjs'

/**
 * veraPDF in the validator gate (0019): its command line, its report read,
 * and the gate's verdict on a run, held on reports of the shape veraPDF
 * 1.30.3 wrote when it judged the letter on 12 December 2026 -- the PDF/A-2b
 * render compliant, the plain render failing 6.2.4.3-2 and 6.6.2.1-1 --
 * built here, so that every rule of the verdict is watched on a run that
 * breaks it. That the gate runs veraPDF and holds its verdict is the
 * validator job's, and the release report's (scripts/release-report/).
 *
 * It reads health-core from `packages/health-core/dist`, so it needs
 * `pnpm build`, as the corpus's own suite does.
 */
const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const core = await import(pathToFileURL(join(repo, 'packages', 'health-core', 'dist', 'index.mjs')).href)
const { PROVED_PDF_PRODUCERS } = await import(pathToFileURL(join(repo, 'packages', 'health-document', 'dist', 'index.mjs')).href)
const corpusManifest = JSON.parse(readFileSync(join(repo, 'packages', 'health-corpus', 'package.json'), 'utf8'))

const PINNED = '1.30.3'
const PROFILE = 'PDF/A-2b validation profile'
const bytes = (text) => new Uint8Array(Buffer.from(text, 'latin1'))
/** The two letters, as the register holds them: stand-ins of their own, since the judge compares bytes and never reads them. */
const LETTERS = { PDF: bytes('%PDF-1.3 plain'), 'PDF/A-2b': bytes('%PDF-1.7 two b') }

/** A job of veraPDF's report, its file named by an absolute path as veraPDF writes it. */
function job(name, { compliant = true, failed = [], profile = PROFILE, end = 'normal', passed = 144 - failed.length, results } = {}) {
  return {
    itemDetails: { name: `C:\\work\\test-results\\validator\\pdfa\\${name}`, size: 1 },
    validationResult: results ?? [
      {
        details: {
          passedRules: passed,
          failedRules: failed.length,
          ruleSummaries: failed.map(([clause, testNumber]) => ({
            ruleStatus: 'FAILED',
            specification: 'ISO 19005-2:2011',
            clause,
            testNumber,
            status: 'failed',
            failedChecks: 1,
          })),
        },
        jobEndStatus: end,
        profileName: profile,
        statement: compliant
          ? 'PDF file is compliant with Validation Profile requirements.'
          : 'PDF file is not compliant with Validation Profile requirements.',
        compliant,
      },
    ],
    processingTime: { duration: '00:00:00.400' },
  }
}

/** veraPDF's stdout for `jobs`, every part at `version`. */
function stdout(jobs, { version = PINNED, batch = {} } = {}) {
  return JSON.stringify({
    report: {
      buildInformation: { releaseDetails: ['core', 'validation-model', 'apps'].map((id) => ({ id, version, buildDate: 1791360120000 })) },
      jobs,
      batchSummary: { totalJobs: jobs.length, outOfMemory: 0, veraExceptions: 0, failedEncryptedJobs: 0, failedParsingJobs: 0, ...batch },
    },
  })
}

/** What the gate hands veraPDF: the two declared PDFs of the corpus, and the control. */
const JUDGED = [
  {
    file: 'bundle-document-pdfa-2b-as-data.pdf',
    from: 'bundle-document-pdfa-2b-as-data.json',
    place: 'data',
    declares: 'PDF/A-2b',
    bytes: LETTERS['PDF/A-2b'],
  },
  {
    file: 'bundle-document-pdfa-2b-in-binary.pdf',
    from: 'bundle-document-pdfa-2b-in-binary.json',
    place: 'binary',
    declares: 'PDF/A-2b',
    bytes: LETTERS['PDF/A-2b'],
  },
  { ...CONTROL, from: null, place: null, bytes: LETTERS.PDF },
]
const COMPLIANT = job('bundle-document-pdfa-2b-as-data.pdf')
const COMPLIANT_BINARY = job('bundle-document-pdfa-2b-in-binary.pdf')
const CONTROL_JOB = job(CONTROL.file, {
  compliant: false,
  failed: [
    ['6.6.2.1', 1],
    ['6.2.4.3', 2],
  ],
})
const RUN = stdout([COMPLIANT, COMPLIANT_BINARY, CONTROL_JOB])

/** The gate's verdict on `out`, every other input as a good run left it. */
const verdict = ({ out = RUN, judged = JUDGED, status = 1, stderr = '', letters = LETTERS } = {}) =>
  judgePdfa({ judged, letters, report: out === null ? null : readVeraPdf(out), status, stderr, pinned: PINNED })

describe("veraPDF's command line", () => {
  // A flavour detected from the file would judge a PDF as whatever it says
  // of itself: one declaring PDF/A-1b, or none, would be judged as that.
  // The gate asks veraPDF the question the corpus declares, and holds no
  // profile for any other.
  test('runs veraPDF with the flavour forced, never detected', () => {
    const args = veraPdfArguments({ jar: 'cli.jar', files: ['a.pdf', 'b.pdf'], flavour: FLAVOURS['PDF/A-2b'] })
    expect(args.slice(args.indexOf('-jar'))).toEqual(['-jar', 'cli.jar', '--flavour', '2b', '--format', 'json', 'a.pdf', 'b.pdf'])
    expect(() => veraPdfArguments({ jar: 'cli.jar', files: ['a.pdf'], flavour: '3b' })).toThrow('the gate holds no profile for the flavour 3b, only for 2b')
    expect(() => veraPdfArguments({ jar: 'cli.jar', files: ['a.pdf'], flavour: '0' })).toThrow('the gate holds no profile for the flavour 0, only for 2b')
    expect(PROFILE_NAMES['2b']).toBe(PROFILE)
  })

  // veraPDF judges a file without the network, and a run that reached for
  // it -- a schema, a font, an update check -- would be judged by whatever
  // answered. The HTTP and HTTPS proxies are a port nothing listens on,
  // the system's are never read, and the files' text is read as UTF-8 on
  // every machine.
  test('runs it with every HTTP and HTTPS proxy a dead port', () => {
    const args = veraPdfArguments({ jar: 'cli.jar', files: ['a.pdf'], flavour: '2b' })
    expect(args.slice(0, args.indexOf('-jar'))).toEqual([...JVM_OPTIONS])
    expect(JVM_OPTIONS).toEqual([
      '-Dhttp.proxyHost=127.0.0.1',
      '-Dhttp.proxyPort=9',
      '-Dhttps.proxyHost=127.0.0.1',
      '-Dhttps.proxyPort=9',
      '-Djava.net.useSystemProxies=false',
      '-Dfile.encoding=UTF-8',
    ])
    expect(Object.isFrozen(JVM_OPTIONS)).toBe(true)
  })
})

describe("veraPDF's report", () => {
  // veraPDF names a job's file by its path, with the platform's
  // separators, and lists a job's failed rules in no fixed order: a file
  // matched by its whole path, or rules compared in order, would differ
  // between Windows and the runner, or between two runs.
  test('reads a job by its base name, its rules sorted', () => {
    const posix = { ...CONTROL_JOB, itemDetails: { name: `/home/runner/work/test-results/validator/pdfa/${CONTROL.file}` } }
    const read = readVeraPdf(stdout([COMPLIANT, posix]))
    expect(read.versions).toEqual([
      { id: 'core', version: PINNED },
      { id: 'validation-model', version: PINNED },
      { id: 'apps', version: PINNED },
    ])
    expect(read.jobs).toEqual([
      { file: 'bundle-document-pdfa-2b-as-data.pdf', results: [{ profile: PROFILE, end: 'normal', compliant: true, passed: 144, failed: [] }] },
      { file: CONTROL.file, results: [{ profile: PROFILE, end: 'normal', compliant: false, passed: 142, failed: ['6.2.4.3-2', '6.6.2.1-1'] }] },
    ])
  })

  // A crash prints a stack trace, and a run cut short prints nothing:
  // read as an empty report, either would be a run that judged nothing
  // and found nothing wrong.
  test("refuses veraPDF's output when it is not a report", () => {
    expect(() => readVeraPdf('')).toThrow()
    expect(() => readVeraPdf('Exception in thread "main" java.lang.OutOfMemoryError')).toThrow()
    expect(() => readVeraPdf('{}')).toThrow('veraPDF’s output holds no report of its jobs')
    expect(() => readVeraPdf('{"report":{"jobs":{}}}')).toThrow('veraPDF’s output holds no report of its jobs')
  })
})

describe('the gate’s verdict on a run', () => {
  // The run the gate makes on every pull request, as veraPDF wrote it on
  // 12 December 2026: a verdict that found a problem in it would fail the
  // gate on a good run, and rows that dropped what veraPDF reported --
  // the profile each file was judged against, the rules it passed -- would
  // leave the release report holding values the gate made up rather than
  // what veraPDF said.
  test('passes a run where every declared PDF complies and the control does not', () => {
    const { rows, problems } = verdict()
    expect(problems).toEqual([])
    expect(rows).toEqual([
      { ...without(JUDGED[0]), profile: PROFILE, expect: 'compliant', compliant: true, passed: 144, failed: [] },
      { ...without(JUDGED[1]), profile: PROFILE, expect: 'compliant', compliant: true, passed: 144, failed: [] },
      { ...without(JUDGED[2]), profile: PROFILE, expect: 'non-compliant', compliant: false, passed: 142, failed: ['6.2.4.3-2', '6.6.2.1-1'] },
    ])
  })

  // The control always fails, so veraPDF exits 1: 0 says the control
  // passed, anything else that veraPDF itself failed, and null that it
  // never exited.
  test('refuses a run that did not exit as a failing control makes it', () => {
    expect(verdict({ status: 0 }).problems).toEqual(['veraPDF exited 0, where the control fails and it exits 1'])
    expect(verdict({ status: 7 }).problems).toEqual(['veraPDF exited 7, where the control fails and it exits 1'])
    expect(verdict({ status: null }).problems).toEqual(['veraPDF did not exit, where the control fails and it exits 1'])
  })

  // veraPDF writes nothing on stderr on a run that went as its report
  // says; a warning there is a file it could not read as it says it did.
  test('refuses a run that wrote on stderr', () => {
    expect(verdict({ stderr: 'WARNING: font program skipped\n\n' }).problems).toEqual([
      'veraPDF printed on stderr, which it left empty on the runs 0019 measured: WARNING: font program skipped',
    ])
  })

  // A veraPDF other than the pinned one is another judge than the one the
  // register's hash and its licence reading are of.
  test('refuses a run of a veraPDF other than the pinned one', () => {
    expect(verdict({ out: stdout([COMPLIANT, COMPLIANT_BINARY, CONTROL_JOB], { version: '1.30.1' }) }).problems).toEqual([
      'veraPDF ran core 1.30.1, where docs/release/verapdf.json pins 1.30.3',
      'veraPDF ran validation-model 1.30.1, where docs/release/verapdf.json pins 1.30.3',
      'veraPDF ran apps 1.30.1, where docs/release/verapdf.json pins 1.30.3',
    ])
    const unnamed = JSON.parse(RUN)
    unnamed.report.buildInformation.releaseDetails = []
    expect(verdict({ out: JSON.stringify(unnamed) }).problems).toEqual(['veraPDF’s report gives the release of none of its parts'])
  })

  // A file veraPDF skipped is a PDF nothing judged, and a job twice or of a
  // file the gate never gave it is a report of some other run.
  test('refuses a run without exactly one job per file it was given', () => {
    expect(verdict({ out: stdout([COMPLIANT, CONTROL_JOB]) }).problems).toEqual([
      'veraPDF judged bundle-document-pdfa-2b-in-binary.pdf 0 times, where the gate gave it once',
    ])
    expect(verdict({ out: stdout([COMPLIANT, COMPLIANT, COMPLIANT_BINARY, CONTROL_JOB]) }).problems).toEqual([
      'veraPDF judged bundle-document-pdfa-2b-as-data.pdf 2 times, where the gate gave it once',
    ])
    expect(verdict({ out: stdout([COMPLIANT, COMPLIANT_BINARY, CONTROL_JOB, job('other.pdf')]) }).problems).toEqual([
      'veraPDF judged other.pdf, which the gate did not give it',
    ])
  })

  // A file veraPDF could not parse, one it found encrypted, an exception
  // or memory running out each end a job without a verdict on it.
  test('refuses a run whose batch failed a job', () => {
    expect(verdict({ out: stdout([COMPLIANT, COMPLIANT_BINARY, CONTROL_JOB], { batch: { failedParsingJobs: 1, veraExceptions: 2 } }) }).problems).toEqual([
      'veraPDF’s batch counts 2 veraExceptions',
      'veraPDF’s batch counts 1 failedParsingJobs',
    ])
  })

  // A job that ended otherwise than normally judged part of a file; one
  // with no result of the profile its flavour names judged it as something
  // else.
  test('refuses a job that did not end normally or has no result of the flavour’s profile', () => {
    expect(verdict({ out: stdout([job('bundle-document-pdfa-2b-as-data.pdf', { end: 'timeout' }), COMPLIANT_BINARY, CONTROL_JOB]) }).problems).toEqual([
      'veraPDF’s job of bundle-document-pdfa-2b-as-data.pdf ended timeout, not normal',
    ])
    expect(
      verdict({ out: stdout([job('bundle-document-pdfa-2b-as-data.pdf', { profile: 'PDF/A-1b validation profile' }), COMPLIANT_BINARY, CONTROL_JOB]) })
        .problems,
    ).toEqual([`veraPDF’s job of bundle-document-pdfa-2b-as-data.pdf has no one result of the ${PROFILE}`])
    expect(verdict({ out: stdout([job('bundle-document-pdfa-2b-as-data.pdf', { results: [] }), COMPLIANT_BINARY, CONTROL_JOB]) }).problems).toEqual([
      `veraPDF’s job of bundle-document-pdfa-2b-as-data.pdf has no one result of the ${PROFILE}`,
    ])
  })

  // The claim: what the corpus declares PDF/A-2b is PDF/A-2b, every rule
  // passed. A file that fails one, or says it complies with a rule failed,
  // is refused, naming the file and the rules, never a byte of it.
  test('refuses a declared PDF that does not comply, or failed a rule', () => {
    const failing = job('bundle-document-pdfa-2b-in-binary.pdf', { compliant: false, failed: [['6.2.11.4.1', 1]] })
    expect(verdict({ out: stdout([COMPLIANT, failing, CONTROL_JOB]) }).problems).toEqual([
      'bundle-document-pdfa-2b-in-binary.pdf, from bundle-document-pdfa-2b-in-binary.json, is declared PDF/A-2b and veraPDF found it not compliant, failing 6.2.11.4.1-1',
    ])
    const contradicted = job('bundle-document-pdfa-2b-in-binary.pdf', { compliant: true, failed: [['6.2.11.4.1', 1]] })
    expect(verdict({ out: stdout([COMPLIANT, contradicted, CONTROL_JOB]) }).problems).toEqual([
      'bundle-document-pdfa-2b-in-binary.pdf, from bundle-document-pdfa-2b-in-binary.json, is declared PDF/A-2b and veraPDF found it compliant, failing 6.2.11.4.1-1',
    ])
  })

  // A result that says compliant having passed no rule judged nothing: a
  // profile that loaded empty, or a job cut short, would pass any PDF. The
  // letter passed 144 on 12 December 2026.
  test('refuses a declared PDF veraPDF passed no rule of', () => {
    const empty = job('bundle-document-pdfa-2b-in-binary.pdf', { passed: 0 })
    expect(verdict({ out: stdout([COMPLIANT, empty, CONTROL_JOB]) }).problems).toEqual([
      'bundle-document-pdfa-2b-in-binary.pdf, from bundle-document-pdfa-2b-in-binary.json, is declared PDF/A-2b and veraPDF passed none of its rules, which is no verdict on it',
    ])
    const unread = job('bundle-document-pdfa-2b-in-binary.pdf')
    delete unread.validationResult[0].details.passedRules
    expect(verdict({ out: stdout([COMPLIANT, unread, CONTROL_JOB]) }).problems).toEqual([
      'bundle-document-pdfa-2b-in-binary.pdf, from bundle-document-pdfa-2b-in-binary.json, is declared PDF/A-2b and veraPDF passed none of its rules, which is no verdict on it',
    ])
  })

  // The control is how the gate is watched failing on every run: the
  // plain letter, judged as PDF/A-2b, must not comply. A veraPDF that
  // passes it passes anything.
  test('refuses a run whose control complies', () => {
    expect(verdict({ out: stdout([COMPLIANT, COMPLIANT_BINARY, job(CONTROL.file)]), status: 0 }).problems).toEqual([
      'veraPDF exited 0, where the control fails and it exits 1',
      `${CONTROL.file}, the plain letter judged as PDF/A-2b, complies, so this veraPDF would pass a PDF that is not PDF/A`,
    ])
  })

  // What veraPDF judged is what the corpus carries only if the bytes the
  // gate decoded are the registered letter's: a Binary and an attachment
  // that disagree, or a render that changed, judge some other PDF.
  test('refuses a declared PDF that is not the registered letter', () => {
    const judged = [JUDGED[0], { ...JUDGED[1], bytes: bytes('%PDF-1.7 two c') }, { ...JUDGED[2], bytes: LETTERS['PDF/A-2b'] }]
    expect(verdict({ judged }).problems).toEqual([
      'bundle-document-pdfa-2b-in-binary.pdf, from bundle-document-pdfa-2b-in-binary.json, is not the PDF/A-2b letter docs/release/letter.json registers',
      `${CONTROL.file} is not the plain letter docs/release/letter.json registers`,
    ])
  })

  // A corpus with nothing declared would leave a run of the control alone,
  // which passes having proved no PDF of the corpus PDF/A.
  test('refuses a run with nothing declared', () => {
    expect(verdict({ judged: [JUDGED[2]], out: stdout([CONTROL_JOB]) }).problems).toEqual([
      'the corpus declares no PDF PDF/A, so veraPDF judged the control alone',
    ])
  })

  // A run whose stdout was not a report leaves every file unjudged, and
  // says so once rather than once per file.
  test('refuses a run that left no report', () => {
    const { rows, problems } = verdict({ out: null })
    expect(problems).toEqual(['veraPDF wrote no report the gate could read'])
    expect(rows.map((row) => row.compliant)).toEqual([null, null, null])
  })
})

describe('the PDFs the corpus carries', () => {
  /** A written document Bundle carrying `pdf`, in the attachment or in a Binary. */
  function bundle(pdf, place) {
    const data = core.toBase64Binary(pdf, 'pdf')
    const attachment =
      place === 'data' ? { contentType: 'application/pdf', data } : { contentType: 'application/pdf', url: 'urn:uuid:0e4d8c4a-6b0e-4d55-9a2f-6a1d9e0b5e01' }
    const entry = [
      {
        fullUrl: 'urn:uuid:0e4d8c4a-6b0e-4d55-9a2f-6a1d9e0b5e00',
        resource: { resourceType: 'DocumentReference', status: 'current', content: [{ attachment }] },
      },
    ]
    if (place === 'binary') entry.push({ fullUrl: attachment.url, resource: { resourceType: 'Binary', contentType: 'application/pdf', data } })
    return core.writeJson({ resourceType: 'Bundle', type: 'document', entry })
  }

  // The gate judges the bytes a receiver would decode from the file it
  // wrote, not the bytes the corpus was built from: a placement that
  // wrote other bytes, or none, is caught here and not trusted.
  test('decodes the PDF from the attachment and from the Binary as written', () => {
    const pdf = bytes('%PDF-1.7 \u00ff\u0000 written')
    const written = { 'a.json': bundle(pdf, 'data'), 'b.json': bundle(pdf, 'binary'), 'c.json': bundle(LETTERS.PDF, 'data') }
    const entries = [{ file: 'a.json', declares: 'PDF/A-2b' }, { file: 'b.json', declares: 'PDF/A-2b' }, { file: 'c.json' }]
    const pdfs = pdfsOf(entries, (file) => written[file], core)
    expect(pdfs.map(({ bytes: _bytes, ...rest }) => rest)).toEqual([
      { file: 'a.pdf', from: 'a.json', place: 'data', declares: 'PDF/A-2b' },
      { file: 'b.pdf', from: 'b.json', place: 'binary', declares: 'PDF/A-2b' },
    ])
    for (const each of pdfs) expect(Buffer.from(each.bytes).equals(Buffer.from(pdf))).toBe(true)
  })

  // A file the corpus declares PDF/A and that carries no PDF, or whose
  // Binary is missing, is a corpus that does not hold: the gate stops,
  // naming the file.
  test('refuses a declared file that carries no PDF it can find', () => {
    const lost = JSON.parse(bundle(LETTERS.PDF, 'binary'))
    lost.entry.pop()
    const read = {
      'lost.json': JSON.stringify(lost),
      'none.json': core.writeJson({
        resourceType: 'Bundle',
        type: 'document',
        entry: [
          {
            fullUrl: 'urn:uuid:0e4d8c4a-6b0e-4d55-9a2f-6a1d9e0b5e02',
            resource: { resourceType: 'DocumentReference', status: 'current', content: [{ attachment: { contentType: 'text/plain', data: 'YQ==' } }] },
          },
        ],
      }),
    }
    expect(() => pdfsOf([{ file: 'lost.json', declares: 'PDF/A-2b' }], (file) => read[file], core)).toThrow(
      'lost.json declares PDF/A-2b, and its DocumentReference names a Binary it does not carry',
    )
    expect(() => pdfsOf([{ file: 'none.json', declares: 'PDF/A-2b' }], (file) => read[file], core)).toThrow(
      'none.json declares PDF/A-2b, and carries no one DocumentReference of a PDF',
    )
  })
})

// health-document admits a PDF/A declaration only from a producer a gate
// here proved (0019): the renderer health-corpus renders the letter with,
// at that exact version, which this gate judges with veraPDF. Report
// bumped in the corpus and not in the list, a producer listed that no
// gate ran, or a profile admitted that the gate does not judge, would
// each admit a declaration nothing here proved.
describe('the producers health-document admits are the ones this gate proves', () => {
  test('admits Report’s renderer at the version health-corpus renders with, and nothing else', () => {
    expect(PROVED_PDF_PRODUCERS).toEqual({
      'PDF/A-2b': [`@formancy/report-render-pdf@${String(corpusManifest.dependencies['@formancy/report-render-pdf'])}`],
    })
  })

  test('admits only profiles the gate judges, each with its own flavour', () => {
    for (const profile of Object.keys(PROVED_PDF_PRODUCERS)) expect(Object.keys(FLAVOURS)).toContain(profile)
  })
})

/** A judged file as a row names it: everything but its bytes. */
function without({ bytes: _bytes, ...rest }) {
  return rest
}
