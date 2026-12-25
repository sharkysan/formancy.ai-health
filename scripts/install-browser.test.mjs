import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import ts from 'typescript'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { BROWSERS, browserName } from './browsers.mjs'
import { difference, fileFor } from './install-browser.mjs'
import config from './install-fixture/browser/vite.config.mjs'
import { BROWSER_COMPILER_OPTIONS, HOSTS } from './install-hosts.mjs'
import { publishedPackages } from './release-report/collect.mjs'
import { mustBeInstalled } from './release/installed.mjs'

/**
 * The install gate's browser host (0044), as far as it can be held without
 * a browser: what its project is given, what its build refuses, how two
 * texts are compared, and what its page is served. The gate itself, in the
 * `install` job, runs the packed packages in the browsers.
 */
const repo = join(dirname(fileURLToPath(import.meta.url)), '..')
const demo = join(repo, 'apps', 'demo')

let scratch
beforeAll(() => {
  scratch = mkdtempSync(join(tmpdir(), 'formancy-health-browser-host-'))
})
afterAll(() => {
  rmSync(scratch, { recursive: true, force: true })
})

describe('the browser host', () => {
  const host = HOSTS.browser

  // With Node's types in the project, or a type library that is not a
  // page's, a declaration that names a `Buffer` would resolve here and fail
  // in every browser host; with skipLibCheck on, nothing would read it.
  test('is checked against the DOM’s types and none of Node’s, the declarations included', () => {
    expect(host.tsconfig.compilerOptions).toBe(BROWSER_COMPILER_OPTIONS)
    expect(BROWSER_COMPILER_OPTIONS).toMatchObject({ skipLibCheck: false, strict: true, types: [], lib: ['ES2023', 'DOM', 'DOM.Iterable'] })
    expect(Object.keys(host.tools)).not.toContain('@types/node')
  })

  // A package installed beside the tarballs would resolve for a package
  // that never declared it. The bundler is the demo's, at the one version
  // the lockfile installed: a range would let npm take a newer one, and
  // the gate would pass or fail by the day.
  test('holds the tarballs alone, and the Vite the demo is built with, exactly', () => {
    expect(host.with).toEqual({})
    expect(host.tools.vite).toBe(mustBeInstalled(demo, 'vite').version)
    expect(host.tools.vite).toMatch(/^\d+\.\d+\.\d+$/)
  })

  // A browser of BROWSERS with no step is one the packages are claimed for
  // and never ran in; and the page is held to what Node made, so Node
  // makes it first.
  test('runs under Node, is bundled, and then runs in every browser the gates run in', () => {
    expect(host.steps.map((step) => step.name)).toEqual(['type-check', 'run', 'bundle', ...BROWSERS.map((browser) => `run in ${browserName(browser)}`)])
    expect(host.steps.flatMap((step) => step.browser ?? [])).toEqual([...BROWSERS])
  })
})

describe('the browser host’s build', () => {
  let build
  beforeAll(async () => {
    ;({ build } = await import(pathToFileURL(createRequire(join(demo, 'package.json')).resolve('vite')).href))
  })

  /** Builds a page whose dependency holds `code`, under the fixture's config or `given`; answers the code it wrote. */
  async function bundled(name, code, given = config) {
    const root = join(scratch, name)
    mkdirSync(join(root, 'node_modules', 'dependency'), { recursive: true })
    writeFileSync(join(root, 'index.html'), '<!doctype html><script type="module" src="./page.js"></script>')
    writeFileSync(join(root, 'page.js'), "import { used } from 'dependency'\nglobalThis.made = used()\n")
    writeFileSync(
      join(root, 'node_modules', 'dependency', 'package.json'),
      JSON.stringify({ name: 'dependency', version: '1.0.0', main: 'index.js', type: code.startsWith('exports.') ? 'commonjs' : 'module' }),
    )
    writeFileSync(join(root, 'node_modules', 'dependency', 'index.js'), code)
    const { output } = await build({ ...given, root, configFile: false, logLevel: 'silent', build: { ...given.build, write: false } })
    return output.map((chunk) => chunk.code ?? '').join('\n')
  }

  /** Each way a package can reach for a Node built-in; the last where nothing calls it. */
  const REACHING = {
    'by name': "import { createHash } from 'node:crypto'\nexport const used = () => createHash('sha1')\n",
    whole: "import * as crypto from 'crypto'\nexport const used = () => crypto\n",
    'for its effect': "import 'node:fs'\nexport const used = () => 1\n",
    'from CommonJS': "exports.used = () => require('fs').existsSync\n",
    'where nothing calls it':
      "const unused = async () => (await import('node:fs')).existsSync('x')\nexport const used = () => (globalThis.never ? unused() : 1)\n",
  }

  // Vite puts an empty module in a built-in's place and succeeds, so a
  // package that needs Node would be found only where the page came to use
  // it. Every way of reaching for one stops the build, naming the built-in
  // and the package's file. This config first refused what Vite warned of,
  // which Vite does only in production: under vitest's NODE_ENV every case
  // here built, and nothing was refused.
  test.each(Object.entries(REACHING))('refuses a dependency that imports a Node built-in %s', async (name, code) => {
    await expect(bundled(`refused ${name}`, code)).rejects.toThrow(/dependency[\\/]index\.js imports (?:node:)?(?:crypto|fs), which is Node's/)
  })

  // A guard on the guard: under Vite's own defaults the same dependency
  // builds, so what refuses it above is this config, and a Vite that came
  // to refuse one itself says here that the config is no longer needed.
  test('is what refuses it: under Vite’s defaults the same dependency builds', async () => {
    await expect(bundled('allowed', REACHING['by name'], {})).resolves.toContain('made')
  })

  // Vite writes `{}` for `process.env`, so a package that read an
  // environment variable would read nothing, quietly. Left as written, the
  // page throws where it is reached.
  test('leaves process.env as a package wrote it, where Vite’s defaults hide it', async () => {
    const reading = 'export const used = () => process.env.FORMANCY\n'
    expect(await bundled('environment', reading)).toContain('process.env.FORMANCY')
    expect(await bundled('environment hidden', reading, {})).not.toContain('process.env')
  })
})

describe('difference', () => {
  const node = Buffer.from('questionnaire.json\t{"value":0.10}\nbundle.json\t{"title":"Grösse"}')

  test('finds none between the same bytes', () => {
    expect(difference(node, node.toString('utf8'))).toBeUndefined()
  })

  // Two texts that are both nothing are equal: a program that made nothing
  // under Node would then pass in every browser.
  test('refuses to compare with nothing', () => {
    expect(difference(Buffer.alloc(0), '')).toBe('Node made nothing, so there is nothing to compare')
  })

  // What a browser made otherwise is found by its name and where, and the
  // sentence, which goes into a log and the release report, holds none of
  // what either made.
  test('names the first text that is another and where, and says nothing of what is in it', () => {
    const lost = difference(node, 'questionnaire.json\t{"value":0.1}\nbundle.json\t{"title":"Grösse"}')
    expect(lost).toBe('it made 64 bytes in 2 text(s), where Node made 65 in 2; the first that differs is questionnaire.json, from character 31')
    expect(difference(node, 'questionnaire.json\t{"value":0.10}')).toBe(
      'it made 33 bytes in 1 text(s), where Node made 65 in 2; the first that differs is bundle.json, from character 0',
    )
    expect(difference(node, `${node.toString('utf8')}\nmore.json\t{}`)).toBe(
      "it made 78 bytes in 3 text(s), where Node made 65 in 2, the first beyond Node's last being more.json",
    )
  })
})

describe('the page', () => {
  // The packages ask for nothing, and the gate says so by answering for the
  // build's files alone: an address elsewhere, or a path out of the build,
  // answered as anything else would be a request nobody saw.
  test('is answered with its build’s files and nothing else', () => {
    const dist = join(scratch, 'served')
    mkdirSync(join(dist, 'assets'), { recursive: true })
    writeFileSync(join(dist, 'index.html'), '')
    writeFileSync(join(dist, 'assets', 'index.js'), '')
    writeFileSync(join(scratch, 'outside.js'), '')
    expect(fileFor(dist, 'https://packages.invalid/')).toBe(join(dist, 'index.html'))
    expect(fileFor(dist, 'https://packages.invalid/assets/index.js')).toBe(join(dist, 'assets', 'index.js'))
    for (const url of [
      'https://packages.invalid/assets',
      'https://packages.invalid/other.js',
      'https://packages.invalid/..%2Foutside.js',
      'https://tx.fhir.org/index.html',
    ])
      expect(fileFor(dist, url), url).toBeUndefined()
  })
})

describe('the program', () => {
  const program = readFileSync(join(repo, 'scripts', 'install-fixture', HOSTS.browser.consumer), 'utf8')
  const imported = ts.preProcessFile(program, true, true).importedFiles.map(({ fileName }) => fileName)

  // The README names the packages that run in a browser as every published
  // one. A package published later, a country's, that the program did not
  // import would be claimed and never run.
  test('imports every published package', () => {
    const published = publishedPackages(repo).map(({ manifest }) => manifest.name)
    expect(published.length).toBeGreaterThan(0)
    expect(published.filter((name) => !imported.includes(name))).toEqual([])
  })

  // What the claim rests on is the corpus's breadth, every type the
  // packages map, which corpus.test.mjs holds: a program that made a few
  // resources of its own would hold in a browser for those alone.
  test('makes the validator gate’s corpus', () => {
    expect(imported).toEqual(expect.arrayContaining(['./corpus/corpus.mjs', './corpus/documents.mjs']))
  })
})
