# 0031 — CI and the release run Node 26, and the install gate the lowest major a host may run

- **Status:** accepted; what `.github/node-version` holds is narrowed by
  [0034](0034-ci-names-the-lowest-node-26-it-may-run-and-not-the-major-alone.md)
- **Date:** 2026-12-22
- **Deciders:** Daniel Bacher
- **Verified by:** `scripts/workflows.test.mjs`, "the Node each job runs
  (0031)", in `pnpm test:repo`: every job of the gates, the release and the
  CLA check that runs Node, npm or pnpm sets Node up from
  `.github/node-version`, and the install gate from `.node-version`, which
  names the lowest major the root's `engines` admits; and every job that runs
  pnpm installs it before, by the one line that reads its version from the
  root `package.json`. `scripts/demo.test.mjs` holds that Cloudflare is given
  its Node by `.node-version` alone. That each job passes on its Node is the
  job's own run, on every pull request; the release's own jobs are not run by
  one.

## Context

CI tested and released Formancy Health on Node 22, which ends on 30 April
2027. Node 26 is the active LTS and is maintained until 30 April 2029.
formancy.ai and Formancy Report moved the same day (formancy.ai 0285,
formancy.ai-report 0107), and tools leave the older releases of 22 behind.

## Decision

- **`.github/node-version` holds 26, and every job that runs Node reads it,**
  but one. It is not at the root, where a hosting service takes a
  `.node-version` for its own.
- **The install gate runs `.node-version`, 22.** What a host installs is
  packed, installed, typechecked and run there, so what 26 has and 22 has not
  fails a pull request. It builds everything first, the demo among it, on the
  file Cloudflare's Workers Builds reads
  ([0012](0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)):
  the demo refuses a letter rendered in other bytes than the registered ones,
  so both majors are held to one letter.
- **npm installs pnpm, at the version the root `package.json` pins.** Node 25
  and later ship no corepack. Its install script is let run, by name: it puts
  pnpm's program where npm put a script, which Turborepo cannot start.
- **The floor stays `>=22.13.0`.**

The release's `tag` job set up no Node and read the version with whichever
the runner's image had; it reads the file now. And the demo's deploy copied
its build with `cpSync` and `errorOnExist`, which on Node 26 under Linux
refuses a directory it made itself, where Node 22 took it. It is not
asked for any more: the directory a deploy stages in is its own.

## Consequences

**What it buys.**
- **The suites run on a Node maintained for two more years,** the one the
  other repositories run.

**What it costs.**
- **The packages' suites run on 26 alone.** On 22 their packed code is
  typechecked and run by the install gate, which reaches what its consumers
  call and not every branch a suite does.
- **Two files name a Node.** The guard holds which job reads which.
- **The first release on 26 is the first time its own jobs run there:** the
  token's check, the SBOM and the publish.
- **npm checks pnpm by the integrity the registry states,** where corepack
  compared a signature with keys it carried, and failed when npm changed them.

## Alternatives considered

- **Every job on 26, the install gate too.** Nothing would then run on the
  floor the README promises, nor build the demo as Cloudflare does.
- **Every suite on 22 and 26.** Twice the runners, which four repositories
  share, for packages TypeScript already holds to the ECMAScript library.
- **The floor raised to 26.** A host on 22 or 24 would lose packages that run
  there, and both lines are maintained.
