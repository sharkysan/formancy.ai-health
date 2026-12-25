// The registers a conformance claim rests on (0005, 0019), read and held to
// their shape: docs/release/validator.json, the validator the gate runs,
// docs/release/ig-packages.json, every FHIR package it loads, and
// docs/release/verapdf.json, the PDF/A validator it runs on the corpus's
// PDFs. What each field means is in each file's `$comment`; what holds them is
// scripts/validator/registers.test.mjs, against the downloaded files where
// they are present, and the validator job, which runs nothing a register
// does not name and refuses a run that loaded anything else.

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spdxAllows } from '../dependency-licences.mjs'

const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..')

export const VALIDATOR_PIN = 'docs/release/validator.json'
export const IG_PACKAGES = 'docs/release/ig-packages.json'
export const WARNINGS = 'scripts/validator/warnings.json'
export const VERAPDF_PIN = 'docs/release/verapdf.json'

/** A released version and nothing else: no range, no tag, no `current`. */
const EXACT = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/
const SHA256 = /^[0-9a-f]{64}$/
const PACKAGE_ID = /^[a-z0-9][a-z0-9-]*(\.[a-z0-9-]+)+$/
const LOADED_AS = ['core', 'ig', 'dependency']

const readJson = (root, file) => JSON.parse(readFileSync(join(root, file), 'utf8'))

/** `id#version`, as the validator and its package cache name a package. */
export const packageKey = (entry) => `${entry.id}#${entry.version}`

/**
 * Licences the dependency policy refuses, admitted for one register entry
 * each, by id and exact version, by the decision that read them. The gate
 * downloads such a package in CI and no package of this product carries
 * it, so its terms are the gate's to meet, not a consumer's; a version
 * moved is a licence to read again. `dependency-licences.mjs`'s policy for
 * what a consumer installs is not changed by this.
 *
 * - `ihe.formatcode.fhir#1.4.0`, CC-BY-4.0, IHE's formatCode code system,
 *   value set and guide, which CH Term 3.3.0 declares and without which
 *   the validator cannot load CH Core 6.0.0 (0009).
 * - `org.verapdf.apps:cli#1.30.3`, GPL-3.0-or-later OR MPL-2.0, veraPDF's
 *   command line, which judges the corpus's PDFs as PDF/A (0019).
 */
export const ADMITTED_LICENCES = new Map([
  ['ihe.formatcode.fhir#1.4.0', 'CC-BY-4.0'],
  ['org.verapdf.apps:cli#1.30.3', 'GPL-3.0-or-later OR MPL-2.0'],
])

/** Whether a register entry's licence is one the policy allows, or the one a decision admits for that entry. */
const licenceAdmitted = (entry) =>
  typeof entry?.licence === 'string' && (spdxAllows(entry.licence) || ADMITTED_LICENCES.get(packageKey(entry)) === entry.licence)

/** The four registers, parsed: `{ pin, packages, warnings, verapdf }`. */
export function readRegisters(root = repo) {
  return {
    pin: readJson(root, VALIDATOR_PIN),
    packages: readJson(root, IG_PACKAGES).packages,
    warnings: readJson(root, WARNINGS).warnings,
    verapdf: readJson(root, VERAPDF_PIN),
  }
}

/** What is wrong with the validator's pin, as sentences. */
export function pinProblems(pin) {
  const problems = []
  if (typeof pin?.version !== 'string' || !EXACT.test(pin.version)) problems.push(`${VALIDATOR_PIN}: version is not an exact release`)
  else if (pin.url !== `https://github.com/hapifhir/org.hl7.fhir.core/releases/download/${pin.version}/validator_cli.jar`)
    problems.push(`${VALIDATOR_PIN}: url is not the validator_cli.jar asset of release ${pin.version} of hapifhir/org.hl7.fhir.core`)
  if (typeof pin?.released !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(pin.released)) problems.push(`${VALIDATOR_PIN}: released is not a date`)
  if (typeof pin?.sha256 !== 'string' || !SHA256.test(pin.sha256)) problems.push(`${VALIDATOR_PIN}: sha256 is not 64 lowercase hex digits`)
  if (!Number.isSafeInteger(pin?.bytes) || pin.bytes <= 0) problems.push(`${VALIDATOR_PIN}: bytes is not a size`)
  if (!Number.isSafeInteger(pin?.java) || pin.java < 8) problems.push(`${VALIDATOR_PIN}: java is not a Java major version`)
  if (typeof pin?.licence !== 'string' || !spdxAllows(pin.licence)) problems.push(`${VALIDATOR_PIN}: licence is not one dependency-licences.mjs allows`)
  return problems
}

/** Whether exact release `version` comes before `floor`, by major, minor and patch. */
function below(version, floor) {
  const parts = (text) => text.split('-')[0].split('.').map(Number)
  const [have, need] = [parts(version), parts(floor)]
  for (let index = 0; index < 3; index += 1) if (have[index] !== need[index]) return have[index] < need[index]
  return false
}

/**
 * What is wrong with veraPDF's pin, as sentences: an id other than its
 * command line, an inexact version or one below the floor its advisories
 * set, an address that is not Maven Central's JAR of that version, a hash,
 * size, date or Java that is none, and a licence neither the policy allows
 * nor a decision admits for that release.
 */
export function veraPdfProblems(pin) {
  const problems = []
  const say = (what) => problems.push(`${VERAPDF_PIN}: ${what}`)
  if (pin?.id !== 'org.verapdf.apps:cli') say("id is not org.verapdf.apps:cli, veraPDF's command line")
  const floor = pin?.floor
  const floored =
    typeof floor?.version === 'string' &&
    EXACT.test(floor.version) &&
    Array.isArray(floor.advisories) &&
    floor.advisories.length > 0 &&
    floor.advisories.every((advisory) => typeof advisory === 'string' && advisory !== '')
  if (!floored) say('floor is not a version and the advisories that set it')
  if (typeof pin?.version !== 'string' || !EXACT.test(pin.version)) say('version is not an exact release')
  else {
    if (floored && below(pin.version, floor.version)) say(`version ${pin.version} is below the floor, ${floor.version}, which the advisories it names set`)
    if (pin.url !== `https://repo1.maven.org/maven2/org/verapdf/apps/cli/${pin.version}/cli-${pin.version}.jar`)
      say(`url is not Maven Central's cli JAR of ${String(pin.id)} ${pin.version}`)
  }
  if (typeof pin?.released !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(pin.released)) say('released is not a date')
  if (typeof pin?.sha256 !== 'string' || !SHA256.test(pin.sha256)) say('sha256 is not 64 lowercase hex digits')
  if (!Number.isSafeInteger(pin?.bytes) || pin.bytes <= 0) say('bytes is not a size')
  if (!Number.isSafeInteger(pin?.java) || pin.java < 8) say('java is not a Java major version')
  if (!licenceAdmitted(pin)) say(`licence is not one dependency-licences.mjs allows, nor one a decision admits for ${packageKey(pin ?? {})}`)
  return problems
}

/**
 * What is wrong with the package register, as sentences: a field missing
 * or malformed, a package twice, an address that is not packages.fhir.org's
 * for that exact version, a licence the dependency policy would refuse and
 * no decision admits for that package, a
 * `declaredBy` naming a package the register does not hold, a prerelease
 * the gate asks for or no registered package declares, and anything but
 * exactly one `core`.
 */
export function packageProblems(packages) {
  if (!Array.isArray(packages) || packages.length === 0) return [`${IG_PACKAGES}: packages is not a list of packages`]
  const problems = []
  const keys = new Set()
  for (const entry of packages) {
    const key = packageKey(entry ?? {})
    const say = (what) => problems.push(`${IG_PACKAGES}: ${key}: ${what}`)
    if (typeof entry?.id !== 'string' || !PACKAGE_ID.test(entry.id)) say('id is not a package id')
    if (typeof entry?.version !== 'string' || !EXACT.test(entry.version)) say('version is not an exact release')
    if (keys.has(key)) say('registered twice')
    keys.add(key)
    if (!LOADED_AS.includes(entry?.loadedAs)) say(`loadedAs is not one of ${LOADED_AS.join(', ')}`)
    if (!Array.isArray(entry?.declaredBy) || entry.declaredBy.some((by) => typeof by !== 'string')) say('declaredBy is not a list of id#version')
    else if (entry.loadedAs === 'dependency' && entry.declaredBy.length === 0 && (typeof entry.note !== 'string' || entry.note === ''))
      say('no registered package declares it, and no note says why the validator loads it')
    // A ballot, or any other prerelease, is never chosen: one is registered
    // only because a registered package declares it (docs/release/README.md).
    if (typeof entry?.version === 'string' && entry.version.includes('-')) {
      if (entry.loadedAs !== 'dependency') say('a prerelease, which the gate never asks for')
      else if (!Array.isArray(entry.declaredBy) || entry.declaredBy.length === 0) say('a prerelease that no registered package declares')
    }
    if (typeof entry?.canonical !== 'string' || !/^https?:\/\/\S+$/.test(entry.canonical)) say('canonical is not an http(s) URL')
    // Everybody who runs the gate downloads these; a licence the dependency
    // policy refuses is a decision record's to admit, not a field's.
    if (!licenceAdmitted(entry)) say('licence is not one dependency-licences.mjs allows')
    if (entry?.url !== `https://packages.fhir.org/${String(entry?.id)}/${String(entry?.version)}`) say('url is not packages.fhir.org’s for this exact version')
    if (typeof entry?.sha256 !== 'string' || !SHA256.test(entry.sha256)) say('sha256 is not 64 lowercase hex digits')
    if (!Number.isSafeInteger(entry?.bytes) || entry.bytes <= 0) say('bytes is not a size')
  }
  for (const entry of packages)
    for (const by of Array.isArray(entry?.declaredBy) ? entry.declaredBy : [])
      if (!keys.has(by)) problems.push(`${IG_PACKAGES}: ${packageKey(entry)}: declaredBy names ${by}, which is not registered`)
  const cores = packages.filter((entry) => entry?.loadedAs === 'core')
  if (cores.length !== 1) problems.push(`${IG_PACKAGES}: ${String(cores.length)} packages are loadedAs core, where FHIR is one`)
  return problems
}

/**
 * What a warning is registered by, of an entry and of an issue alike: its
 * message id, or, where the validator gives none, its issue type and its
 * very words, which are all that tells it from another (0046).
 */
export const warningName = ({ id, code, text }) => id ?? `code:${String(code)}: ${String(text)}`

const said = (value) => typeof value === 'string' && value.trim() !== ''

/**
 * What is wrong with the warnings register: an entry without a name or a
 * reason, one named twice, files that are no list of names, or one without
 * a message id that is accepted everywhere.
 */
export function warningProblems(warnings) {
  if (!Array.isArray(warnings)) return [`${WARNINGS}: warnings is not a list`]
  const problems = []
  const names = new Set()
  for (const warning of warnings) {
    const { id, code, text, reason, files } = warning ?? {}
    if (id === undefined ? !said(code) || !said(text) : !said(id)) {
      problems.push(`${WARNINGS}: an entry names no message id, nor an issue type and its text`)
      continue
    }
    const name = warningName(warning)
    if (names.has(name)) problems.push(`${WARNINGS}: ${name} is registered twice`)
    names.add(name)
    if (!said(reason)) problems.push(`${WARNINGS}: ${name} gives no reason it is accepted`)
    if (id !== undefined && (code !== undefined || text !== undefined))
      problems.push(`${WARNINGS}: ${name} has a message id, and an issue type or a text beside it that nothing reads`)
    if (id === undefined && files === undefined) problems.push(`${WARNINGS}: ${name} has no message id and names no files it is accepted in`)
    if (files !== undefined && !(Array.isArray(files) && files.length > 0 && files.every(said) && new Set(files).size === files.length))
      problems.push(`${WARNINGS}: ${name} names files that are no list of file names, each once`)
  }
  return problems
}
