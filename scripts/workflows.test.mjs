import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'
import { BROWSERS, installCommand, VARIABLE } from './browsers.mjs'
import { fences } from './markdown.mjs'
import { namedPackages } from './release-report/collect.mjs'
import { collectStep, expectedKeys, gateJobs, readWorkflow, validatorTestFiles } from './workflows.mjs'

/**
 * The shape of the workflows a release depends on, parsed with `yaml`, as
 * formancy.ai-report and formancy.ai-data hold their own (0011;
 * formancy.ai-report 0014): CI and the release run one gates workflow, whose
 * every job collects what it found and whose last job builds the release
 * report from it; the release decides once whether it publishes; every check
 * on what it would publish -- the report among them -- runs in a job that
 * holds `contents: read` and no secret, and pins what it checked; and
 * everything permanent is in three jobs behind one condition, which sign,
 * publish and attach only what was pinned, npm, which nothing can undo, in a
 * job of its own and as late as it can be (0036). This holds the shape, not
 * the behaviour: a rehearsal exercises everything before those three, and
 * one release, 0.3.0, had run them as three by 26 December 2026.
 */
const gates = readWorkflow(undefined, '.github/workflows/gates.yml')
const ci = readWorkflow(undefined, '.github/workflows/ci.yml')
const RELEASE_WORKFLOW = '.github/workflows/release.yml'
const release = readWorkflow(undefined, RELEASE_WORKFLOW)

const PUBLISHING = "${{ github.event_name == 'push' && startsWith(github.ref, 'refs/tags/v') }}"
const ONLY_WHEN_PUBLISHING = "needs.tag.outputs.publishing == 'true'"

/** Every step of every job of a workflow, with its job's id. */
const steps = (workflow) => Object.entries(workflow.jobs).flatMap(([job, definition]) => (definition.steps ?? []).map((step) => ({ job, step })))

/** Every string a step hands to the runner: its run, each `with` and each `env` value. */
const handed = (step) => [step.run, ...Object.values(step.with ?? {}), ...Object.values(step.env ?? {})].filter((value) => typeof value === 'string')

/** A package manager on a command line: npm, npx, pnpm or yarn as a word of its own. */
const PACKAGE_MANAGER = /(?:^|[\s;&|(`])(?:npm|npx|pnpm|yarn)(?:\s|$)/m

/** The jobs that sign, publish and make the GitHub release, in the order they run. */
const PERMANENT = ['sign', 'publish', 'github-release']

/**
 * The steps of those jobs that reach npm, as `job: step`: the one that runs
 * publish.mjs, those that run a package manager themselves, and those handed
 * a secret; and a job's own env, when it hands one to every step.
 */
function npmReach(workflow) {
  return PERMANENT.flatMap((id) => {
    const job = workflow.jobs[id]
    const jobEnv = Object.values(job.env ?? {}).some((value) => String(value).includes('secrets.')) ? [`${id}: (the job’s env)`] : []
    const reaching = job.steps.filter(
      (step) =>
        handed(step).some((value) => value.includes('secrets.')) ||
        PACKAGE_MANAGER.test(String(step.run ?? '')) ||
        String(step.run ?? '').includes('scripts/release/publish.mjs'),
    )
    return [...jobEnv, ...reaching.map((step) => `${id}: ${String(step.id ?? step.name)}`)]
  })
}

/** How the release installs its tarballs: as a consumer's npm does, with no lifecycle script run and the peers left to the host. */
const AS_A_CONSUMER = '--ignore-scripts --legacy-peer-deps --no-audit --no-fund "${GITHUB_WORKSPACE}"/release-tarballs/*.tgz'

/** The lines of a job's step that say something, trimmed. */
const commands = (job, id) =>
  String(job.steps.find((step) => step.id === id).run)
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')

/** What a job runs, in order: each action without its version, and each command. */
const runs = (job) => job.steps.map((step) => String(step.uses ?? step.run).replace(/@.*/, ''))

/** Every job and step of `workflows` (`{ file: parsed }`) that sets continue-on-error, by file, job and step. */
function continuing(workflows) {
  return Object.entries(workflows).flatMap(([file, workflow]) =>
    Object.entries(workflow.jobs ?? {}).flatMap(([id, job]) => [
      ...(job['continue-on-error'] === undefined ? [] : [`${file}: ${id}`]),
      ...(job.steps ?? [])
        .filter((step) => step['continue-on-error'] !== undefined)
        .map((step) => `${file}: ${id}: ${String(step.id ?? step.name ?? step.run ?? step.uses)}`),
    ]),
  )
}

const repo = join(dirname(fileURLToPath(import.meta.url)), '..')

/** The workflows whose every action is held to a commit: CI, the release, the CLA check and security. */
const PINNED_WORKFLOWS = ['gates.yml', 'release.yml', 'ci.yml', 'cla.yml', 'security.yml']

/**
 * Every `uses:` of `text` that is not a commit, with the tag kept as a comment
 * on the same line. A local reusable workflow, `./.github/workflows/gates.yml`,
 * is this repository at the commit the run already checked out.
 */
function looseActions(file, text = readFileSync(join(repo, '.github', 'workflows', file), 'utf8')) {
  return text.split('\n').flatMap((line, index) => {
    const uses = /^\s*(?:-\s+)?uses:\s+(\S+)/.exec(line)?.[1]
    if (uses === undefined || uses.startsWith('./')) return []
    if (/@[0-9a-f]{40}$/.test(uses) && /#\s+\S/.test(line)) return []
    return [`${file}:${index + 1}: ${uses}`]
  })
}

/** What a module imports by name, statically or with a literal `import()`, outside the files of the repository: `node:` built-ins and packages. */
function foreignImports(file, seen = new Set()) {
  if (seen.has(file)) return []
  seen.add(file)
  const text = readFileSync(file, 'utf8')
  const specifiers = [
    ...text.matchAll(/^\s*(?:import|export)\s[^'"]*?from\s+['"]([^'"]+)['"]|^\s*import\s+['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]\s*\)/gm),
  ].map((match) => match[1] ?? match[2] ?? match[3])
  return specifiers.flatMap((specifier) =>
    specifier.startsWith('.')
      ? foreignImports(resolve(dirname(file), specifier), seen)
      : specifier.startsWith('node:')
        ? []
        : [`${file.slice(repo.length + 1).replaceAll('\\', '/')} imports ${specifier}`],
  )
}

/**
 * Whether a step installs the workspace: pnpm's install, or npm's in the
 * checkout. The SBOM's npm install is of the tarballs, in a directory of
 * its own under RUNNER_TEMP that the step changes into first, and installs
 * nothing a script of the checkout resolves.
 */
function installsWorkspace(step) {
  const lines = String(step.run ?? '')
    .split('\n')
    .map((line) => line.trim())
  const away = lines.findIndex((line) => /^cd "\$\{RUNNER_TEMP\}\//.test(line))
  return lines.some((line, at) => /\bpnpm (?:install|i|add)\b|\bnpm ci\b/.test(line) || (/\bnpm install\b/.test(line) && (away === -1 || at < away)))
}

describe('the scripts that run without an install', () => {
  // The release's jobs after the gates run with Node and the workspace not
  // installed: a script of theirs that imported a package would fail there
  // and nowhere else -- at the first rehearsal or tag. And every gates job
  // collects what it found even when its install failed, so the report says
  // what failed rather than that nothing came. Each such script, and
  // everything it imports from the repository, imports only Node's
  // built-ins.
  test('import nothing but Node’s built-ins', () => {
    const scripts = []
    for (const [id, job] of Object.entries(release.jobs)) {
      if (job.steps === undefined || job.steps.some(installsWorkspace)) continue
      for (const step of job.steps) for (const [, script] of String(step.run ?? '').matchAll(/\bnode (scripts\/\S+\.mjs)/g)) scripts.push({ id, script })
    }
    expect(scripts.map(({ id, script }) => `${id}: ${script}`)).toEqual([
      'npm-identity: scripts/release/trust.mjs',
      'check: scripts/release/pins.mjs',
      'check-sbom: scripts/release/pins.mjs',
      'check-sbom: scripts/release/pins.mjs',
      'sign: scripts/release/pins.mjs',
      'sign: scripts/release/pins.mjs',
      'publish: scripts/release/publish.mjs',
      'github-release: scripts/release/pins.mjs',
    ])
    expect([...scripts.map(({ script }) => script), 'scripts/release-report/collect.mjs'].flatMap((script) => foreignImports(join(repo, script)))).toEqual([])
  })

  // A step is read as installing the workspace by pnpm, or by npm in the
  // checkout; the SBOM's npm install, after its step changes into a
  // directory under RUNNER_TEMP, is not, so the check-sbom job's scripts are
  // held to Node's built-ins and not excused.
  test('reads which steps install the workspace', () => {
    expect(installsWorkspace({ run: 'pnpm install --frozen-lockfile' })).toBe(true)
    expect(installsWorkspace({ run: 'npm ci' })).toBe(true)
    expect(installsWorkspace({ run: 'npm install' })).toBe(true)
    expect(installsWorkspace({ run: 'npm install --ignore-scripts x.tgz\ncd "${RUNNER_TEMP}/sbom"' })).toBe(true)
    expect(installsWorkspace({ run: 'cd "${RUNNER_TEMP}/sbom"\nnpm install --ignore-scripts x.tgz' })).toBe(false)
    expect(installsWorkspace({ run: 'node scripts/release/pins.mjs check' })).toBe(false)
  })
})

describe('the Node each job runs (0031)', () => {
  const cla = readWorkflow(undefined, '.github/workflows/cla.yml')
  const jobs = Object.entries({ 'gates.yml': gates, 'ci.yml': ci, 'release.yml': release, 'cla.yml': cla }).flatMap(([file, workflow]) =>
    Object.entries(workflow.jobs).map(([id, job]) => ({ name: `${file}: ${id}`, steps: job.steps ?? [] })),
  )
  const file = (path) => readFileSync(join(repo, path), 'utf8').trim()
  const major = (path) => Number(/^\^?(\d+)/.exec(file(path))?.[1])
  const runs = (job, pattern) => job.steps.some((step) => pattern.test(String(step.run ?? '')))
  const nodes = (job) => job.steps.filter((step) => String(step.uses ?? '').startsWith('actions/setup-node@')).map((step) => step.with)

  // A job left behind on a Node its tools no longer run on fails for that and
  // says something else, and a floor nothing runs on is a promise nothing
  // holds. A job without a setup step runs whatever the runner's image has
  // that week, so it is the jobs with a command of Node's, npm's or pnpm's
  // that are asked, not the steps.
  test('is .github/node-version’s, and in the install gate the lowest a host may run', () => {
    expect(major('.github/node-version')).toBeGreaterThan(major('.node-version'))
    expect(JSON.parse(file('package.json')).engines.node).toMatch(new RegExp(`^>=${file('.node-version')}\\.`))
    const running = jobs.filter((job) => runs(job, /(?:^|[\s;&|(`])(?:node|npm|npx|pnpm)(?:\s|$)/m))
    expect(running.length).toBeGreaterThan(0)
    expect(Object.fromEntries(running.map((job) => [job.name, nodes(job).map((given) => given['node-version-file'] ?? given)]))).toEqual(
      Object.fromEntries(running.map((job) => [job.name, [job.name === 'gates.yml: install' ? '.node-version' : '.github/node-version']])),
    )
  })

  // A bare major is whatever 26 the runner's image has cached, and it had
  // 26.15.0 a week after 26.15.1 mended the critical flaw in JSON.parse
  // (CVE-2026-143945): every job ran it, and the next release's would have
  // (0034). The next flaw's release is written here and in the file.
  test('is no release with a known critical flaw, and a later one of its major by itself', () => {
    const asked = /^\^(\d+)\.(\d+)\.(\d+)$/.exec(file('.github/node-version'))
    expect(asked, 'the file names a lowest release, as ^26.15.1').not.toBeNull()
    const [major, minor, patch] = asked.slice(1).map(Number)
    expect(major * 1e6 + minor * 1e3 + patch).toBeGreaterThanOrEqual(26_015_001)
  })

  // Node 25 and later ship no corepack. A job that took the newest pnpm in
  // its place would install with one the lockfile was not written by.
  test('has pnpm from npm, at the version the root pins, before a command of its own', () => {
    const install = `npm install --global --allow-scripts=pnpm "$(node -p "require('./package.json').packageManager")"`
    const using = jobs.filter((job) => runs(job, /(?:^|[\s;&|(`])pnpm\s/m))
    expect(using.length).toBeGreaterThan(0)
    for (const { name, steps: all } of using) {
      const commands = all.map((step) => String(step.run ?? ''))
      const first = commands.findIndex((run) => /(?:^|[\s;&|(`])(?:pnpm|corepack)\s/m.test(run))
      expect(commands.slice(0, first), name).toContain(install)
    }
  })
})

describe('ci.yml', () => {
  // CI and the release must run the same gates; two copies of them drift.
  // A secret is handed over by name: `secrets: inherit` would give the gates
  // every secret the repository holds.
  test('is one job that runs gates.yml with the coverage token and nothing else', () => {
    expect(Object.keys(ci.jobs)).toEqual(['gates'])
    expect(ci.jobs.gates.uses).toBe('./.github/workflows/gates.yml')
    expect(ci.jobs.gates.secrets).toEqual({ CODECOV_TOKEN: '${{ secrets.CODECOV_TOKEN }}' })
  })
})

describe('release.yml', () => {
  /** The paths the GitHub release attaches, as the workflow lists them. */
  const attached = () =>
    release.jobs['github-release'].steps
      .find((entry) => entry.id === 'github-release')
      .with.files.split('\n')
      .map((line) => line.trim())
      .filter(Boolean)

  // A job added beside these would run with whatever it is given, outside
  // the order this file is about.
  test('has exactly its nine jobs, on a version tag and on a dispatch', () => {
    expect(Object.keys(release.jobs)).toEqual(['tag', 'npm-identity', 'gates', 'check', 'sbom', 'check-sbom', ...PERMANENT])
    expect(release.on.push.tags).toEqual(['v*'])
    expect(Object.keys(release.on)).toEqual(['push', 'workflow_dispatch'])
    expect(release.permissions).toEqual({ contents: 'read' })
  })

  // The condition written twice is two conditions, one day different; a
  // dispatch must never satisfy it, and a missing output must not either.
  test('decides once, in the tag job, whether this run publishes', () => {
    const mode = release.jobs.tag.steps.find((step) => step.id === 'mode')
    expect(mode.env.PUBLISHING).toBe(PUBLISHING)
    expect(mode.run).toContain('publishing=$PUBLISHING')
    expect(Object.keys(release.jobs.tag.outputs).sort()).toEqual(['publishing', 'release', 'version'])
    expect(JSON.stringify(release).split('startsWith(github.ref').length - 1).toBe(1)
  })

  // The tag is held to the version of a package that publishes, as
  // formancy.ai-data holds its own to data-core's. Read from a manifest no
  // tarball carries, it could agree with a tag while every tarball said
  // another version; pins.mjs would refuse them, but only after the gates had
  // run for a release that could never publish.
  test('holds the tag to health-core’s version, a manifest that publishes', () => {
    const version = release.jobs.tag.steps.find((step) => step.id === 'version')
    expect(version.run).toContain("require('./packages/health-core/package.json').version")
    expect(JSON.parse(readFileSync(join(repo, 'packages', 'health-core', 'package.json'), 'utf8')).private).not.toBe(true)
  })

  // npm falls back to a stored token without a word where it refuses the
  // workflow's identity: formancy.ai's 0.13.0 published every package that
  // way, days after its trust was set up. With none to fall back to, a
  // refusal is an error (0035). setup-node's `registry-url` writes an .npmrc
  // that reads one, and stands a placeholder in its place where none is set.
  test('holds no secret and no npm token, so npm takes the workflow’s identity or nothing', () => {
    expect(JSON.stringify(release)).not.toMatch(/secrets\.|NODE_AUTH_TOKEN|NPM_TOKEN|registry-url/)
    expect(release.jobs.gates).not.toHaveProperty('secrets')
  })

  // npm trusts a run of this file in the `npm` environment, whose policy
  // admits only `v*` tags: a repository setting no test here can see
  // (REPO-METADATA.md). A job that does not name it is a stranger to npm,
  // and one asked beside the gates without it would be red at every release.
  // So `sign`, which runs somebody else's action with an identity, must not.
  test('names the npm environment in the two jobs that ask npm for anything, and in no other', () => {
    expect(
      Object.entries(release.jobs)
        .filter(([, job]) => job.environment !== undefined)
        .map(([id, job]) => `${id}: ${String(job.environment)}`),
    ).toEqual(['npm-identity: npm', 'publish: npm'])
  })

  // A dispatch reaches none of the jobs that may do anything but read, and
  // the condition is the job's: a step with one of its own is a step somebody
  // must remember to give one.
  test('runs the jobs that may do more than read on a version tag alone', () => {
    expect(
      Object.entries(release.jobs)
        .filter(([, job]) => job.if !== undefined)
        .map(([id, job]) => `${id}: ${String(job.if)}`),
    ).toEqual(['npm-identity', ...PERMANENT].map((id) => `${id}: ${ONLY_WHEN_PUBLISHING}`))
    for (const id of ['npm-identity', ...PERMANENT])
      expect(release.jobs[id].steps.filter((step) => step.if !== undefined).map((step) => step.id ?? step.name)).toEqual([])
  })

  // An identity is what signs and what publishes, so a job that installs or
  // builds has none, and the job that may write to the repository has none
  // either: what it runs can make a release here, and neither sign nor
  // publish as this workflow. No image, so no `packages: write`.
  test('gives an identity to the jobs that ask npm or sign, and writing to the one that makes the GitHub release', () => {
    const reading = { contents: 'read' }
    const identified = { contents: 'read', 'id-token': 'write' }
    expect(Object.fromEntries(Object.entries(release.jobs).map(([id, job]) => [id, job.permissions ?? release.permissions]))).toEqual({
      tag: reading,
      'npm-identity': identified,
      gates: reading,
      check: reading,
      sbom: reading,
      'check-sbom': reading,
      sign: identified,
      publish: identified,
      'github-release': { contents: 'write' },
    })
  })

  // Every step of a job can ask for the job's identity, and npm takes these
  // two jobs'. An action of somebody else's beside them, pinned or not, could
  // publish; so could anything a second command ran (0036).
  test('runs nothing but GitHub’s own actions and one script in a job whose identity npm takes', () => {
    const setup = ['actions/checkout', 'actions/setup-node']
    expect(runs(release.jobs['npm-identity'])).toEqual([...setup, 'node scripts/release/trust.mjs'])
    expect(runs(release.jobs.publish)).toEqual([
      ...setup,
      'actions/download-artifact',
      'actions/download-artifact',
      'node scripts/release/publish.mjs --tarballs release-tarballs --report release-report',
    ])
  })

  // A release passes no secret to the gates, so the coverage upload never
  // runs in one, and its gates are CI's with the release named.
  test('runs the gates with the release named and no secret', () => {
    expect(release.jobs.gates.uses).toBe('./.github/workflows/gates.yml')
    expect(release.jobs.gates.with).toEqual({ release: '${{ needs.tag.outputs.release }}' })
    expect(release.jobs.gates).not.toHaveProperty('secrets')
  })

  // Every check on the content -- the gates, the report, the tarballs, the
  // SBOM, the body -- runs before the first permanent step, and npm, whose
  // versions nothing can delete, comes after the signatures and before only
  // the GitHub release, which can be edited. A job waits only for what its
  // `needs` names.
  test('signs after every check, publishes after the signatures, and makes the GitHub release last', () => {
    const { sign, publish, 'github-release': github } = release.jobs
    expect(sign.needs).toEqual(['tag', 'npm-identity', 'gates', 'check', 'check-sbom'])
    expect(publish.needs).toEqual(['tag', 'check', 'sign'])
    expect(github.needs).toEqual(['tag', 'check', 'check-sbom', 'sign', 'publish'])
  })

  // npm's versions cannot be taken back, so one step reaches npm. Another
  // step, of any job after the checks, that ran npm itself could publish
  // before the signatures, or publish what no check passed; the order of the
  // jobs alone does not see it.
  test('reaches npm from the npm step alone, and hands no step after the checks a secret', () => {
    expect(npmReach(release)).toEqual(['publish: npm-publish'])
    const early = structuredClone(release)
    early.jobs.sign.steps.push({ name: 'early', run: 'for f in release-tarballs/*.tgz; do npm publish "$f" --access public; done' })
    expect(npmReach(early)).toEqual(['sign: early', 'publish: npm-publish'])
    early.jobs['github-release'].env.NODE_AUTH_TOKEN = '${{ secrets.NPM_TOKEN }}'
    expect(npmReach(early)).toEqual(['sign: early', 'publish: npm-publish', 'github-release: (the job’s env)'])
  })

  // Every job of a run can write to its artefacts, and cdxgen has dependencies
  // nothing locks. So `check` holds the report to this run and pins it and
  // the tarballs before cdxgen runs in any job; `check-sbom` pins the SBOM
  // once it is checked against the report; and each job after them refuses,
  // before it signs, publishes or attaches anything, whatever it downloads
  // that is not what was pinned, or a report that is not this run's, green
  // and whole.
  test('pins the report and the tarballs before cdxgen runs, and signs, publishes and attaches nothing else', () => {
    const check = release.jobs.check
    expect(check.needs).toEqual(['tag', 'gates'])
    expect(check.outputs).toEqual({ checked: '${{ steps.report-checked.outputs.checked }}' })
    expect(runs(check)).toEqual([
      'actions/checkout',
      'actions/setup-node',
      'actions/download-artifact',
      'actions/download-artifact',
      'node scripts/release/pins.mjs check --release "${RELEASE}" --version "${VERSION}" --report release-report release-tarballs >> "$GITHUB_OUTPUT"',
    ])
    const pins = {
      RELEASE: '${{ needs.tag.outputs.release }}',
      VERSION: '${{ needs.tag.outputs.version }}',
      CHECKED: '${{ needs.check.outputs.checked }}',
    }
    const withSbom = { ...pins, CHECKED_SBOM: '${{ needs.check-sbom.outputs.checked }}' }
    expect(release.jobs['check-sbom'].env).toEqual(pins)
    expect(release.jobs.sign.env).toEqual(withSbom)
    expect(release.jobs.publish.env).toEqual(pins)
    expect(release.jobs['github-release'].env).toEqual({ ...withSbom, CHECKED_SIGNATURES: '${{ needs.sign.outputs.signatures }}' })
    // What a job downloads, and the first thing it does with it.
    const handling = (id) => {
      const all = release.jobs[id].steps
      const last = all.findLastIndex((step) => String(step.uses).startsWith('actions/download-artifact'))
      return {
        downloads: all.filter((step) => String(step.uses).startsWith('actions/download-artifact')).map((step) => step.with.name),
        then: all[last + 1].run,
      }
    }
    const downloads = 'node scripts/release/pins.mjs downloads --release "${RELEASE}" --version "${VERSION}" --report release-report release-tarballs'
    expect(handling('check').downloads).toEqual(['release-report', 'release-tarballs'])
    expect(handling('check-sbom')).toEqual({ downloads: ['release-report', 'release-tarballs', 'release-sbom'], then: downloads })
    expect(handling('sign')).toEqual({ downloads: ['release-report', 'release-tarballs', 'release-sbom'], then: `${downloads} --sbom release-sbom` })
    expect(handling('publish')).toEqual({
      downloads: ['release-report', 'release-tarballs'],
      then: 'node scripts/release/publish.mjs --tarballs release-tarballs --report release-report',
    })
    expect(handling('github-release')).toEqual({
      downloads: ['release-report', 'release-tarballs', 'release-sbom', 'release-signatures'],
      then: `${downloads} --sbom release-sbom --signatures release-signatures`,
    })
  })

  // cdxgen could replace anything of the job it runs in: the script that
  // judges its SBOM, npm's lockfile that SBOM is held to, or an output. So it
  // runs in a job that hands on one artefact and no output, and `check-sbom`,
  // a runner of its own, judges that artefact (0037). A step that ran cdxgen,
  // or anything else npx fetches, in another job would bring it all back.
  test('runs cdxgen in a job of its own, on whose word nothing rests', () => {
    const fetching = steps(release).filter(({ step }) => /\bcdxgen\b|\bnpx\b|\b(?:npm|pnpm) (?:exec|dlx|x)\b/.test(String(step.run ?? '')))
    expect(fetching.map(({ job, step }) => `${job}: ${String(step.id)}`)).toEqual(['sbom: sbom'])
    const { sbom } = release.jobs
    expect(sbom.needs).toEqual(['tag', 'check'])
    expect(sbom.outputs).toBeUndefined()
    expect(JSON.stringify(release)).not.toMatch(/needs\.sbom\b|needs\['sbom'\]/)
    expect(
      Object.entries(release.jobs)
        .filter(([, job]) => [job.needs ?? []].flat().includes('sbom'))
        .map(([id]) => id),
    ).toEqual(['check-sbom'])
    expect(sbom.steps.at(-1).with).toMatchObject({ name: 'release-sbom', 'if-no-files-found': 'error' })
  })

  // Any job of a run can write any of its artefacts, with any file in it, and
  // cdxgen, whose dependencies nothing locks, runs in the job that uploads the
  // SBOM. One fetched over the checkout can bring its own pins.mjs, and is
  // then judged by it: every check above passes, in a job that may sign. So
  // each goes into a directory of its own name, where nothing is run from.
  test('fetches no artefact over the checkout whose scripts then judge it', () => {
    const fetched = steps(release).filter(({ step }) => String(step.uses).startsWith('actions/download-artifact'))
    expect(fetched.length).toBeGreaterThan(0)
    expect(fetched.map(({ job, step }) => `${job}: ${String(step.with.path)}`)).toEqual(fetched.map(({ job, step }) => `${job}: ${String(step.with.name)}`))
  })

  // cdxgen reading the workspace names the workspace's test tools as
  // required and the packages being published as links, not packages:
  // formancy.ai-report's v0.1.0 tag was refused for an SBOM made that way
  // (its 0017). The SBOM describes what a consumer installs: the tarballs,
  // installed by npm in a project outside the checkout, with no lifecycle
  // script run and the peers left to the host, under the product's name and
  // the release's version; and the workspace is not installed in either job
  // at all, so nothing can read it by mistake.
  test('makes the SBOM from the tarballs, installed by npm outside the checkout', () => {
    const lines = commands(release.jobs.sbom, 'sbom')
    const at = (pattern) => lines.findIndex((line) => pattern.test(line))
    expect(lines.filter((line) => line.startsWith('npm install'))).toEqual([`npm install ${AS_A_CONSUMER}`])
    expect(at(/^cd "\$\{RUNNER_TEMP\}\//)).toBeGreaterThanOrEqual(0)
    expect(at(/^cd "\$\{RUNNER_TEMP\}\//)).toBeLessThan(at(/^printf .*"name": "formancy-health"/))
    expect(at(/^printf .*"name": "formancy-health"/)).toBeLessThan(at(/^npm install /))
    expect(at(/^npm install /)).toBeLessThan(at(/cdxgen@/))
    expect(lines).toContain('--required-only \\')
    expect(lines).toContain('--output "${GITHUB_WORKSPACE}/release-sbom/formancy-health-${RELEASE}-sbom.cdx.json" \\')
    expect(lines.at(-1)).toBe('.')
    for (const id of ['check', 'sbom', 'check-sbom']) {
      const { steps: all } = release.jobs[id]
      expect(all.filter((step) => /\bpnpm\b/.test(String(step.run))).map((step) => step.id ?? step.name ?? step.run)).toEqual([])
      expect(all.filter(installsWorkspace)).toEqual([])
    }
  })

  // The SBOM is held to an install of the same tarballs, so a component that
  // install does not hold, or one it holds and the SBOM leaves out, is refused
  // before the SBOM is pinned. The lockfile of the install cdxgen read is no
  // use for that: cdxgen could have written it again to agree. So `check-sbom`
  // asks npm for one of its own, by the same command, once the tarballs are
  // held to the pin, and unpacks none of the packages.
  test('holds the SBOM to a lockfile cdxgen never had, before pinning it', () => {
    const job = release.jobs['check-sbom']
    expect(job.needs).toEqual(['tag', 'check', 'sbom'])
    expect(job.outputs).toEqual({ checked: '${{ steps.sbom-checked.outputs.checked }}' })
    const ids = job.steps.map((step) => step.id).filter((id) => id !== undefined)
    expect(ids).toEqual(['downloads-checked', 'installed', 'sbom-checked'])
    const lines = commands(job, 'installed')
    const project = /^cd "(\$\{RUNNER_TEMP\}\/[^"]+)"$/.exec(lines.find((line) => line.startsWith('cd ')))[1]
    expect(lines.at(-1)).toBe(`npm install --package-lock-only ${AS_A_CONSUMER}`)
    expect(job.steps.find((step) => step.id === 'sbom-checked').run).toBe(
      `node scripts/release/pins.mjs sbom --report release-report --installed "${project}/package-lock.json" release-sbom >> "$GITHUB_OUTPUT"`,
    )
  })

  // The body is the report job's, built and measured from the changelog and
  // the report's summary before anything was published; a second body
  // built in check could say something the report never did.
  test('builds no release body of its own, and gives the GitHub release the report job’s', () => {
    expect(
      steps(release)
        .filter(({ step }) => String(step.run ?? '').includes('release-notes.mjs'))
        .map(({ job }) => job),
    ).toEqual([])
    expect(
      steps(release)
        .filter(({ step }) => step.with?.name === 'release-notes')
        .map(({ job }) => job),
    ).toEqual([])
    expect(release.jobs['github-release'].steps.find((entry) => entry.id === 'github-release').with.body_path).toBe('release-report/RELEASE_NOTES.md')
  })

  // The release carries the report it was gated by, signed by the identity
  // that signs the SBOM, beside it, and the SBOM's signature. The signatures
  // cross to another job, so they are pinned where they are made. Each file is
  // named in full: a pattern attaches whatever else matches it. A file
  // missing is a release without it, so a missing one fails.
  test('signs the report and the SBOM, pins the signatures, and attaches all of them to the GitHub release', () => {
    const sign = release.jobs.sign.steps
    const at = (id) => sign.findIndex((entry) => entry.id === id)
    // The workflow loops over both kinds in the shell, so its text names the variable once.
    expect(sign[at('sign-report')].run).toContain('"release-report/release-report.${kind}"')
    for (const id of ['sign-sbom', 'sign-report']) expect(sign[at(id)].run).toContain('cosign sign-blob --yes')
    expect(sign[at('signatures-pinned')].run).toBe('node scripts/release/pins.mjs signatures release-signatures >> "$GITHUB_OUTPUT"')
    expect(release.jobs.sign.outputs).toEqual({ signatures: '${{ steps.signatures-pinned.outputs.checked }}' })
    expect(sign.at(-1).with).toMatchObject({ name: 'release-signatures', path: 'release-signatures/', 'if-no-files-found': 'error' })
    expect(sign.map((step) => step.id).filter((id) => ['downloads-checked', 'sign-sbom', 'sign-report', 'signatures-pinned'].includes(id))).toEqual([
      'downloads-checked',
      'sign-sbom',
      'sign-report',
      'signatures-pinned',
    ])
    const step = release.jobs['github-release'].steps.at(-1)
    expect(step.id).toBe('github-release')
    expect(attached()).toEqual([
      'release-sbom/formancy-health-${{ env.RELEASE }}-sbom.cdx.json',
      'formancy-health-${{ env.RELEASE }}-release-report.md',
      'formancy-health-${{ env.RELEASE }}-release-report.json',
      'release-signatures/formancy-health-${{ env.RELEASE }}-sbom.cdx.json.sigstore',
      'release-signatures/formancy-health-${{ env.RELEASE }}-release-report.md.sigstore',
      'release-signatures/formancy-health-${{ env.RELEASE }}-release-report.json.sigstore',
    ])
    expect(step.with.fail_on_unmatched_files).toBe(true)
  })

  // RELEASING.md tells a customer how to check a signature. A workflow file
  // renamed, a repository moved or a file attached under another name would
  // leave a command that refuses every genuine release, or finds none.
  test('is the signer, and attaches the files, that RELEASING.md’s command for checking a signature names', () => {
    const blocks = fences(readFileSync(join(repo, 'RELEASING.md'), 'utf8')).filter(({ code }) => code.includes('cosign verify-blob'))
    expect(blocks).toHaveLength(1)
    const command = blocks[0].code
    const { repository } = JSON.parse(readFileSync(join(repo, 'packages', 'health-core', 'package.json'), 'utf8'))
    const url = repository.url.replace(/^git\+/, '').replace(/\.git$/, '')
    expect(command).toContain(`url="${url}"`)
    expect(command).toContain(`--certificate-identity "\${url}/${RELEASE_WORKFLOW}@refs/tags/\${tag}"`)
    const named = [...command.matchAll(/(formancy-health-\$\{tag\})?(-(?:sbom|release-report)\.[a-z.]+)/g)].map(
      (match) => `formancy-health-\${{ env.RELEASE }}${match[2]}`,
    )
    expect(named).toHaveLength(3)
    const names = attached().map((path) => path.split('/').at(-1))
    for (const name of named) expect(names).toEqual(expect.arrayContaining([name, `${name}.sigstore`]))
  })

  // A file named from a ref is a path a dispatch from `feat/x` gives a `/`;
  // every name comes from the tag job's `release` instead.
  test('names nothing from a ref outside the tag job’s mode step', () => {
    const ref = /GITHUB_REF(?:_NAME)?\b|github\.ref(?:_name)?\b/
    const naming = steps(release)
      .filter(({ job, step }) => !(job === 'tag' && step.id === 'mode'))
      .filter(({ step }) => handed(step).some((value) => ref.test(value)))
      .map(({ job, step }) => `${job}: ${step.id ?? step.name ?? step.uses}`)
    expect(naming).toEqual([])
    expect(Object.values(release.jobs).filter((job) => Object.values(job.env ?? {}).some((value) => ref.test(String(value))))).toEqual([])
  })
})

describe('gates.yml', () => {
  // CI and a release both call this, and only this, so a job added beside
  // these five is one both run; it is added here in the same change, with
  // whatever it proves, a collect step and a reader in collect.mjs. Called
  // with the release named, taking the coverage token alone, and only
  // reading.
  test('is its five jobs and the report, called with the release named, the coverage token its one secret, reading only', () => {
    expect(Object.keys(gates.jobs)).toEqual(['verify', 'test', 'browser', 'install', 'validator', 'report'])
    expect(gateJobs(gates)).toEqual(['verify', 'test', 'browser', 'install', 'validator'])
    expect(gates.on.workflow_call.inputs.release).toMatchObject({ type: 'string', default: '' })
    expect(gates.on.workflow_call.secrets).toEqual({ CODECOV_TOKEN: { required: false } })
    expect(gates.permissions).toEqual({ contents: 'read' })
  })

  // The lint rules and the format are held by CI alone (0017): a step
  // dropped from verify lets a change that breaks either merge green. After
  // the build and the typecheck, since the type-aware rules read the
  // packages' built declarations, and before the guards, so that a guard
  // that fails does not hide them. A step not found is at -1, so the build
  // is found first: renamed, it would leave every order below holding of
  // nothing.
  test('verify runs the linter and the formatter’s check after the typecheck', () => {
    const verify = gates.jobs.verify.steps
    const at = (command) => verify.findIndex((step) => step.run === command)
    const typecheck = at('pnpm typecheck')
    expect(at('pnpm build'), 'pnpm build').toBeGreaterThanOrEqual(0)
    expect(typecheck).toBeGreaterThan(at('pnpm build'))
    for (const command of ['pnpm lint', 'pnpm format:check']) {
      expect(at(command), command).toBeGreaterThan(typecheck)
      expect(at(command), command).toBeLessThan(at('pnpm test:repo'))
    }
  })

  // A job whose results the report never waits for is a job whose failure
  // it cannot see; one that is cancelled must still leave the report to run.
  test('ends in a report that waits for every other job and runs unless cancelled', () => {
    expect([...gates.jobs.report.needs].sort()).toEqual(gateJobs(gates).sort())
    expect(gates.jobs.report.if).toContain('!cancelled()')
  })

  // The report fails the run on its problems; a report step that ran with
  // another command, or not on what every job uploaded, would pass a run it
  // never read.
  test('builds the report from every job’s results, with the run’s needs and the release named', () => {
    const report = gates.jobs.report.steps.find((step) => String(step.run).includes('scripts/release-report/report.mjs'))
    expect(report.run).toBe('node scripts/release-report/report.mjs --results release-results --out release-report')
    expect(report.env).toEqual({ NEEDS: '${{ toJSON(needs) }}', RELEASE: '${{ inputs.release }}' })
    expect(gates.jobs.report.steps.find((step) => step.with?.name === 'release-report')?.with).toEqual({
      name: 'release-report',
      path: 'release-report/',
      'if-no-files-found': 'error',
      overwrite: true,
    })
  })

  // Merged, two jobs that wrote one key would overwrite each other before
  // the report could see there were two.
  test('downloads every job’s results into a directory of its own', () => {
    const download = gates.jobs.report.steps.find((step) => String(step.uses).startsWith('actions/download-artifact'))
    expect(download.with).toEqual({ pattern: 'release-results-*', path: 'release-results' })
  })

  // A job that collects nothing, or uploads under a name the report cannot
  // match, leaves the report reading nothing for it; and a red job must
  // still say what it found.
  test('has every job collect what it found and upload it under the key collect gives', () => {
    for (const id of gateJobs(gates)) {
      const jobSteps = gates.jobs[id].steps
      const collect = collectStep(gates.jobs[id])
      expect(collect?.run, id).toMatch(new RegExp(`^node scripts/release-report/collect\\.mjs --job ${id}\\b`))
      expect(collect.if, id).toContain('!cancelled()')
      const upload = jobSteps[jobSteps.indexOf(collect) + 1]
      expect(upload.uses, id).toMatch(/^actions\/upload-artifact@/)
      expect(upload.if, id).toContain('!cancelled()')
      expect(upload.with, id).toEqual({
        name: 'release-results-${{ steps.collect.outputs.key }}',
        path: 'release-results/',
        'if-no-files-found': 'error',
        overwrite: true,
      })
    }
  })

  // Every artefact the report expects is derived from this file; the test
  // job gives one per package. No two share a key: the uploads overwrite,
  // so that a job run again replaces its own earlier attempt, and a key two
  // jobs wrote would leave only one of them.
  test('gives the report one key per job and package, and no key twice', () => {
    const keys = expectedKeys(gates, namedPackages()).map((entry) => entry.key)
    expect(new Set(keys).size).toBe(keys.length)
    expect(keys).toEqual(expect.arrayContaining(['verify', 'install', 'validator']))
    expect(keys).not.toContain('test')
    // One per leg of the browser job, keyed by its browser (0014).
    expect(keys.filter((key) => key.startsWith('browser'))).toEqual(['browser-chromium', 'browser-firefox', 'browser-webkit'])
    expect(keys.filter((key) => key.startsWith('test-')).sort()).toEqual(
      namedPackages()
        .map((entry) => `test-${entry.id}`)
        .sort(),
    )
  })

  // A job without a collect step, or one that collects under another job's
  // name, is one the report cannot expect, and so cannot miss.
  test('refuses a job the report could not expect', () => {
    const changed = (change) => {
      const workflow = structuredClone(gates)
      change(workflow)
      return () => expectedKeys(workflow, namedPackages())
    }
    expect(changed((workflow) => (workflow.jobs.validator.steps = workflow.jobs.validator.steps.filter((step) => step.id !== 'collect')))).toThrow(
      '.github/workflows/gates.yml: the validator job has no step with id collect, so it leaves nothing for the report',
    )
    expect(changed((workflow) => (collectStep(workflow.jobs.install).run = 'node scripts/release-report/collect.mjs --job verify'))).toThrow(
      '.github/workflows/gates.yml: the install job collects as --job verify, not as itself',
    )
  })

  // One leg of the browser job per browser (0014). Each leg's results are
  // the file the demo's gate writes in its browser, so the gate runs before
  // the collect step, through turbo, which builds what the demo imports
  // first, never replays the gate and hands it FORMANCY_BROWSERS
  // (turbo.json); the browser it runs in is the build the installed
  // Playwright pins, installed before it, with WebKit's system libraries in
  // WebKit's leg alone; the collect step and the gate's own file are keyed
  // by the leg's browser, so no leg's upload replaces another's; and every
  // leg reports, rather than the first red one cancelling the rest.
  test('runs the demo’s gate in each browser’s leg, after installing that browser, before it collects, and keeps its file', () => {
    const job = gates.jobs.browser
    const browser = job.steps
    const at = (command) => browser.findIndex((step) => step.run === command)
    expect(job.strategy).toEqual({ 'fail-fast': false, matrix: { browser: ['chromium', 'firefox', 'webkit'] } })
    expect(job.name).toBe('browser (${{ matrix.browser }})')
    const install = at('pnpm --filter @formancy/health-demo exec playwright install "$BROWSER"')
    expect(browser[install].env).toEqual({ BROWSER: '${{ matrix.browser }}' })
    const deps = browser.findIndex((step) => step.run === 'pnpm --filter @formancy/health-demo exec playwright install-deps webkit')
    expect(browser[deps].if).toBe("matrix.browser == 'webkit'")
    expect(browser.filter((step) => /install-deps|--with-deps|apt-get/.test(String(step.run))).length).toBe(1)
    const gate = at('pnpm exec turbo run test:browser --filter=@formancy/health-demo')
    expect(browser[gate].env).toEqual({ FORMANCY_BROWSERS: '${{ matrix.browser }}' })
    expect(install).toBeGreaterThan(at('pnpm install --frozen-lockfile'))
    expect(deps).toBeGreaterThan(install)
    expect(gate).toBeGreaterThan(deps)
    const collect = collectStep(job)
    expect(browser.indexOf(collect)).toBeGreaterThan(gate)
    expect(collect.run).toBe('node scripts/release-report/collect.mjs --job browser --variant "$BROWSER"')
    expect(collect.env).toEqual({ BROWSER: '${{ matrix.browser }}' })
    const download = browser.find((step) => String(step.uses).startsWith('actions/cache@') && step.with?.path === '~/.cache/ms-playwright')
    expect(download.with.key).toBe("playwright-${{ runner.os }}-${{ matrix.browser }}-${{ hashFiles('pnpm-lock.yaml') }}")
    expect(browser.find((step) => String(step.with?.name).startsWith('browser-results'))?.with).toEqual({
      name: 'browser-results-${{ matrix.browser }}',
      path: 'apps/demo/test-results/',
      'if-no-files-found': 'error',
      overwrite: true,
    })
    expect(job['runs-on']).toMatch(/^ubuntu-\d+\.\d+$/)
    const demo = JSON.parse(readFileSync(join(repo, 'apps', 'demo', 'package.json'), 'utf8'))
    expect(demo.scripts['test:browser']).toBe('node scripts/browser-test.mjs')
    expect(JSON.parse(readFileSync(join(repo, 'turbo.json'), 'utf8')).tasks['test:browser']).toEqual({
      dependsOn: ['build'],
      passThroughEnv: ['FORMANCY_BROWSERS'],
      cache: false,
    })
  })

  // The README's pictures (0016), walked again on the page the gate built
  // and held to the text they were recorded showing. In the one browser
  // they are taken in, its leg alone (browsers.test.mjs holds the
  // condition to PICTURES_BROWSER); after the gate, whose turbo run built
  // the page, and run when the gate failed too, so a red gate does not hide
  // the pictures' answer; before the collect step, which reads the file the
  // check writes in apps/demo/test-results, uploaded with the gate's; and
  // the check, never a retake, which would write pictures in CI.
  test('checks the README’s pictures in Chromium’s leg, after the gate and before it collects', () => {
    const browser = gates.jobs.browser.steps
    const pictures = browser.filter((step) => String(step.run ?? '').includes('pictures'))
    expect(pictures.map((step) => step.run)).toEqual(['node scripts/pictures.mjs --check'])
    const at = browser.indexOf(pictures[0])
    expect(at).toBeGreaterThan(browser.findIndex((step) => step.run === 'pnpm exec turbo run test:browser --filter=@formancy/health-demo'))
    expect(at).toBeLessThan(browser.indexOf(collectStep(gates.jobs.browser)))
    expect(pictures[0].if).toContain('!cancelled()')
  })

  // Without --force a suite's results could be a cached replay of another
  // commit's; without --summarize nothing records its own start and end.
  test('runs each package fresh, with its own timing, the package from the environment', () => {
    const run = gates.jobs.test.steps.find((step) => String(step.run).includes('turbo run test:coverage'))
    expect(run.run).toBe('pnpm exec turbo run test:coverage --filter="$PACKAGE" --force --summarize')
    expect(run.env).toEqual({ PACKAGE: '${{ matrix.package }}' })
  })

  // continue-on-error turns a failed step green. On a gate, a check the
  // report cannot see -- typecheck, check:pkg, the licences -- fails and the
  // job succeeds; on a signature, npm publishes unsigned and the GitHub
  // release then fails on the missing bundle, after npm holds the version.
  // A job's result is what the report and the release read, so nothing a
  // release runs may set it.
  test('lets no job or step continue on error, here, in CI or in the release', () => {
    expect(continuing({ 'gates.yml': gates, 'ci.yml': ci, 'release.yml': release })).toEqual([])
    const lenient = structuredClone({ 'gates.yml': gates, 'release.yml': release })
    lenient['gates.yml'].jobs.verify.steps.find((step) => step.run === 'pnpm typecheck')['continue-on-error'] = true
    lenient['release.yml'].jobs.sign.steps.find((step) => step.id === 'sign-report')['continue-on-error'] = true
    lenient['release.yml'].jobs.check['continue-on-error'] = true
    expect(continuing(lenient)).toEqual(['gates.yml: verify: pnpm typecheck', 'release.yml: check', 'release.yml: sign: sign-report'])
  })

  // An expression inside a script is text a matrix value or a tag name can
  // write shell into; through `env` it is only ever a value.
  test('puts no expression inside a script, here or in the release', () => {
    for (const workflow of [gates, release]) {
      expect(
        steps(workflow)
          .filter(({ step }) => String(step.run ?? '').includes('${{'))
          .map(({ job, step }) => `${job}: ${step.name ?? step.run}`),
      ).toEqual([])
    }
  })

  // bash -e stops for a command that fails on a line of its own or in an
  // assignment, never for one inside another command's argument: `echo
  // "path=$(pnpm store path)"` succeeds with an empty output when pnpm
  // fails, and a later step fails for a reason that is not the cause.
  // formancy.ai-report's CI on 2026-10-16 said "Input required and not
  // supplied: path" in the cache step where corepack had timed out
  // downloading pnpm.
  test('runs no command inside an echo, here or in the release, where its failure would be lost', () => {
    for (const workflow of [gates, release]) {
      const hidden = steps(workflow).filter(({ step }) => /^\s*echo\b[^\n]*\$\(/m.test(String(step.run ?? '')))
      expect(hidden.map(({ job, step }) => `${job}: ${step.name ?? step.run}`)).toEqual([])
    }
  })

  // A tag's run may restore a cache a main-branch run saved, and a cache is
  // what any code that ran in that job left in the store: a dependency the
  // tests execute could reach the dist/ npm receives through it. CI keeps
  // its caches; a release or a rehearsal installs from the registry against
  // the lockfile.
  test('restores no cache in a release or a rehearsal', () => {
    const caches = steps(gates).filter(({ step }) => String(step.uses).startsWith('actions/cache'))
    expect(caches.length).toBeGreaterThan(0)
    expect(caches.filter(({ step }) => step.if !== "inputs.release == ''").map(({ job, step }) => `${job}: ${step.name ?? step.with?.path}`)).toEqual([])
    expect(
      steps(release)
        .filter(({ step }) => String(step.uses).startsWith('actions/cache'))
        .map(({ job }) => job),
    ).toEqual([])
  })

  // The tarballs a release publishes are the ones this job installed and ran.
  test('keeps the tarballs the install gate packed, installed and ran', () => {
    const install = gates.jobs.install.steps
    expect(install.map((step) => step.run).filter(Boolean)).toContain('node scripts/install-test.mjs --keep-tarballs release-tarballs')
    expect(install.find((step) => step.with?.name === 'release-tarballs')?.with).toEqual({
      name: 'release-tarballs',
      path: 'release-tarballs/',
      'if-no-files-found': 'error',
      overwrite: true,
    })
  })
})

describe('every workflow’s actions', () => {
  // A tag or a branch is whatever its owner last moved it to. The check
  // reads the five files a pull request and a release run, GitHub's own
  // actions and security.yml's among them, and a local reusable workflow
  // is left as it is: it is this repository at the commit already checked out.
  test('are pinned to a commit, with the tag as a comment, in each of the five files', () => {
    expect(PINNED_WORKFLOWS.flatMap((file) => looseActions(file))).toEqual([])
    expect(looseActions('example.yml', '      - uses: actions/checkout@v7\n')).toEqual(['example.yml:1: actions/checkout@v7'])
    expect(looseActions('example.yml', '      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1\n')).toEqual([
      'example.yml:1: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
    ])
    expect(looseActions('example.yml', '      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1\n')).toEqual([])
    expect(looseActions('example.yml', '    uses: ./.github/workflows/gates.yml\n')).toEqual([])
  })
})

describe('the install job', () => {
  const job = gates.jobs.install
  const at = (command) => job.steps.findIndex((step) => step.run === command)

  // The gate opens the packed packages' page in every browser of BROWSERS
  // (0044), in this job, so each is downloaded before it, by the Playwright
  // the workspace installed, with WebKit's system libraries. A browser added
  // to BROWSERS and not here is a launch that fails; the image is named, as
  // the browser job's is, because those libraries are an image's. Nothing
  // narrows the gate's browsers: a FORMANCY_BROWSERS here would leave a
  // browser out, which the report would then say.
  test('installs every browser the gates run in, and WebKit’s libraries, before the gate, and narrows none', () => {
    const install = at(installCommand(BROWSERS.join(' ')))
    const deps = at('pnpm --filter @formancy/health-demo exec playwright install-deps webkit')
    const gate = at('node scripts/install-test.mjs --keep-tarballs release-tarballs')
    expect(install).toBeGreaterThan(at('pnpm install --frozen-lockfile'))
    expect(deps).toBeGreaterThan(install)
    expect(gate).toBeGreaterThan(deps)
    expect(gate).toBeGreaterThan(at('pnpm build'))
    expect([job.steps[install], job.steps[deps]].map((step) => typeof step['timeout-minutes'])).toEqual(['number', 'number'])
    expect(job['runs-on']).toBe(gates.jobs.browser['runs-on'])
    expect(JSON.stringify([gates.env, job.env, job.steps.map((step) => step.env)])).not.toContain(VARIABLE)
  })
})

describe('the validator job', () => {
  const job = gates.jobs.validator
  const runs = job.steps.map((step) => step.run).filter(Boolean)
  const at = (predicate) => job.steps.findIndex(predicate)
  const pin = JSON.parse(readFileSync(join(repo, 'docs', 'release', 'validator.json'), 'utf8'))

  // 0005's gate: the script that fetches, checks, runs and judges, on the
  // corpus health-core writes as built, with the Java setup-java put on the
  // runner -- so the build comes first, and Java before the script.
  test('runs the gate after the build, with the Java it set up', () => {
    const gate = at((step) => step.run === 'node scripts/validator.mjs --java "$JAVA_HOME/bin/java"')
    expect(gate).toBeGreaterThan(at((step) => step.run === 'pnpm build'))
    expect(gate).toBeGreaterThan(at((step) => String(step.uses).startsWith('actions/setup-java@')))
    expect(at((step) => step.run === 'pnpm build')).toBeGreaterThan(-1)
  })

  // setup-java is GitHub's, but the Java it installs runs the validator
  // over everything the job judges; pinned to a commit as a third party's
  // action is, at the Java the pin says the JAR needs, read from the pin.
  test('sets up the Java the validator’s pin needs, from an action pinned to a commit', () => {
    const java = job.steps.find((step) => String(step.uses).startsWith('actions/setup-java@'))
    expect(java.uses).toMatch(/^actions\/setup-java@[0-9a-f]{40}$/)
    expect(java.with).toEqual({ distribution: 'temurin', 'java-version': String(pin.java) })
  })

  // What `pnpm test:repo` cannot see without the downloads and the run --
  // each hash against the bytes, each package's own manifest, the
  // validator's own load -- is checked here, after the gate made them; and
  // told the gate ran, so that a case which found nothing to read fails
  // rather than skipping and passing.
  test('holds the registers against what it downloaded and ran, after the gate, skipping nothing', () => {
    const registers = at((step) => step.run === 'pnpm exec vitest run --config vitest.repo.config.mts scripts/validator/registers.test.mjs')
    expect(registers).toBeGreaterThan(at((step) => String(step.run).startsWith('node scripts/validator.mjs')))
    expect(job.steps[registers].env).toEqual({ VALIDATOR_GATE_RAN: 'true' })
    // What the report reads as the files whose verify skips this run accounts for.
    expect(validatorTestFiles(gates)).toEqual(['scripts/validator/registers.test.mjs'])
  })

  // The report reads the gate's file and the registers' run from this job's
  // checkout: collected before the registers ran, the root vitest.json would
  // be nobody's, and every skip in verify would go unaccounted for. Collected
  // whatever the gate found, so a red gate says why.
  test('collects after the registers’ run, whatever the gate found', () => {
    const collect = job.steps.indexOf(collectStep(job))
    expect(collect).toBeGreaterThan(at((step) => String(step.run).includes('scripts/validator/registers.test.mjs')))
    expect(collectStep(job).run).toBe('node scripts/release-report/collect.mjs --job validator')
  })

  // A download cache would only ever save a download: what is restored is
  // used once its hash is the registered one. It holds the downloads --
  // the validator, the packages and veraPDF (0019) -- and never the
  // unpacked package cache, which the validator writes into.
  test('caches the downloads alone, keyed on the registers', () => {
    const cache = job.steps.find((step) => String(step.uses).startsWith('actions/cache@') && String(step.with?.path).includes('.fhir-cache'))
    expect(
      cache.with.path
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    ).toEqual(['.fhir-cache/validator', '.fhir-cache/packages', '.fhir-cache/verapdf'])
    expect(cache.with.key).toBe("fhir-cache-${{ hashFiles('docs/release/validator.json', 'docs/release/ig-packages.json', 'docs/release/verapdf.json') }}")
  })

  // The results are the evidence a conformance claim cites, and a failed
  // run's are the ones somebody needs; a run that left none fails here.
  test('uploads its results whatever the run found', () => {
    const upload = job.steps.find((step) => step.with?.name === 'validator-results')
    expect(upload.if).toBe('always()')
    expect(upload.with['if-no-files-found']).toBe('error')
    expect(
      upload.with.path
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    ).toEqual(['test-results/validator.json', 'test-results/validator/'])
  })

  // A download in a step of its own, or a JAR run by hand, would be one the
  // script never hashed. Everything the job fetches or runs goes through
  // it.
  test('fetches nothing and runs no Java but through the script', () => {
    // A command by its path or quoted counts too: `"$JAVA_HOME/bin/java" -jar`
    // is a Java run by hand. The gate's own step names a Java to the script.
    const command = /(?:^|[\s;&|("'/])(?:curl|wget|java)["']?(?:\s|$)/m
    const gate = 'node scripts/validator.mjs --java "$JAVA_HOME/bin/java"'
    expect(runs.filter((run) => run !== gate && command.test(run))).toEqual([])
    expect(command.test('curl -sSL -o v.jar https://example.org/v.jar')).toBe(true)
    expect(command.test('java -jar v.jar')).toBe(true)
    expect(command.test('"$JAVA_HOME/bin/java" -jar v.jar')).toBe(true)
    expect(command.test('/usr/bin/wget https://example.org/p.tgz')).toBe(true)
    expect(command.test('pnpm exec vitest run scripts/validator/registers.test.mjs')).toBe(false)
  })
})
