# Releasing

Releases are cut by [`.github/workflows/release.yml`](.github/workflows/release.yml)
and nowhere else. A release built on a laptop cannot carry provenance — the
attestation is a statement *by GitHub* about which workflow, at which commit,
produced a tarball, and only the workflow can make it.

The first release, 0.1.0, a developer preview, was cut on 19 October 2026:
rehearsed on the release commit, then tagged there, and published by the
tag's run. 0.2.0, the second, was cut the same way on 21 December 2026, its
tag's run publishing on its fifth attempt, as [Secrets](#secrets) says. Both
were published with a stored npm token. 0.3.0, the third, was cut on 26
December 2026 and published by the workflow's own identity
([npm's trust](#npms-trust)), on its tag's first attempt. The workflow
follows Formancy Report's, release report included (0011, as
formancy.ai-report 0014), without a server image, because there is no
server.

## Before the first release

The workflows read what only the maintainer can set, in the repository's
settings, which [`.github/REPO-METADATA.md`](.github/REPO-METADATA.md)
records and nothing in the repository can read:

| What | Where | Without it | On 19 October 2026 |
|---|---|---|---|
| npm's trust in `release.yml`, for every published package ([npm's trust](#npms-trust)) | each package's settings on npm, set within two days before the first release that uses it | a tag's run is red in `npm-identity`, beside the gates, and nothing is signed or published; a rehearsal does not ask | not used: 0.1.0 and 0.2.0 were published with a stored token ([Secrets](#secrets)). Set for all four packages by 26 December 2026, when 0.3.0 was published by it |
| The `npm` environment's deployment policy, tags `v*` alone | the environment's settings | any ref's `release.yml` that names the environment could publish | set |
| `CODECOV_TOKEN` | a repository secret, which `ci.yml` passes to `gates.yml` and `release.yml` never does | each package's coverage upload is skipped, visibly; nothing else changes, and a release does not read it | set |
| A public repository | the repository's visibility | npm refuses provenance ([Provenance](#provenance)) | public |

The last column was read with `gh api` on 19 October 2026 -- the
repository, its secrets, and the `npm` environment, its secrets and its
deployment branch policy -- and goes stale the day one changes. The
release report has run on GitHub on every pull request and every push to
`main` since it arrived, and the SBOM step on a runner first in 0.1.0's
rehearsal, then in its tag's run, `check` accepting the SBOM both times
([0011](docs/decisions/0011-a-release-report-is-derived-from-the-run-that-gated-it.md)).

## Cutting one

```bash
# 1. Bump every package to the new version (one number across all of them).
#    For 0.1.0 the manifests already say it, and this changes nothing.
node scripts/bump.mjs 0.1.0

# 2. Rename "## Unreleased" in CHANGELOG.md to the version's heading, dated
#    the day of the tag -- "## 0.1.0 — 2026-10-19" -- and say what is
#    knowingly missing; for 0.1.0 the section opens by saying what the
#    release is and what is not in it, as the README does. What the release
#    was tested with is the release report's, from the run that gates it;
#    the body carries it. A tag whose version has no section fails the
#    report job before anything is published.

# 3. Verify locally — the workflow runs these again, but finding out here is cheaper
pnpm build && pnpm typecheck && pnpm test:coverage && pnpm check:pkg && pnpm test:repo
pnpm lint && pnpm format:check
node scripts/verify-licenses.mjs
node scripts/dependency-licences.mjs
pnpm --filter @formancy/health-demo exec playwright install chromium firefox webkit   # once, the builds Playwright pins; WebKit runs on Linux alone
pnpm test:e2e:install                              # under Node, and in every browser this machine runs
node scripts/validator.mjs --java <path to java 17 or later>
pnpm --filter @formancy/health-demo test:browser   # every browser this machine runs
#    and, to read the report of what ran on this machine, "The release report"
#    below

# 4. Get the release commit onto main, through a pull request like any other.

# 5. Rehearse on it, then read the run, its release report and the body it built.
gh workflow run release.yml --ref main

# 6. Have npm trust the workflow with every package it does not yet, on the
#    day of the tag: "npm's trust" below. npm drops a trust no release has
#    used within two days.

# 7. Tag that commit and push the tag, and nothing else.
git tag -a v0.1.0 -m "Formancy Health 0.1.0"
git push origin v0.1.0

# 8. Once the release is on npm and GitHub, say so, through a pull request,
#    everywhere a sentence says, as of 17 October 2026, that nothing is
#    released or that a run has not happened: the README's Status; this
#    file's first paragraph, "Before the first release" and the line on
#    the publish job under "If a step after npm fails"; the architecture's
#    introduction (01), runtime view (06) and deployment view (07), and
#    the rows of verification (10) and risks and debt (11) that say the
#    report, the SBOM step or the publish job has not run on GitHub;
#    "npm's trust" below and .github/REPO-METADATA.md, that no release
#    had published through it; and 0011's register line on the
#    publish job (docs/release/limitations.json), restamped if 0011 changes.
```

Pushing the tag is what starts the release. Everything after that is the
workflow's job, until step 8, which is a change like any other.

## What the workflow does

In this order, so that every check on what would be published runs before
anything that cannot be taken back:

1. **`tag`: decides once whether this run publishes** — only on the push of a
   `v*` tag — and refuses a tag that disagrees with the manifests. A tag
   saying `v0.2.0` on a tree saying `0.1.0` would publish the wrong version
   under the right name, which cannot be fixed afterwards.
2. **`npm-identity`: npm must take the release's identity, beside the
   gates.** For every published package it makes the exchange `npm publish`
   will make, drops what npm gives it, and names each package npm refuses,
   with npm's answer. One npm does not trust this workflow with is red while
   the gates are still running, and not after the signatures and the
   packages before it
   ([0035](docs/decisions/0035-a-release-publishes-to-npm-by-its-own-identity-and-stores-no-token.md)).
3. **`gates`: the gates CI runs, from
   [`gates.yml`](.github/workflows/gates.yml)** — build, types, packaging,
   licences and the repository guards; each package's suite on a runner of
   its own; the install gate, which packs, installs and runs the tarballs,
   under Node and in the browsers ([0044](docs/decisions/0044-the-packed-packages-run-in-the-browsers-and-make-there-the-bytes-they-make-under-node.md)),
   and the getting-started guide's program beside them, and keeps them; and
   the validator gate, which fetches the pinned HL7 FHIR
   validator and guide packages from where their registers say and judges
   the corpus offline (0005); then the report job, which builds the release
   report of that run and the release body -- the version's changelog
   section and the report's summary -- and fails the run on any problem the
   report lists, and on a tag that is not the manifests' version, a version
   with no changelog section, or a body over the 125,000 characters GitHub
   accepts. Unlike CI, a release restores no Actions cache: a tag's run may
   restore one a main-branch run saved, and every job installs from the
   registry against the lockfile instead.
4. **What would be published is checked in three jobs one after the other**,
   each with `contents: read` and no secret, because the tool that makes the
   SBOM has dependencies nothing locks
   ([0037](docs/decisions/0037-the-sbom-is-judged-in-another-job-than-the-one-that-makes-it.md)).

   **`check`** holds the report and the tarballs to this run:
   - It refuses a report that is not this run's, green and whole: of
     another commit, run, release or version, partial, local, or with
     problems; and a report directory holding anything but the report and
     the body.
   - It refuses tarballs that are not at the release's version, that declare
     another licence field, that lack `LICENSE.md` or `NOTICE`, or that are
     not, byte for byte, the ones the report says the install gate
     installed and ran; and a body that is missing or too long.
   - It pins the sha256 of the report, the body and every tarball as its
     output.

   **`sbom`** makes a CycloneDX SBOM of what a consumer installs: the
   tarballs, installed by npm into a project of their own under
   `RUNNER_TEMP`, with no lifecycle script run and no peer, read by cdxgen
   with `--required-only`
   ([0011](docs/decisions/0011-a-release-report-is-derived-from-the-run-that-gated-it.md),
   as formancy.ai-report 0017). Nothing takes its word: it hands on that one
   file.

   **`check-sbom`** judges it, on a runner cdxgen never had:
   - It refuses a report or a tarball that is not the one `check` pinned.
   - It asks npm which packages an install of those tarballs holds.
   - It refuses the SBOM unless it names every published package at the
     release's version and every upstream package a consumer's install
     brings, each at the version the suites loaded, and exactly the packages
     npm answered; and pins it.

   None of the three installs the workspace: the checks import Node's
   built-ins alone, so nothing can read the workspace in place of what ships.
   Every job of a run can write to the run's artefacts, and neither cdxgen's
   own dependencies nor the closure npm resolves for the SBOM are locked. The
   pins are what tie what is published to what was checked.
5. **What cannot be taken back, only on a tag, in three jobs one after the
   other**, each with the one permission it needs
   ([0036](docs/decisions/0036-signing-npm-and-the-github-release-are-a-job-each.md)).
   Each refuses any file it downloaded that `check` or `check-sbom` did not
   pin, or pinned otherwise, and a report that is not this run's, green and
   whole, before it does anything else.
   1. **`sign`**, with an OIDC identity npm does not take, signs the SBOM,
      then the report's Markdown and JSON, with cosign, keylessly, and pins
      the signatures.
   2. **`publish`**, with the identity npm takes, publishes the tarballs
      `check` passed, with provenance and in dependency order, after holding
      each to the install gate's record in the report. It runs GitHub's own
      actions and one script, and nothing else, and is handed no token: npm
      exchanges the job's identity for a credential of each package.
   3. **`github-release`**, the one job that may write to the repository, and
      with no identity, creates the GitHub release with the report's body,
      and the SBOM, the report and the signatures `sign` pinned attached.

   No step in them carries a condition of its own: the job is the boundary.

`--access public` is about the registry's visibility of a scoped package;
`LICENSE.md` is what says what may be done with it.

## The release report

Every run of the gates ends in one, a release's included, and a release
attaches it signed ([`docs/release/`](docs/release/README.md) says what it
holds and what fails it). In short:
- which run it is;
- what that run was tested on -- the runtime dependencies (none today) and
  upstream `@formancy/*` as published, as the suites loaded them, as a
  consumer's clean install of the tarballs resolved them, and, apart, as
  the guide's project did; Node, npm, pnpm and TypeScript; the FHIR
  version, the validator the gate pins and the one it ran, with its Java;
- each package's results, held to every test file the checkout holds for
  it, a skip passing only where the validator job's run passed that test;
- the demo's browser gate, every pass it planned made and every check in
  it passed, in Chromium, Firefox and WebKit at the builds the installed
  Playwright pins, the same checks in each, and every row of
  `scripts/browsers.mjs`'s table held by its check; and the README's
  pictures of the demo walked again in Chromium, every scene
  `scripts/pictures/scenes.json` gives, each saying what it was taken
  saying ([0016](docs/decisions/0016-the-readmes-pictures-of-the-demo-are-taken-by-a-script-and-held-to-the-text-they-show.md));
- the install gate, each project held to what `scripts/install-hosts.mjs`
  plans, its page in each browser at the build Playwright pins, and the
  validator gate's verdict held to the registers;
- each tarball's built files against the `dist/` every job built;
- the release gates from [`gates.json`](docs/release/gates.json);
- the known limitations: the run's, then those the decision records state,
  from [`limitations.json`](docs/release/limitations.json);
- its problems, any one of which fails the run.

To build one on a machine, from that machine's own runs:

```bash
since=$(date -u +%Y-%m-%dT%H:%M:%SZ)
pnpm build
node scripts/validator.mjs --java <path to java 17 or later>
VALIDATOR_GATE_RAN=true pnpm test:repo                   # the guards, the registers' every case with them
pnpm exec turbo run test:coverage --force --summarize   # every package, fresh, with its wall time
pnpm --filter @formancy/health-demo test:browser        # the demo's browser gate, in every browser this machine runs
node scripts/pictures.mjs --check                       # the README's pictures, in Chromium
node scripts/install-test.mjs                           # the packed packages, in the same browsers
node scripts/release-report/collect.mjs --local --since "$since"
node scripts/release-report/report.mjs --local --allow-missing verify,install,validator
```

It writes `release-report/release-report.md` and `.json`, and exits 1 on any
problem. Every file it reads must be from after `--since` and from the one
run that wrote its suite's results, and every test file of a package must
have run: a report after one file run alone fails, by design. The guards
run after the validator gate, as above: guards that started before the
gate finished read an earlier gate's file, and are refused as another
run's. `--allow-missing verify,install,validator` is for the gates that
rest on those jobs' results, which `gates.json` names, since a job's
result exists only in a gates run; the guards', the install gate's and the
validator gate's own files are read whatever it allows. On a machine
without a Java, leave out the validator and its `VALIDATOR_GATE_RAN`: the
registers' cases that read its downloads skip, and are allowed by
`--allow-missing validator` alone, which the banner says; on one without
the browsers, leave out the browser gate, and the install gate, which
opens its page in them (0044), and add `browser`; and on one
that is not Linux, which runs no WebKit, add `browser` too: the files of
the browsers that ran are read and held all the same, as is the install
gate's record, which says it left WebKit out, and the banner says
the gate was allowed missing, WebKit's file with it (0014); the pictures'
check is the browser reader's too, and its file is read whenever it is
there (0016). The browser gate builds the demo itself, first; with its eight
passes in each browser in turn it ran, by its results files' start and
finish on a desktop on 18 October 2026 (Windows 11, Node 24.21.0), 51.0
and 51.4 s in Chromium and 85.1 and 76.1 s in Firefox, in two runs. A file that is
there from before `--since` is refused all the same -- run it again or
remove it. A release refuses a local report.

## Rehearsing

`gh workflow run release.yml --ref <branch>`, or **Run workflow** on the
Actions page, runs `tag`, `gates`, `check`, `sbom` and `check-sbom` on that
branch: every gate, the release report and body, the SBOM and every check on
it, on the report and on the tarballs, exactly as a tag would. It skips `npm-identity`, `sign`,
`publish` and `github-release`, so it has no identity and cannot publish or sign, and says nothing of whether
npm trusts the workflow; its jobs hold `contents: read` and nothing else. It names
the release `dry-run`. Its body uses the version's changelog section when
there is one and `Unreleased` otherwise, so a rehearsal on the release
commit renders the body that will be released.

Agents ask before dispatching it, and never tag or publish.

## If the run fails before `sign`

Nothing is signed or published until `sign` runs, so the tag names a
commit no release holds. Fix the cause on `main` through a pull request,
then move the tag to `main` and push it again:

```bash
git fetch origin
git tag -d v0.1.0
git push origin :refs/tags/v0.1.0
git tag -a v0.1.0 origin/main -m "Formancy Health 0.1.0"
git push origin v0.1.0
```

Where `npm-identity` alone is red, the cause is on npm and not in the
commit: set [npm's trust](#npms-trust) and run the failed job again, the tag
staying where it is.

Where `check-sbom` alone is red, and says the SBOM and the install differ in
the version of a package neither this repository nor formancy publishes, a
release of that package came between the two times npm was asked. Run the
`sbom` job again, which runs `check-sbom` after it; `check-sbom` by itself
would judge the same SBOM again.

Formancy Report's first tag stopped in `check` and was moved that way. Once
`sign` has started, a tag is never moved: Rekor and npm may already hold
what it named.

## If a step after npm fails

Only the GitHub release comes after npm. Run the failed `github-release` job
again, and nothing before it is.

If `publish` itself stopped after some of the packages, wait until
`npm view <name>@<version> dist.integrity` answers for each one it published,
then run the failed `publish` job again. `scripts/release/publish.mjs` skips
every version npm already holds with the same bytes, and refuses one npm holds
with other bytes. Before the registry answers for a version, `publish.mjs`
reads its 404 as a version npm does not hold and calls `npm publish` for it again, and what npm says to that
had not been seen by 26 December 2026. 0.1.0's took minutes: npm said of
each package, between 19:50:41 and 19:50:56 UTC that day, that it "may
take a few minutes to become available", and the registry dates each
0.1.0 between 19:51:32 and 19:53:29 UTC. 0.2.0's too: npm said the same
between 12:00:52 and 12:01:02 UTC on 21 December 2026, and dates each
0.2.0 between 12:02:13 and 12:03:01 UTC. 0.3.0's as well: npm said it
between 10:11:33 and 10:11:48 UTC on 26 December 2026, and dates each
0.3.0 between 10:12:53 and 10:13:49 UTC, after the GitHub release that
names them. Signatures are logged in Rekor
before npm is reached, and those entries stay even when a release never
happens. Signing was a part of `publish` until 23 December 2026, and
0.2.0's ran four times before npm took a package, so Rekor holds four
signatures of its SBOM and of each of its report's files, and the transparency log three provenance
statements of a health-core 0.2.0 npm then refused.

| Job and step | What cannot be taken back | Can fail on | Already done when it fails |
|---|---|---|---|
| `sign`: `sign-sbom` | a Rekor log entry | Sigstore | nothing published |
| `sign`: `sign-report` | a Rekor log entry each for the report's Markdown and JSON | Sigstore | the SBOM's signature |
| `publish`: `npm-publish` | each version number on npm, forever | the registry; any one of the packages | the signatures |
| `github-release` | nothing: a release can be edited or deleted | the GitHub API | npm |

By 26 December 2026 the publish job had published three times, 0.1.0 on
19 October, 0.2.0 on 21 December and 0.3.0 that day, and had failed three
times in `npm-publish`, each time at the first package, before npm held any
of 0.2.0 ([Secrets](#secrets)). Until 0.3.0 it was one job, which signed and
made the GitHub release too; 0.3.0's run was the first of the three, each
green at its first attempt. So neither path above, a `github-release` run
again or a `publish` run again over versions npm already holds, had run by
then: `scripts/workflows.test.mjs` holds the jobs' shape, and
`scripts/release/publish.test.mjs` what `publish` decides about a version the
registry holds.

## The demo on formancy.ai

Cloudflare deploys the demo at https://formancy.ai/health/ on every push
to `main`, through Workers Builds ([0012](docs/decisions/0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)), as formancy.ai-report 0018
deploys Report's Studio at https://formancy.ai/report/. Its Worker is
connected to this repository. It builds with `pnpm build` and deploys
with `node scripts/demo.mjs`, the two halves of `pnpm demo:deploy`, with
the settings in
[REPO-METADATA.md](.github/REPO-METADATA.md#the-demos-worker-on-cloudflare).
So the demo is main's, not the latest release's, and a release needs
nothing more for it.

`node scripts/demo.mjs` refuses:
- a checkout with changes;
- a Worker config in `apps/demo/wrangler.json` that is not the demo's;
- a missing build;
- a built page that asks for a file by an absolute path;
- a build that holds a `_headers` or `_redirects` of its own, and a header
  `_headers` cannot carry as `scripts/demo-headers.mjs` states it.

Then it writes `_headers` from `scripts/demo-headers.mjs`, for
https://formancy.ai/health/, at the root of what it uploads, beside the
build and the `THIRD-PARTY-NOTICES.txt` the build wrote, and deploys
with the pinned Wrangler, with the commit in
the deployment's message. The build before it stops on a letter that is
not the bytes [`docs/release/letter.json`](docs/release/letter.json)
registers, so a machine whose Node renders other bytes deploys nothing. A
failed build leaves the last deployment serving. Its log is on the
Worker's page in Cloudflare's dashboard, and nothing in this repository
reads it.

The browser gate measures the build under the path and the headers the
deploy writes, for the gate's own address, in CI's `browser` job; it
never reads the address. After a deploy, read the build's log on the
Worker's page: Cloudflare's machine is the first to render the letter on
its Node, and a build that stopped there -- "the letter health-corpus
rendered here is not the one docs/release/letter.json registers" --
deployed nothing, the last deployment still serving. Then check what the
address serves, by hand; nothing else does:

```bash
curl -sI https://formancy.ai/health | grep -i '^location:'      # /health/, the path with its slash
curl -sI https://formancy.ai/health/ | grep -i -E '^(content-security-policy|permissions-policy|referrer-policy|x-content-type-options|x-robots-tag|cache-control):'
curl -s https://formancy.ai/health/ | grep -o '<script[^>]*>'     # one line, the build's module: src="./assets/index-….js"
curl -s https://formancy.ai/health/ | grep -i -o -E '<(meta name="robots"|link rel="canonical")[^>]*>'   # one line, the canonical: href="https://formancy.ai/health/"
curl -s https://formancy.ai/health/THIRD-PARTY-NOTICES.txt | head -1   # Third-party notices
```

The headers should be `scripts/demo-headers.mjs`'s for
https://formancy.ai/health/, each once, and no `x-robots-tag` among them:
the demo asks to be indexed
([0018](docs/decisions/0018-the-demo-asks-to-be-indexed-and-names-formancy-ai-health-as-its-address.md)),
so one there was added by Cloudflare's zone, and keeps the page out of
every search. The page should name https://formancy.ai/health/ as its
canonical address and hold no `robots` meta, and hold the build's one
script and no other: a second, from `/cdn-cgi/` or inline, is one
Cloudflare added, which the policy refuses to run and `no-transform` asks
it not to add. Then open the page, choose a field in the list and press its
way to the form, change an answer, open one of the examples broken on
purpose, download each result and copy one, open the PDF, and follow the
footer's link to the notices.

By hand, from a clean checkout, with a Cloudflare login that can edit
Workers on formancy.ai's zone:

```bash
npx --yes wrangler@4.146.0 login     # once per machine
pnpm demo:deploy
```

`node scripts/demo.mjs --dry-run`, after `pnpm build`, does everything but
the upload, with no login. Agents run that, and never the deploy or the
login.

## Provenance

`npm publish --provenance` under `id-token: write` makes npm record a
[sigstore](https://www.sigstore.dev/) attestation binding each tarball to the
workflow run, the commit and the repository that built it. Anyone can check it:

```bash
npm audit signatures
```

**Requirements**: the repository is public, every manifest carries a
`repository` field matching it, and publishing happens from GitHub Actions.

## Signatures

The SBOM and the release report, as Markdown and as JSON, are attached to
the GitHub release, each with a `.sigstore` bundle beside it: cosign's
keyless signature, made by this workflow on the release's tag. The packages
on npm carry [provenance](#provenance) instead. To check one:

```bash
tag=v0.3.0
file="formancy-health-${tag}-sbom.cdx.json"   # or -release-report.md, or -release-report.json
url="https://github.com/sharkysan/formancy.ai-health"

curl -sSfLO "${url}/releases/download/${tag}/${file}"
curl -sSfLO "${url}/releases/download/${tag}/${file}.sigstore"
cosign verify-blob \
  --bundle "${file}.sigstore" \
  --certificate-identity "${url}/.github/workflows/release.yml@refs/tags/${tag}" \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \
  "${file}"
```

`Verified OK` says the file is, byte for byte, the one this repository's
release workflow signed on that tag. It says nothing of what the file
claims. A changed file is refused, and so is one signed on another tag,
which is why the identity is written out whole and not matched by a pattern.

On 23 December 2026, with cosign 2.5.2 and with 3.1.5, it verified all
three files of 0.1.0 and of 0.2.0; on 26 December 2026, with 3.1.5, all three
of 0.3.0, the first that cosign 3 signed. `scripts/workflows.test.mjs` holds the
command to the workflow's file, the repository and the names it attaches;
nothing here runs cosign on a published release again.

## npm's trust

The release stores no npm token. `npm publish` exchanges the `publish` job's
GitHub identity for a short-lived credential of one package, where npm has
been told that the package trusts a run of `release.yml`, in this repository,
in the `npm` environment
([npm's documentation](https://docs.npmjs.com/trusted-publishers),
[0035](docs/decisions/0035-a-release-publishes-to-npm-by-its-own-identity-and-stores-no-token.md)).
Renaming any of the three makes the release a stranger to npm.

**Set it on the day of the tag.** npm drops a trust whose first publish has
not succeeded within two days; one a release has used stays. It takes an
owner's npm login with two-factor authentication, npm 11.15 or later, and a
terminal: npm prints a link for the second factor and waits.

```bash
npm login
for name in health-ch health-core health-document health-questionnaire; do
  npm trust github "@formancy/${name}" --file release.yml --repo sharkysan/formancy.ai-health --env npm --allow-publish
  npm trust list "@formancy/${name}"
done
```

npm checks none of it when it is set. The first to ask is `npm-identity`, on
the tag, and it cannot see whether npm lets the workflow publish or only stage
a release for a person to approve: `--allow-publish` is what allows it. A
trust that expired, or names the wrong thing, is not changed but replaced:
`npm trust revoke "@formancy/<name>" --id <the id npm trust list gives>`, then
the command above.

**After the first release published this way**, and not before:

1. Read who npm says published it, with
   `npm view @formancy/health-core@<version> _npmUser`. For 0.2.0 that is a
   person's account; for 0.3.0, of each of the four packages, it is
   `GitHub Actions`.
2. Delete `NPM_TOKEN` from the `npm` environment and revoke it on npm.
3. In each package's settings on npm, under *Publishing access*, choose
   "Require two-factor authentication and disallow tokens".

0.3.0 was the first release of this repository published this way, on 26
December 2026: `npm-identity` passed beside the gates, and `publish` at its
first attempt. Of the steps above the first is done; the second and the third
are the maintainer's, and nothing here can see the third.
formancy.ai's 0.13.0 had tried to, four days after its trust was set: npm
answered 404 for every package, and the release went out by the token it still
held. Whether the two days were the cause is not known.

**A new package** is not on npm, and npm trusts a workflow only with a package
it holds. `npm-identity` is red until a person has published a first version by
hand, with two-factor authentication, and set the trust. That version has no
provenance, so it is a placeholder and not a release.

## Secrets

A release reads none. `CODECOV_TOKEN` is CI's alone.

`NPM_TOKEN`, a secret of the `npm` environment, published 0.1.0 and 0.2.0, and
nothing has read it since 23 December 2026. It was the least certain part of
both. On 21 December 2026, 0.2.0's tag found npm refusing the token set on
19 October, `401 Unauthorized`, in the `npm-token` job that checked it then,
and nothing was signed. The two granular tokens set in its place passed that
job -- `npm whoami` answered, and the check for a one-time password warned of
nothing -- and npm asked each for one, `EOTP`, at the first package `publish`
sent it, after the signatures: three attempts, re-running the failed `publish`
job, the tag staying where it was. The token set at 12:00 UTC published every
package. npm asks a granular token for a one-time password unless it was made
to bypass two-factor authentication, and targets 28 February 2027 to end
direct publishing with such tokens and expire them
([GitHub's changelog, 14 December 2026](https://github.blog/changelog/2026-12-14-npm-ending-bypass-2fa-direct-publishing-feb-28-2027-whats-next-ga/)).

The `npm` environment stays when the token goes. npm's trust names it, and its
deployment policy admits only `v*` tags, so a workflow pushed to any other
branch or tag is refused the environment, and by npm with it. The environment
and its policy are repository settings
([REPO-METADATA.md](.github/REPO-METADATA.md)), read with `gh api` on
19 October 2026. `scripts/workflows.test.mjs` holds that the two jobs name the
environment; nothing here can check that the policy is set.
