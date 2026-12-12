// veraPDF in the validator gate (0019): every PDF a corpus Bundle carries
// and the corpus declares PDF/A, decoded from the file the gate wrote, is
// judged by veraPDF at the release docs/release/verapdf.json pins, with
// the flavour the declaration names forced and never detected; beside them
// a control, the plain letter judged as PDF/A-2b, which must not comply.
// Held by scripts/validator/pdfa.test.mjs on reports of the shape a run
// wrote, and by the release report on the run's own results.
//
// What veraPDF 1.30.3 writes with `--format json`, measured on 12 December
// 2026 on the letter's two renders (Zulu 17.0.4, Windows 11): one JSON
// document on stdout and nothing on stderr. `report.buildInformation.
// releaseDetails` names each part's version -- core, validation-model,
// apps; `report.jobs` holds one job per file, naming it by its absolute
// path however it was given, each with one validation result per profile:
// its name, how the job ended, whether the file complies, and its failed
// rules by clause and test number; `report.batchSummary` counts the jobs,
// and those that failed to parse, were encrypted, threw or ran out of
// memory. It exits 1 when a file does not comply, which the control never
// does.
//
// Written here. formancy.ai-report's own veraPDF gate,
// scripts/e-invoice/verapdf.mjs and java.mjs (formancy.ai-report 0031,
// 0057), was read first, and the Java options below are the same system
// properties its java.mjs sets, measured again here; the reading of the
// report, the judgement and their words are this repository's.

import { closeSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'

/** The PDF/A profiles the gate judges, each with the flavour veraPDF is forced to: health-document's proved profiles but plain PDF. */
export const FLAVOURS = Object.freeze({ 'PDF/A-2b': '2b' })

/** The profile veraPDF validates each flavour against, as 1.30.3 named it on every job of `--flavour 2b`, 12 December 2026. */
export const PROFILE_NAMES = Object.freeze({ '2b': 'PDF/A-2b validation profile' })

/**
 * The Java options veraPDF runs with: the HTTP and HTTPS proxies a port of
 * 127.0.0.1 nothing listens on, the system's proxies never read, and the
 * files' text read as UTF-8 on every machine. Measured on 12 December 2026
 * with Zulu 17.0.4 on Windows 11, on the letter's two renders and again on
 * the three files the gate writes, three runs each way: with these options
 * and without them veraPDF exited 1, wrote nothing on stderr and said the
 * same of every file, rule for rule, in 2.6 to 2.8 s with them and 2.7 to
 * 2.9 s without. So the verdict needs no network, and a request by Java's
 * own HTTP or HTTPS client, which honours these properties, would fail
 * rather than be answered. They do not reach a raw socket, SOCKS, FTP or a
 * host Java's default `http.nonProxyHosts` exempts, localhost among them.
 */
export const JVM_OPTIONS = Object.freeze([
  '-Dhttp.proxyHost=127.0.0.1',
  '-Dhttp.proxyPort=9',
  '-Dhttps.proxyHost=127.0.0.1',
  '-Dhttps.proxyPort=9',
  '-Djava.net.useSystemProxies=false',
  '-Dfile.encoding=UTF-8',
])

/** The plain letter, judged as PDF/A-2b: the gate is watched failing on every run, since a veraPDF that passes it passes anything. */
export const CONTROL = Object.freeze({ file: 'control-plain-letter.pdf', declares: 'PDF/A-2b' })

/** What the gate writes for veraPDF under its work directory, and the names of its report and its stderr there. */
export const PDFA_WORK = 'pdfa'
const REPORT = 'report.json'
const LOG = 'verapdf.log'

/**
 * The PDF each corpus entry that declares a PDF/A carries, decoded from
 * the JSON the gate wrote of it -- `read(file)` gives that text -- by
 * health-core's `readJson` and `fromBase64Binary`: the attachment's `data`
 * of its one DocumentReference of a PDF, or the `data` of the Binary that
 * attachment's `url` names. `[{ file, from, place, declares, bytes }]`,
 * `file` the entry's name with `.pdf` for `.json`. A declared entry that
 * carries no such PDF throws, naming the entry.
 */
export function pdfsOf(entries, read, { readJson, fromBase64Binary }) {
  return entries
    .filter((entry) => entry.declares !== undefined)
    .map((entry) => {
      const stop = (what) => {
        throw new Error(`${entry.file} declares ${entry.declares}, and ${what}`)
      }
      const resources = (readJson(read(entry.file)).entry ?? []).map((each) => ({ fullUrl: each.fullUrl, resource: each.resource }))
      const references = resources.filter(
        ({ resource }) => resource?.resourceType === 'DocumentReference' && resource.content?.[0]?.attachment?.contentType === 'application/pdf',
      )
      if (references.length !== 1) stop('carries no one DocumentReference of a PDF')
      const attachment = references[0].resource.content[0].attachment
      let place = 'data'
      let data = attachment.data
      if (data === undefined) {
        place = 'binary'
        const binary = resources.find(({ fullUrl, resource }) => fullUrl === attachment.url && resource?.resourceType === 'Binary')
        if (binary === undefined) stop('its DocumentReference names a Binary it does not carry')
        data = binary.resource.data
      }
      const from = entry.file
      return { file: from.replace(/\.json$/, '.pdf'), from, place, declares: entry.declares, bytes: fromBase64Binary(data, `${from} ${place}`) }
    })
}

/**
 * veraPDF's command line for every file at once, all of it but `java`
 * itself: `flavour` forced, a JSON report. A flavour the gate holds no
 * profile for throws, so that no run is left to detect one.
 */
export function veraPdfArguments({ jar, files, flavour }) {
  const judged = Object.values(FLAVOURS)
  if (!judged.includes(flavour)) throw new Error(`the gate holds no profile for the flavour ${String(flavour)}, only for ${judged.join(', ')}`)
  return [...JVM_OPTIONS, '-jar', jar, '--flavour', flavour, '--format', 'json', ...files]
}

/**
 * The name the gate gave a file, from the one veraPDF reports: veraPDF
 * resolves it to an absolute path in the platform's own separators, and
 * the gate wrote every file straight under its directory.
 */
function givenName(reported) {
  const path = String(reported)
  return path.slice(Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\')) + 1)
}

/**
 * A rule veraPDF failed, as ISO 19005 numbers it: its clause and its test,
 * `6.2.4.3-2`. veraPDF lists a result's rules in no fixed order, so the
 * keys are sorted.
 */
function failedRules(summaries) {
  const keys = []
  for (const rule of summaries ?? []) if (rule.status === 'failed') keys.push(`${String(rule.clause)}-${String(rule.testNumber)}`)
  return keys.sort()
}

/**
 * veraPDF's report, read: `{ versions: [{ id, version }], jobs: [{ file,
 * results: [{ profile, end, compliant, passed, failed }] }], batch }` --
 * the release of each part, a job per file by the name the gate gave it,
 * each result's profile, how its job ended, its verdict, the number of
 * rules it passed and the rules it failed, and the batch's counts.
 * Anything that is not such a report throws.
 */
export function readVeraPdf(stdout) {
  const parsed = JSON.parse(stdout)
  const report = typeof parsed === 'object' && parsed !== null ? parsed.report : undefined
  if (typeof report !== 'object' || report === null || !Array.isArray(report.jobs)) throw new Error('veraPDF’s output holds no report of its jobs')
  const versions = []
  for (const part of report.buildInformation?.releaseDetails ?? []) versions.push({ id: part.id, version: part.version })
  const jobs = []
  for (const job of report.jobs) {
    const results = []
    for (const result of job.validationResult ?? [])
      results.push({
        profile: result.profileName,
        end: result.jobEndStatus,
        compliant: result.compliant,
        passed: result.details?.passedRules,
        failed: failedRules(result.details?.ruleSummaries),
      })
    jobs.push({ file: givenName(job.itemDetails?.name), results })
  }
  return { versions, jobs, batch: report.batchSummary ?? {} }
}

/** The batch counts that end a job without a verdict. */
const BATCH_FAILURES = ['outOfMemory', 'veraExceptions', 'failedEncryptedJobs', 'failedParsingJobs']

/** What is wrong with the run as a whole, as sentences: its exit, its stderr, its versions, its batch and its jobs against the files given. */
function runProblems({ judged, report, status, stderr, pinned }) {
  const problems = []
  if (status !== 1) problems.push(`veraPDF ${status === null ? 'did not exit' : `exited ${String(status)}`}, where the control fails and it exits 1`)
  for (const line of String(stderr).split(/\r?\n/))
    if (line.trim() !== '') problems.push(`veraPDF printed on stderr, which it left empty on the runs 0019 measured: ${line}`)
  if (report === null) return [...problems, 'veraPDF wrote no report the gate could read']
  if (report.versions.length === 0) problems.push('veraPDF’s report gives the release of none of its parts')
  for (const part of report.versions)
    if (part.version !== pinned) problems.push(`veraPDF ran ${String(part.id)} ${String(part.version)}, where docs/release/verapdf.json pins ${pinned}`)
  for (const count of BATCH_FAILURES)
    if (report.batch[count] !== undefined && report.batch[count] !== 0) problems.push(`veraPDF’s batch counts ${String(report.batch[count])} ${count}`)
  const given = new Set(judged.map((each) => each.file))
  for (const each of judged) {
    const times = report.jobs.filter((job) => job.file === each.file).length
    if (times !== 1) problems.push(`veraPDF judged ${each.file} ${String(times)} times, where the gate gave it once`)
  }
  for (const job of report.jobs) if (!given.has(job.file)) problems.push(`veraPDF judged ${String(job.file)}, which the gate did not give it`)
  return problems
}

/** The one result of `profile` a file's one job holds, with what is wrong with how it ended; `undefined` when the run left none to read. */
function resultOf(report, file, profile, problems) {
  const jobs = report?.jobs.filter((job) => job.file === file) ?? []
  if (jobs.length !== 1) return undefined
  const results = jobs[0].results.filter((result) => result.profile === profile)
  if (results.length !== 1) {
    problems.push(`veraPDF’s job of ${file} has no one result of the ${profile}`)
    return undefined
  }
  if (results[0].end !== 'normal') problems.push(`veraPDF’s job of ${file} ended ${String(results[0].end)}, not normal`)
  return results[0]
}

/** Whether two byte arrays hold the same bytes. */
const same = (left, right) => Buffer.from(left.buffer, left.byteOffset, left.byteLength).equals(Buffer.from(right.buffer, right.byteOffset, right.byteLength))

/**
 * The gate's verdict on one veraPDF run: `{ rows, problems }`. `judged`
 * is what `pdfsOf` found and the control; `letters` the registered
 * renders, `{ PDF, 'PDF/A-2b' }`; `report` what `readVeraPdf` read, or
 * null where it threw; `status` and `stderr` veraPDF's; `pinned` the
 * register's version. A row is `{ file, from, place, declares, profile,
 * expect, compliant, passed, failed }`, `profile`, `compliant`, `passed`
 * and `failed` as veraPDF reported them, null where it reported none, so
 * that the release report holds what veraPDF said; a problem names a file
 * and a rule, never a byte of it.
 */
export function judgePdfa({ judged, letters, report, status, stderr, pinned }) {
  const problems = runProblems({ judged, report, status, stderr, pinned })
  if (!judged.some((each) => each.file !== CONTROL.file)) problems.push('the corpus declares no PDF PDF/A, so veraPDF judged the control alone')
  const rows = judged.map(({ bytes, ...each }) => {
    const control = each.file === CONTROL.file
    const flavour = FLAVOURS[each.declares]
    const result = resultOf(report, each.file, PROFILE_NAMES[flavour], problems)
    const failed = result?.failed ?? []
    if (control) {
      if (!same(bytes, letters.PDF)) problems.push(`${each.file} is not the plain letter docs/release/letter.json registers`)
      if (result?.compliant === true)
        problems.push(`${each.file}, the plain letter judged as ${each.declares}, complies, so this veraPDF would pass a PDF that is not PDF/A`)
    } else {
      const named = `${each.file}, from ${String(each.from)},`
      if (!same(bytes, letters[each.declares])) problems.push(`${named} is not the ${each.declares} letter docs/release/letter.json registers`)
      if (result !== undefined && (result.compliant !== true || failed.length > 0))
        problems.push(
          `${named} is declared ${each.declares} and veraPDF found it ${result.compliant === true ? 'compliant' : 'not compliant'}, failing ${failed.join(', ')}`,
        )
      else if (result !== undefined && !(Number.isInteger(result.passed) && result.passed > 0))
        problems.push(`${named} is declared ${each.declares} and veraPDF passed none of its rules, which is no verdict on it`)
    }
    return {
      ...each,
      profile: result?.profile ?? null,
      expect: control ? 'non-compliant' : 'compliant',
      compliant: result?.compliant ?? null,
      passed: result?.passed ?? null,
      failed,
    }
  })
  return { rows, problems }
}

/**
 * veraPDF, run once over `judged`: each PDF written by its name under
 * `work`'s pdfa/ directory, which is emptied first, veraPDF run there with
 * the files' one flavour, and its stdout and stderr written beside them as
 * report.json and verapdf.log. Returns `{ status, stdout, stderr, args,
 * seconds, error }`, `error` the message of a spawn that failed.
 */
export function runPdfa({ java, jar, judged, work }) {
  const flavours = [...new Set(judged.map((each) => FLAVOURS[each.declares]))]
  if (flavours.length !== 1) throw new Error(`veraPDF is run with one flavour, where the files declare ${String(flavours.length)}`)
  const dir = join(work, PDFA_WORK)
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  for (const each of judged) writeFileSync(join(dir, each.file), each.bytes)
  const args = veraPdfArguments({ jar, files: judged.map((each) => each.file), flavour: flavours[0] })
  // Written straight to files, and read back from them: no bound on what a
  // pipe would buffer, and what is judged is what veraPDF wrote.
  const out = openSync(join(dir, REPORT), 'w')
  const log = openSync(join(dir, LOG), 'w')
  const started = performance.now()
  const run = spawnSync(java, args, { cwd: dir, stdio: ['ignore', out, log] })
  const seconds = Math.round((performance.now() - started) / 100) / 10
  closeSync(out)
  closeSync(log)
  return {
    status: run.status,
    stdout: readFileSync(join(dir, REPORT), 'utf8'),
    stderr: readFileSync(join(dir, LOG), 'utf8'),
    args,
    seconds,
    error: run.error?.message,
  }
}
