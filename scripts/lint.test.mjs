import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, extname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import js from '@eslint/js'
import { ESLint } from 'eslint'
import * as prettier from 'prettier'
import ts from 'typescript'
import tseslint from 'typescript-eslint'
import { describe, expect, test } from 'vitest'
import { FILES, prettierConfig } from '@formancy/code-style'

/**
 * The linter's and the formatter's wiring, as a gate: that every
 * TypeScript and JavaScript file git holds is linted by the shared rules,
 * with the paths eslint.config.mjs passes them, and formatted in
 * prettier.config.mjs's style.
 *
 * The rules themselves are @formancy/code-style, which formancy.ai
 * publishes for all four repositories, and its package suite holds what
 * each does.
 * What is held here is derived from the files git holds, each known by the
 * language Prettier infers for it, and from the two recommended sets as
 * ESLint itself computes them, never from a list of this file's own: a
 * file added, a rule a set adds, a relaxation or a warning anywhere is
 * seen without an edit here. The one case that lints hands ESLint a
 * file's own content and never another text at its path, and lints each
 * file once: on CI, where CI=true, typescript-eslint infers a single run,
 * so a text for a path on disk is typed as the file on disk (CI run
 * 41045406900, 30 October 2026) and a file linted twice gives no findings
 * the second time (the run of 4f151a2, 41083791693). A case that edits a
 * repository file's text, or lints one twice, would pass there having
 * checked nothing. What a rule does to a text is held in
 * that package's suite, in a repository of real files it writes.
 *
 * What it cannot see: whether a rule's verdict is right. It holds that a
 * rule runs and fails the build, not that what it reports is a defect.
 */
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const eslint = new ESLint({ cwd: root })
const scripts = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts

/** The messages for a file of the repository, linted with its own content, as `pnpm lint` reads it. */
const linted = new Set()
const lintOwn = (file) => {
  // A second lint of a file gives no findings in a single run, which would pass vacuously.
  if (linted.has(file)) throw new Error(`${file} is linted twice`)
  linted.add(file)
  return eslint.lintText(readFileSync(file, 'utf8'), { filePath: file }).then(([result]) => result.messages)
}

/** A package's source, which every rule holds, beside which the install fixtures' TypeScript is read; and a script, beside which their JavaScript is. */
const SOURCE = 'packages/health-core/src/numbers.ts'
const SCRIPT = 'scripts/validator.mjs'

/** A test, by its name, as the size budget knows one; the capture is the name its source would have. */
const TEST = /\.(test|spec)(\.[cm]?[jt]sx?)$/

/** The install fixtures, which import the packed tarballs and are linted without types. */
const UNTYPED = 'scripts/install-fixture/'

/** What 0017 relaxes in a test, and nothing else. */
const RELAXED_IN_TESTS = [
  '@typescript-eslint/no-unsafe-assignment',
  '@typescript-eslint/no-unsafe-member-access',
  '@typescript-eslint/no-unsafe-call',
  '@typescript-eslint/no-unsafe-argument',
  '@typescript-eslint/no-unsafe-return',
  '@typescript-eslint/unbound-method',
  '@typescript-eslint/no-explicit-any',
]

/** What 0017 turns off in every file: a synchronous implementation of an async contract keeps its throws as rejections by being `async`. */
const OFF_EVERYWHERE = ['@typescript-eslint/require-await']

const HOOKS = ['react-hooks/rules-of-hooks', 'react-hooks/exhaustive-deps']

/** typescript-eslint's rules that read types, as its rules say of themselves. */
const TYPED_RULES = Object.entries(tseslint.plugin.rules)
  .filter(([, rule]) => rule.meta.docs?.requiresTypeChecking)
  .map(([name]) => `@typescript-eslint/${name}`)

const severity = (entry) => {
  const level = Array.isArray(entry) ? entry[0] : entry
  return { off: 0, warn: 1, error: 2 }[level] ?? level ?? 0
}
const normal = (entry) => (entry === undefined ? [0] : [severity(entry), ...(Array.isArray(entry) ? entry.slice(1) : [])])
const atError = (rules) => Object.keys(rules).filter((rule) => severity(rules[rule]) === 2)
const differing = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((rule) => !isDeepStrictEqual(normal(a[rule]), normal(b[rule]))).sort()

/** The rules a set of configurations sets for a file at `path`, as ESLint merges them, the sets' own overrides by language included. */
async function rulesOf(configs, path) {
  const reference = new ESLint({ cwd: root, overrideConfigFile: true, overrideConfig: configs })
  return (await reference.calculateConfigForFile(join(root, path))).rules
}

/**
 * Every file git holds that Prettier formats as JavaScript or TypeScript,
 * by the parser it infers -- so a kind of file no list here names is found
 * -- and whether that parser is TypeScript's.
 */
async function trackedSources() {
  const parsers = (await prettier.getSupportInfo()).languages.find((language) => language.name === 'JavaScript').parsers
  const tracked = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean)
  const inferred = await Promise.all(tracked.map((file) => prettier.getFileInfo(join(root, file)).then(({ inferredParser }) => inferredParser)))
  return tracked.flatMap((file, i) => (parsers.includes(inferred[i]) ? [{ file, typescript: inferred[i] === 'typescript' }] : []))
}

/** The workspace directories whose manifest declares React, each ending in a slash. */
function reactWorkspaces() {
  return ['packages', 'apps'].flatMap((group) =>
    readdirSync(join(root, group))
      .filter((name) => {
        const manifest = join(root, group, name, 'package.json')
        if (!existsSync(manifest)) return false
        const { dependencies, devDependencies, peerDependencies } = JSON.parse(readFileSync(manifest, 'utf8'))
        return [dependencies, devDependencies, peerDependencies].some((declared) => declared?.react !== undefined)
      })
      .map((name) => `${group}/${name}/`),
  )
}

// The first case to lint a file of a tsconfig builds that tsconfig's
// program. Measured on 30 October 2026 on an Apple M2 with 8 cores, under
// Node 22.23.3: 3.7 s for health-core's and 4.5 s for the demo's with this
// file run alone, and 6.9 s for health-core's when `pnpm test:repo` ran
// every guard beside it on a loaded machine -- past vitest's 5 s default,
// so the case failed on its timeout and on nothing it checks. `verify`
// runs this file beside the others, so the cases wait for the program:
// 30 s is four times the slowest seen.
const TYPED = { timeout: 30_000 }

describe('the linter', TYPED, () => {
  // A file ESLint never reads, or reads at warn, or with a recommended rule
  // quietly off, passes `pnpm lint` without anyone noticing: a narrowed
  // command, a relaxation added for tests or for everything, a glob that
  // types too little or relaxes too much. So each file git holds is held
  // to what its kind is held to: TypeScript to both recommended sets at
  // error, its typed half off only in the install fixtures, which differ
  // from a package's source by that half and nothing else; JavaScript to
  // the sets' rules that need no types, the fixtures' as any script's; a test to its source's rules but
  // the seven relaxations, and `require-await` off in every file; and a file of a workspace that declares React to
  // the hooks rules.
  test('every TypeScript and JavaScript file git holds is linted, by the rules its kind is held to', async () => {
    expect(scripts.lint).toBe('eslint .')
    const recommended = {
      typescript: atError(await rulesOf([js.configs.recommended, ...tseslint.configs.recommendedTypeChecked], 'reference.ts')),
      javascript: atError(await rulesOf([js.configs.recommended, ...tseslint.configs.recommended], 'reference.mjs')),
    }
    const react = reactWorkspaces()
    const beside = {
      typescript: { file: SOURCE, rules: (await eslint.calculateConfigForFile(join(root, SOURCE))).rules },
      javascript: { file: SCRIPT, rules: (await eslint.calculateConfigForFile(join(root, SCRIPT))).rules },
    }
    const problems = []
    const seen = { source: 0, test: 0, javascript: 0, untyped: 0, react: 0 }
    for (const { file, typescript } of await trackedSources()) {
      if (await eslint.isPathIgnored(join(root, file))) {
        problems.push(`${file}: not linted`)
        continue
      }
      const { rules, languageOptions } = await eslint.calculateConfigForFile(join(root, file))
      const test = TEST.test(file)
      const untyped = file.startsWith(UNTYPED)
      const typed = typescript && !untyped
      const off = [...OFF_EVERYWHERE, ...(test ? RELAXED_IN_TESTS : []), ...(typed ? [] : TYPED_RULES)]
      for (const rule of Object.keys(rules).filter((rule) => severity(rules[rule]) === 1)) problems.push(`${file}: ${rule} warns`)
      for (const rule of recommended[typescript ? 'typescript' : 'javascript']) {
        if (!off.includes(rule) && severity(rules[rule]) !== 2) problems.push(`${file}: ${rule} is not at error`)
      }
      for (const rule of off) if (severity(rules[rule]) !== 0) problems.push(`${file}: ${rule} is on`)
      if (Boolean(languageOptions.parserOptions?.project) !== typed) problems.push(`${file}: ${typed ? 'not ' : ''}linted with types`)
      if (test) {
        const its = (await eslint.calculateConfigForFile(join(root, file.replace(TEST, '$2')))).rules
        const relaxed = RELAXED_IN_TESTS.filter((rule) => severity(its[rule]) !== 0).sort()
        const differ = differing(rules, its)
        if (!isDeepStrictEqual(differ, relaxed)) problems.push(`${file}: differs from its source by ${differ.join(', ') || 'nothing'}`)
      }
      if (untyped) {
        const other = beside[typescript ? 'typescript' : 'javascript']
        const beyond = differing(rules, other.rules).filter((rule) => !TYPED_RULES.includes(rule))
        if (beyond.length > 0) problems.push(`${file}: differs from ${other.file} by ${beyond.join(', ')}`)
      }
      const inReact = typescript && react.some((workspace) => file.startsWith(workspace))
      if (inReact) for (const rule of HOOKS) if (severity(rules[rule]) !== 2) problems.push(`${file}: ${rule} is not at error`)
      seen[test ? 'test' : untyped ? 'untyped' : typescript ? 'source' : 'javascript'] += 1
      if (inReact) seen.react += 1
    }
    expect(problems).toEqual([])
    for (const [kind, count] of Object.entries(seen)) expect(count, `files of the kind ${kind}`).toBeGreaterThan(0)
  })

  // A new package or app must be linted with types without anyone editing
  // the configuration, and a tool config -- a vitest, Vite or tsdown
  // config -- is typed by tsconfig.tools.json, which `project` must name.
  // A tsconfig the parser cannot read is a fatal message, a TypeScript file
  // in no project one too, and a package ESLint ignores a warning that it
  // was ignored, so a file of each that lint passes has no message at all.
  test("every package's and app's tsconfig, and the tools', is one lint reads", async () => {
    const firstSource = (dir) => {
      for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
        const path = join(dir, entry.name)
        if (entry.isDirectory()) {
          const found = firstSource(path)
          if (found) return found
        } else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts')) return path
      }
    }
    let checked = 0
    for (const group of ['packages', 'apps']) {
      for (const name of readdirSync(join(root, group))) {
        const dir = join(root, group, name)
        if (!existsSync(join(dir, 'tsconfig.json')) || !existsSync(join(dir, 'src'))) continue
        const file = firstSource(join(dir, 'src'))
        if (!file) continue
        expect(await lintOwn(file), file).toEqual([])
        checked += 1
      }
    }
    expect(checked).toBeGreaterThan(0)
    const tools = join(root, 'tsconfig.tools.json')
    const { fileNames, errors } = ts.parseJsonConfigFileContent(ts.readConfigFile(tools, ts.sys.readFile).config, ts.sys, root)
    expect(errors).toEqual([])
    expect(fileNames.length, 'files tsconfig.tools.json takes in').toBeGreaterThan(0)
    for (const file of fileNames) expect(await lintOwn(file), relative(root, file)).toEqual([])
  })
})

// The last case starts Prettier's command line, a process of its own, which
// waits on the disk: 3 to 13 s on a desktop (Windows 11, Node 26.15.1,
// 25 December 2026), twice past vitest's 5 s and failed on nothing it checks.
describe('the formatter', { timeout: 30_000 }, () => {
  // Two repositories formatted differently would reformat each other's
  // files on every change. A .prettierrc in a directory, or an
  // .editorconfig, which Prettier's command line reads, would change the
  // style for the files beneath it.
  test('every TypeScript and JavaScript file git holds is formatted in the shared style', async () => {
    const differ = []
    for (const { file } of await trackedSources()) {
      const options = await prettier.resolveConfig(join(root, file), { editorconfig: true })
      if (!isDeepStrictEqual(options, prettierConfig)) differ.push(`${file}: ${JSON.stringify(options)}`)
    }
    expect(differ).toEqual([])
  })

  // A glob that matches nothing fails the check, but a narrowed one passes
  // on the files it still names. So both scripts hand Prettier the shared
  // list, and the check, as the script runs it, is run on a misformatted
  // file of every extension git holds, outside the repository, where a run
  // that is killed leaves nothing behind, and must name each.
  test('the format scripts check a misformatted file of every extension git holds', async () => {
    for (const name of ['format', 'format:check']) expect(scripts[name], name).toContain(`'${FILES}'`)
    const extensions = [...new Set((await trackedSources()).map(({ file }) => extname(file)))]
    const [command, ...args] = scripts['format:check'].split(' ').map((word) => word.replace(/^'(.*)'$/, '$1'))
    expect(command).toBe('prettier')
    const prettierRoot = dirname(fileURLToPath(import.meta.resolve('prettier')))
    const bin = join(prettierRoot, JSON.parse(readFileSync(join(prettierRoot, 'package.json'), 'utf8')).bin)
    const dir = realpathSync(mkdtempSync(join(tmpdir(), 'format-sample-')))
    try {
      for (const extension of extensions) writeFileSync(join(dir, `sample${extension}`), 'const a = "x";\n')
      const run = spawnSync(process.execPath, [bin, ...args, '--config', join(root, 'prettier.config.mjs')], { cwd: dir, encoding: 'utf8' })
      expect(run.status, run.stderr).toBe(1)
      for (const extension of extensions) expect(run.stdout + run.stderr).toContain(`sample${extension}`)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
