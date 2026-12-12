// The validator gate (0005): the official HL7 FHIR validator, at the release
// docs/release/validator.json pins, against exactly the packages
// docs/release/ig-packages.json registers, offline, over the resources
// health-core writes in scripts/validator/corpus.mjs; and veraPDF, at the
// release docs/release/verapdf.json pins, over every PDF those resources
// carry that the corpus declares PDF/A (0019).
//
//   node scripts/validator.mjs [--java <path>] [--cache <dir>] [--results <file>] [--fresh]
//
// It needs `pnpm build` first, because the corpus is made and written by the
// packages as built, and a Java at least as new as both pins' `java`. In
// order:
//
// 1. Checks the registers, and the Java against the pins', and refuses to
//    run on a wrong one.
// 2. Fetches the validator's JAR, every package and veraPDF's JAR into the
//    cache, each refused unless its SHA-256 is the registered one
//    (scripts/validator/cache.mjs), and lays out the validator's package
//    cache with those packages and no others.
// 3. Makes the corpus -- health-questionnaire's Questionnaires and
//    responses of the synthetic forms, health-document's Bundles of the
//    referral letter health-corpus renders with Formancy Report, refused
//    unless it is the PDF docs/release/letter.json registers
//    (scripts/validator/letter.mjs), health-ch's CH ORF documents of the
//    synthetic referrals, the demo's among them, and the resources built
//    by hand -- checks it, refusing to run on a wrong one, writes it with
//    health-core's writeJson, and decodes from what it wrote every PDF the
//    corpus declares PDF/A (scripts/validator/pdfa.mjs).
// 4. Runs the validator once over every file, offline: `-tx n/a` (no
//    terminology server), `-txCache n/a`, and `-no-http-access`, which
//    refuses every request the validator would make, for a package, a
//    profile or anything else; `-locale en-US` and `-jurisdiction uv`, so
//    the run is the same on every machine. Then runs veraPDF once over
//    those PDFs and a control, the plain letter, which must not comply,
//    with the flavour each declares forced and every proxy a dead port.
// 5. Judges what each said (scripts/validator/judge.mjs and pdfa.mjs),
//    writes the results to `test-results/validator.json` -- the corpus it
//    judged, the validator's own output and its console, and veraPDF's
//    files, report and stderr, beside them in `test-results/validator/` --
//    and exits 1 on any problem.
//
// Run by the `validator` job in gates.yml, and by hand the same way.

import { spawnSync } from 'node:child_process'
import { closeSync, existsSync, fstatSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { fetchVerified, layout, prepareHome, sha256File } from './validator/cache.mjs'
import { corpus as buildCorpus } from './validator/corpus.mjs'
import { corpusProblems, judge } from './validator/judge.mjs'
import { registeredLetters } from './validator/letter.mjs'
import { readConsole, readOutcomes } from './validator/outcome.mjs'
import { CONTROL, judgePdfa, PDFA_WORK, pdfsOf, readVeraPdf, runPdfa } from './validator/pdfa.mjs'
import { packageKey, packageProblems, pinProblems, readRegisters, veraPdfProblems, warningProblems } from './validator/registers.mjs'

const repo = join(dirname(fileURLToPath(import.meta.url)), '..')

/** Where the gate writes, under the repository. */
export const RESULTS = 'test-results/validator.json'
const WORK = 'test-results/validator'
const HEALTH_CORE = 'packages/health-core/dist/index.mjs'
const HEALTH_QUESTIONNAIRE = 'packages/health-questionnaire/dist/index.mjs'
const HEALTH_CORPUS = 'packages/health-corpus/dist/index.mjs'
const HEALTH_CH = 'packages/health-ch/dist/index.mjs'

/**
 * The validator's command line, all of it but `java` itself: the one place
 * the gate's options are decided. `files` are validated; `definitions` are
 * loaded too, so a QuestionnaireResponse is checked against its
 * Questionnaire.
 */
export function validatorArguments({ jar, home, files, packages, definitions, output }) {
  const core = packages.find((entry) => entry.loadedAs === 'core')
  return [
    // The validator says Windows' default encoding "may cause unexpected
    // results"; and its package cache, and any fhir-settings.json, are
    // read from this home and from nobody's own.
    '-Dfile.encoding=UTF-8',
    `-Duser.home=${home}`,
    '-jar',
    jar,
    ...files,
    '-version',
    core.version,
    ...packages.filter((entry) => entry.loadedAs === 'ig').flatMap((entry) => ['-ig', packageKey(entry)]),
    ...definitions.flatMap((file) => ['-ig', file]),
    '-questionnaire',
    'check',
    '-tx',
    'n/a',
    '-txCache',
    'n/a',
    '-no-http-access',
    '-locale',
    'en-US',
    '-jurisdiction',
    'uv',
    '-output',
    output,
  ]
}

/**
 * How `args` -- the command line the gate spawns -- runs the validator
 * against the network: the terminology server and cache it names, null
 * where it names none, and whether HTTP is left open, which only
 * `-no-http-access` closes. What the results file records, so that the
 * release report's check of an offline run is of the run and not of a
 * constant (0011).
 */
export function offlineOf(args) {
  const after = (flag) => (args.includes(flag) ? (args[args.indexOf(flag) + 1] ?? null) : null)
  return { tx: after('-tx'), txCache: after('-txCache'), httpAccess: !args.includes('-no-http-access') }
}

/** The major version `java -version` reports: `openjdk version "17.0.4"` is 17, `"1.8.0_402"` is 8. */
export function javaMajor(text) {
  const match = /version "(\d+)(?:\.(\d+))?/.exec(String(text))
  if (match === null) return undefined
  return match[1] === '1' ? Number.parseInt(match[2], 10) : Number.parseInt(match[1], 10)
}

/** The options of the command line. */
function options(argv) {
  const value = (name) => {
    const at = argv.indexOf(name)
    return at === -1 ? undefined : argv[at + 1]
  }
  return {
    java: value('--java') ?? 'java',
    cache: resolve(repo, value('--cache') ?? '.fhir-cache'),
    results: resolve(repo, value('--results') ?? RESULTS),
    fresh: argv.includes('--fresh'),
  }
}

const seconds = (since) => Math.round((performance.now() - since) / 100) / 10
const local = (path) => relative(repo, path).replaceAll('\\', '/')

/** Everything written to the open file `fd`, read from its start. */
function written(fd) {
  const bytes = Buffer.alloc(fstatSync(fd).size)
  for (let at = 0; at < bytes.length;) {
    const read = readSync(fd, bytes, at, bytes.length - at, at)
    if (read === 0) break
    at += read
  }
  return bytes.toString('utf8')
}

/**
 * The results of a run that stopped before the validator's verdict: when it
 * started and stopped, why, and that it did not pass. The release report
 * reads a results file only when it says when its run started (0011).
 */
export function stoppedResults(message, { startedAt, finishedAt }) {
  return { gate: 'validator', startedAt, finishedAt, problems: [message], passed: false }
}

/** The file at `path` as text, or undefined when there is none: read, not checked and then read. */
function readIfThere(path) {
  try {
    return readFileSync(path, 'utf8')
  } catch (error) {
    if (error?.code === 'ENOENT') return undefined
    throw error
  }
}

async function main(argv, startedAt) {
  const started = performance.now()
  const { java, cache, results, fresh } = options(argv)
  const { pin, packages, warnings, verapdf } = readRegisters(repo)
  const wrong = [...pinProblems(pin), ...packageProblems(packages), ...warningProblems(warnings), ...veraPdfProblems(verapdf)]
  if (wrong.length > 0) throw new Error(`the registers do not hold:\n  - ${wrong.join('\n  - ')}`)

  const version = spawnSync(java, ['-version'], { encoding: 'utf8' })
  if (version.error !== undefined) throw new Error(`cannot run ${java}: ${version.error.message}; pass --java <path to java>`)
  const major = javaMajor(`${version.stderr}${version.stdout}`)
  if (major === undefined || major < pin.java)
    throw new Error(`${java} is Java ${String(major)}, and validator ${pin.version} needs ${String(pin.java)} or later`)
  if (major < verapdf.java) throw new Error(`${java} is Java ${String(major)}, and veraPDF ${verapdf.version} needs ${String(verapdf.java)} or later`)

  const where = layout(cache)
  const fetched = []
  if (await fetchVerified({ url: pin.url, path: where.jar(pin), sha256: pin.sha256 })) fetched.push(`validator_cli.jar ${pin.version}`)
  for (const entry of packages) if (await fetchVerified({ url: entry.url, path: where.tgz(entry), sha256: entry.sha256 })) fetched.push(packageKey(entry))
  if (await fetchVerified({ url: verapdf.url, path: where.verapdf(verapdf), sha256: verapdf.sha256 })) fetched.push(`veraPDF ${verapdf.version}`)
  const home = prepareHome(where, packages, pin.version, { fresh })
  console.log(
    `validator: ${pin.version}, ${String(packages.length)} packages and veraPDF ${verapdf.version} checked against their registered SHA-256; fetched ${fetched.length === 0 ? 'nothing' : fetched.join(', ')}`,
  )
  console.log(
    `validator: package cache ${local(where.packages)}: ${String(home.unpacked.length)} unpacked, ${String(home.kept.length)} kept${home.removed.length === 0 ? '' : `, removed ${home.removed.join(', ')}`}`,
  )

  const built = async (path) => {
    if (!existsSync(join(repo, path))) throw new Error(`${path} is missing: run pnpm build first, since the corpus is made by the packages as built`)
    return import(pathToFileURL(join(repo, path)).href)
  }
  const core = await built(HEALTH_CORE)
  // The documents' PDF, rendered by Report's renderer as health-corpus
  // depends on it, once per run, and refused unless it is the registered
  // bytes: what is judged here is what the demo serves.
  const documents = await built(HEALTH_CORPUS)
  const letters = await registeredLetters(documents.renderReferral)
  const entries = buildCorpus({ core, questionnaire: await built(HEALTH_QUESTIONNAIRE), documents, letters, ch: await built(HEALTH_CH) })
  const corpusWrong = corpusProblems(entries)
  if (corpusWrong.length > 0) throw new Error(`the corpus does not hold:\n  - ${corpusWrong.join('\n  - ')}`)
  const work = join(repo, WORK)
  rmSync(work, { recursive: true, force: true })
  mkdirSync(join(work, 'corpus'), { recursive: true })
  for (const entry of entries) writeFileSync(join(work, 'corpus', entry.file), core.writeJson(entry.resource))
  // The PDFs veraPDF judges, decoded from the files just written, as a
  // receiver would decode them, and the control beside them.
  const judged = [
    ...pdfsOf(entries, (file) => readFileSync(join(work, 'corpus', file), 'utf8'), core),
    { ...CONTROL, from: null, place: null, bytes: letters.PDF },
  ]

  const output = join(work, 'outcome.json')
  const consoleFile = join(work, 'console.log')
  const files = entries.map((entry) => join(work, 'corpus', entry.file))
  const definitions = entries.filter((entry) => entry.definition === true).map((entry) => join(work, 'corpus', entry.file))
  // What the results file says of how the validator ran is read from what
  // it ran with, just before it runs: the command line spawned, the JAR's
  // bytes by their hash, and the packages laid out in its package cache --
  // never copied from the registers it was meant to match, which the
  // release report holds it to.
  const args = validatorArguments({ jar: where.jar(pin), home: where.home, files, packages, definitions, output })
  const jarSha256 = await sha256File(where.jar(pin))
  const cached = readdirSync(where.packages)
    .filter((name) => name !== 'packages.ini')
    .sort()
  const log = openSync(consoleFile, 'w+')
  const ran = performance.now()
  const run = spawnSync(java, args, { stdio: ['ignore', log, log] })
  const validatorSeconds = seconds(ran)
  // Read back through the descriptor the validator wrote to, not by its
  // path a second time, so what is judged is what it wrote.
  const said = readConsole(written(log))
  closeSync(log)

  const problems = []
  if (run.error !== undefined) problems.push(`the validator did not run: ${run.error.message}`)
  else if (run.status !== 0) problems.push(`the validator exited ${String(run.status)}; its console is ${local(consoleFile)}`)
  if (said.version !== pin.version) problems.push(`the validator says it is ${String(said.version)}, not ${pin.version}`)
  let verdict = { resources: [], problems: [] }
  const outcome = readIfThere(output)
  if (outcome !== undefined) {
    verdict = judge({
      corpus: entries,
      outcomes: readOutcomes(outcome),
      warnings,
      pinned: pin.version,
      registered: packages.map(packageKey),
      loaded: said.packages,
    })
  } else problems.push(`the validator wrote no ${local(output)}`)
  problems.push(...verdict.problems)

  // veraPDF over the declared PDFs and the control, and the hash of the JAR
  // that ran, measured, never copied from the register it must match.
  const vera = runPdfa({ java, jar: where.verapdf(verapdf), judged, work })
  const veraSha256 = await sha256File(where.verapdf(verapdf))
  let veraReport = null
  try {
    veraReport = readVeraPdf(vera.stdout)
  } catch {
    // judgePdfa says the run left no report; what it wrote is in report.json.
  }
  if (vera.error !== undefined) problems.push(`veraPDF did not run: ${vera.error}`)
  const pdfa = judgePdfa({ judged, letters, report: veraReport, status: vera.status, stderr: vera.stderr, pinned: verapdf.version })
  problems.push(...pdfa.problems)

  const report = {
    gate: 'validator',
    // When this run started and ended: what the release report holds a
    // results file to, so that another run's is never read as this one's.
    startedAt,
    finishedAt: new Date().toISOString(),
    // The pinned version, the SHA-256 of the JAR that ran, measured, and what it said it was.
    validator: { version: pin.version, sha256: jarSha256, reported: said.version, java: said.java ?? null },
    // The options it ran with, from the command line, and the refusals the
    // console printed: its package lookups. A refused fetch of a profile is
    // printed nowhere but in that resource's outcome.
    offline: { ...offlineOf(args), consoleRefusals: said.refused },
    // `registered`: what the gate laid out in the validator's package cache,
    // read from that directory; `loaded`: what the validator said it loaded.
    packages: { registered: cached, loaded: said.packages ?? null },
    corpus: local(join(work, 'corpus')),
    outcome: local(output),
    console: local(consoleFile),
    resources: verdict.resources,
    // veraPDF's run (0019): the pinned version, the JAR's hash measured and
    // the versions its report gave, the Java options and the flavour it ran
    // with, read from its command line, and its verdict on every file.
    pdfa: {
      verapdf: { version: verapdf.version, sha256: veraSha256, reported: veraReport?.versions ?? null },
      options: vera.args.slice(0, vera.args.indexOf('-jar')),
      flavour: vera.args[vera.args.indexOf('--flavour') + 1],
      files: pdfa.rows,
      report: local(join(work, PDFA_WORK, 'report.json')),
      seconds: vera.seconds,
    },
    seconds: { validator: validatorSeconds, total: seconds(started) },
    validatorTimes: said.times ?? null,
    problems,
    passed: problems.length === 0,
  }
  mkdirSync(dirname(results), { recursive: true })
  writeFileSync(results, `${JSON.stringify(report, null, 2)}\n`)

  const accepted = verdict.resources.filter((row) => row.expect === 'accepted').length
  console.log(
    `validator: ${String(verdict.resources.length)} resources judged in ${String(validatorSeconds)} s, ${String(accepted)} to accept and ${String(verdict.resources.length - accepted)} broken to refuse; its console printed ${String(said.refused)} refused requests; results in ${local(results)}`,
  )
  const control = pdfa.rows.find((row) => row.file === CONTROL.file)
  console.log(
    `validator: veraPDF judged ${String(pdfa.rows.length - 1)} PDFs the corpus declares PDF/A and the control in ${String(vera.seconds)} s; the control ${control?.compliant === false ? 'does not comply' : 'was not refused'}`,
  )
  if (problems.length > 0) {
    console.error('Validator gate failed:')
    for (const problem of problems) console.error(`  - ${problem}`)
    return 1
  }
  console.log('validator: every resource and every PDF judged as the corpus expects')
  return 0
}

// `node scripts/validator.mjs [--java <path>] [--cache <dir>] [--results <file>] [--fresh]`
if (process.argv[1]?.replaceAll('\\', '/').endsWith('scripts/validator.mjs')) {
  const argv = process.argv.slice(2)
  const startedAt = new Date().toISOString()
  main(argv, startedAt).then(
    (code) => {
      process.exitCode = code
    },
    (error) => {
      // A run that stopped still leaves results, so that whatever reads
      // them finds a failure and not an absence.
      const { results } = options(argv)
      mkdirSync(dirname(results), { recursive: true })
      writeFileSync(results, `${JSON.stringify(stoppedResults(error.message, { startedAt, finishedAt: new Date().toISOString() }), null, 2)}\n`)
      console.error(`Validator gate failed: ${error.message}`)
      process.exitCode = 1
    },
  )
}
