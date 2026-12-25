/**
 * The install gate's browser host, where it is not a command run in its
 * project (0044): the corpus its program makes, copied in, and its build
 * opened in each browser scripts/browsers.mjs names, where the program must
 * make what it made under Node, byte for byte.
 *
 * The browsers are driven by the Playwright the demo's browser gate drives
 * them with, from the workspace, and never installed in the project: what
 * is on trial is the packages, and a tool beside them could bring what a
 * browser host does not have.
 *
 * The page is served by no server. Every request the browser makes is
 * answered here, from the build's files alone, under a name reserved for
 * no host (RFC 6761's `.invalid`); any other is refused, before it leaves
 * the machine, and fails the run: the packages ask for nothing.
 */
import { copyFileSync, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { browserName, installCommand, LAUNCH_OPTIONS, launchedAs } from './browsers.mjs'
import { mustBeInstalled } from './release/installed.mjs'
import { registeredLetters } from './validator/letter.mjs'

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const demo = join(repo, 'apps', 'demo')

/** Where the page is, for the browser alone; over HTTPS, as a host's page is, so none upgrades the address it asks for. */
const ORIGIN = 'https://packages.invalid'

/** How long the page may take to load, and then its program to end; Playwright's default. */
const WITHIN = 30_000

/**
 * The corpus's own modules, which import each other and nothing else: a
 * module one of them came to import fails the project's build, which finds
 * no such file.
 */
const CORPUS = ['corpus.mjs', 'ch-orf.mjs', 'demo-output.mjs', 'demo-referral.mjs', 'demo-vitals.mjs', 'forms.mjs', 'observations.mjs']

/** The corpus's documents, as health-corpus was built: they import the published packages alone (corpus-documents.test.mjs). */
const DOCUMENTS = ['documents.mjs', 'documents.d.mts']

/**
 * Writes into `dir` what the program makes the corpus of: the corpus's
 * modules, health-corpus's documents entry, and the referral letter's two
 * PDFs, the registered bytes, as base64. All of it imports the packages by
 * name, so in the project each is the tarball's.
 */
export async function writeCorpus(dir) {
  for (const file of CORPUS) copyFileSync(join(repo, 'scripts', 'validator', file), join(dir, file))
  const built = join(repo, 'packages', 'health-corpus', 'dist')
  if (!existsSync(join(built, 'index.mjs'))) throw new Error('packages/health-corpus/dist is not there: run pnpm build first')
  for (const file of DOCUMENTS) copyFileSync(join(built, file), join(dir, file))
  const { renderReferral } = await import(pathToFileURL(join(built, 'index.mjs')).href)
  const letters = await registeredLetters(renderReferral)
  const base64 = Object.fromEntries(Object.entries(letters).map(([profile, pdf]) => [profile, Buffer.from(pdf).toString('base64')]))
  writeFileSync(join(dir, 'letters.json'), `${JSON.stringify(base64, null, 2)}\n`)
}

/** What a line of the program's text is, by the name before its tab. */
const nameOf = (line) => (line === undefined ? 'nothing' : line.slice(0, Math.max(0, line.indexOf('\t'))) || 'a line without a name')

/**
 * How `made`, a browser's text, differs from `expected`, Node's bytes: a
 * sentence, or undefined when it is those bytes. It names the first text
 * that is another and where, never what either says.
 */
export function difference(expected, made) {
  if (expected.length === 0) return 'Node made nothing, so there is nothing to compare'
  const bytes = Buffer.from(made, 'utf8')
  if (bytes.equals(expected)) return undefined
  const [theirs, ours] = [expected.toString('utf8').split('\n'), made.split('\n')]
  const at = theirs.findIndex((line, index) => line !== ours[index])
  const sizes = `${String(bytes.length)} bytes in ${String(ours.length)} text(s), where Node made ${String(expected.length)} in ${String(theirs.length)}`
  if (at === -1) return `it made ${sizes}, the first beyond Node's last being ${nameOf(ours[theirs.length])}`
  const [node, here] = [theirs[at], ours[at] ?? '']
  let from = 0
  while (from < node.length && node[from] === here[from]) from += 1
  return `it made ${sizes}; the first that differs is ${nameOf(node)}, from character ${String(from)}`
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' }

/** The file of the build at `dist` that `url` asks for, or undefined where it asks for anything else. */
export function fileFor(dist, url) {
  const { origin, pathname } = new URL(url)
  if (origin !== ORIGIN) return undefined
  const file = join(dist, pathname === '/' ? 'index.html' : decodeURIComponent(pathname))
  return file.startsWith(dist + sep) && existsSync(file) && statSync(file).isFile() ? file : undefined
}

/** What `work` answers, or a throw saying `what` when it has not within WITHIN: Playwright bounds a page's load, and no program it evaluates. */
async function within(work, what) {
  let timer
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${what} within ${String(WITHIN / 1000)} s`)), WITHIN)
  })
  try {
    return await Promise.race([work, late])
  } finally {
    clearTimeout(timer)
  }
}

/**
 * What the page of the build at `dist` made in `context`, and everything it
 * did wrong on the way, a sentence each: what it threw, logged as an error,
 * or asked for beyond the build, and that it made nothing.
 */
async function madeIn(context, dist) {
  const wrong = []
  context.setDefaultTimeout(WITHIN)
  await context.route('**/*', (route) => {
    const url = route.request().url()
    const file = fileFor(dist, url)
    if (file !== undefined) return route.fulfill({ status: 200, contentType: TYPES[extname(file)] ?? 'application/octet-stream', body: readFileSync(file) })
    wrong.push(`it asked for ${url}, which is not of its build`)
    return route.abort()
  })
  const page = await context.newPage()
  page.on('pageerror', (error) => wrong.push(`it threw ${String(error.message)}`))
  page.on('console', (message) => {
    if (message.type() === 'error') wrong.push(`it logged ${message.text()}`)
  })
  try {
    await page.goto(`${ORIGIN}/`)
    // Playwright waits for the promise page.ts leaves.
    const made = await within(
      page.evaluate(() => globalThis.made),
      'its program did not end',
    )
    if (typeof made === 'string') return { made, wrong }
    wrong.push('its program did not run')
  } catch (error) {
    wrong.push(`it failed: ${String(error.message)}`)
  }
  return { made: undefined, wrong }
}

/**
 * Opens the build at `dist` in `browser` and holds what its program made to
 * `expected`, the bytes of made.txt. Answers `{ said, launched, playwright }`
 * -- the browser it launched, which the release report holds to
 * Playwright's pin -- or throws, naming the browser, with everything the
 * page did wrong.
 */
export async function runInBrowser(browser, dist, expected) {
  const name = browserName(browser)
  const playwright = createRequire(join(demo, 'package.json'))('playwright')
  let instance
  try {
    instance = await playwright[browser].launch(LAUNCH_OPTIONS)
  } catch (error) {
    throw new Error(`${name} did not launch; \`${installCommand(browser)}\` downloads it:\n${String(error.message).slice(0, 2000)}`, { cause: error })
  }
  try {
    const launched = launchedAs(instance, LAUNCH_OPTIONS)
    const { made, wrong } = await madeIn(await instance.newContext(), dist)
    const other = made === undefined ? undefined : difference(expected, made)
    if (other !== undefined) wrong.push(other)
    if (wrong.length > 0)
      throw new Error(`the page in ${name} ${launched.version} is not what it is under Node:\n${[...new Set(wrong)].map((line) => `  - ${line}`).join('\n')}`)
    const texts = expected.toString('utf8').split('\n').length
    return {
      said: `ok: ${name} ${launched.version} made the same ${String(texts)} texts, the same ${String(expected.length)} bytes`,
      launched,
      playwright: mustBeInstalled(demo, 'playwright').version,
    }
  } finally {
    await instance.close()
  }
}
