import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'
import { fences } from '../markdown.mjs'
import { publishedPackages } from '../release-report/collect.mjs'
import { readWorkflow } from '../workflows.mjs'
import { refusals } from './trust.mjs'

/**
 * That npm takes a release's identity for every package is asked beside the
 * gates (0035), of GitHub and of npm, which only a tag's run can reach. Held
 * here on answers made up in this file: what is asked, of whom, and what is
 * said of each answer. That npm answers as these do was read in npm
 * 11.21.3's own exchange, and is first seen at a release.
 */
const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const ENV = { ACTIONS_ID_TOKEN_REQUEST_URL: 'https://identity.invalid/token?api-version=2', ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'request-credential' }
const CORE = '@formancy/health-core'
const CH = '@formancy/health-ch'

const json = (status, body) => new Response(JSON.stringify(body), { status })

/** GitHub and npm as one function: `npm(name, nth)` answers an exchange, and `asked` keeps every request. */
function services(npm, github = (nth) => json(200, { value: `identity-${String(nth)}` })) {
  const asked = []
  const ask = (url, { method, headers }) => {
    asked.push({ url: String(url), method, authorization: headers.authorization })
    const exchange = /^https:\/\/registry\.npmjs\.org\/-\/npm\/v1\/oidc\/token\/exchange\/package\/(.+)$/.exec(String(url))
    const nth = asked.filter((request) => request.url.startsWith('https://identity.invalid/')).length
    return Promise.resolve(exchange === null ? github(nth) : npm(exchange[1], nth))
  }
  return { ask, asked }
}

describe('refusals', () => {
  // The exchange npm's own publish makes: an identity for npm's audience,
  // a new one for each package, as npm asks for one, in case npm takes an
  // identity once. Asked otherwise, it would answer for a publish that
  // never happens.
  test('asks GitHub for an identity for npm, and npm to take it, once for each package', async () => {
    const { ask, asked } = services(() => json(201, { token: 'short-lived' }))
    expect(await refusals([CORE, CH], ENV, ask)).toEqual([])
    const identity = 'https://identity.invalid/token?api-version=2&audience=npm%3Aregistry.npmjs.org'
    const exchange = 'https://registry.npmjs.org/-/npm/v1/oidc/token/exchange/package/'
    expect(asked).toEqual([
      { url: identity, method: 'GET', authorization: 'Bearer request-credential' },
      { url: `${exchange}@formancy%2fhealth-core`, method: 'POST', authorization: 'Bearer identity-1' },
      { url: identity, method: 'GET', authorization: 'Bearer request-credential' },
      { url: `${exchange}@formancy%2fhealth-ch`, method: 'POST', authorization: 'Bearer identity-2' },
    ])
  })

  // npm publishes the packages it trusts this workflow with and stops at the
  // first it does not, so one left out is a release in part. Every one is
  // asked for and named, whatever the one before it answered.
  test('names every package npm refuses, with what npm said', async () => {
    const { ask } = services((name) => (name.endsWith('health-core') ? json(201, { token: 'short-lived' }) : json(404, { message: 'package\nnot found' })))
    expect(await refusals([CH, CORE, '@formancy/health-document'], ENV, ask)).toEqual([
      '@formancy/health-ch: npm answered 404, package not found',
      '@formancy/health-document: npm answered 404, package not found',
    ])
  })

  // An answer that is no exchange -- a page from a proxy, a success with no
  // credential, a connection cut -- is a refusal, and never a pass.
  test('takes nothing but a credential for a yes', async () => {
    const answers = [
      () => new Response('<html>', { status: 200 }),
      () => json(201, {}),
      () => {
        throw new Error('socket hang up')
      },
    ]
    for (const answer of answers) expect(await refusals([CORE], ENV, services(answer).ask)).toHaveLength(1)
  })

  // A job without `id-token: write` has no address to ask, and npm's own
  // publish then says only that nobody is logged in.
  test('says where GitHub gives the job no identity', async () => {
    const { ask, asked } = services(() => json(201, { token: 'short-lived' }))
    expect(await refusals([CORE], {}, ask)).toEqual([`${CORE}: this job may ask GitHub for no identity, which takes id-token: write`])
    expect(asked).toEqual([])
    const refusing = services(
      () => json(201, { token: 'short-lived' }),
      () => json(403, {}),
    )
    expect(await refusals([CORE], ENV, refusing.ask)).toEqual([`${CORE}: GitHub gave this job no identity, answering 403`])
  })

  // The log of a public repository's run is public. What npm hands back can
  // publish the package for as long as it lasts.
  test('says no credential, whatever comes back', async () => {
    const { ask } = services((name) => (name.endsWith('health-core') ? json(201, { token: 'short-lived' }) : json(400, { token: 'short-lived' })))
    expect((await refusals([CORE, CH], ENV, ask)).join('\n')).not.toMatch(/short-lived|identity-\d|request-credential/)
    // Node quotes a header it will not send, the credential in it.
    const quoting = services(() => {
      throw new TypeError('Headers.append: "Bearer identity-1" is an invalid header value.')
    })
    expect(await refusals([CORE], ENV, quoting.ask)).toEqual([`${CORE}: no answer, TypeError`])
  })
})

describe('RELEASING.md’s command that has npm trust the workflow', () => {
  // npm checks none of it when it is set, and refuses the release that
  // comes. A package left out, or a workflow or an environment under
  // another name, is that refusal.
  test('names every published package, and the workflow and the environment that publish', () => {
    const blocks = fences(readFileSync(join(repo, 'RELEASING.md'), 'utf8')).filter(({ code }) => code.includes('npm trust github'))
    expect(blocks).toHaveLength(1)
    const { code } = blocks[0]
    const published = publishedPackages(repo).map(({ manifest }) => manifest)
    expect(
      /^for name in (.+); do$/m
        .exec(code)?.[1]
        .split(' ')
        .map((name) => `@formancy/${name}`)
        .sort(),
    ).toEqual(published.map(({ name }) => name).sort())
    const { publish } = readWorkflow(repo, '.github/workflows/release.yml').jobs
    const repository = /github\.com\/(.+)\.git$/.exec(published[0].repository.url)[1]
    expect(code).toContain(`npm trust github "@formancy/\${name}" --file release.yml --repo ${repository} --env ${publish.environment} --allow-publish`)
  })
})
