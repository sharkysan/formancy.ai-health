# 0051 — Pin every workflow action to a commit, with the tag kept as a comment

- **Status:** accepted; GitHub's own actions, taken by tag under
  [0035](0035-a-release-publishes-to-npm-by-its-own-identity-and-stores-no-token.md)
  and [0036](0036-signing-npm-and-the-github-release-are-a-job-each.md),
  are pinned here
- **Date:** 2027-01-01
- **Deciders:** Daniel Bacher
- **Verified by:** `scripts/workflows.test.mjs`, "every workflow's actions",
  in `pnpm test:repo`: every `uses:` in `gates.yml`, `release.yml`,
  `ci.yml`, `cla.yml` and `security.yml` that is not a local reusable
  workflow is a full commit SHA, with the tag as a comment on the same
  line. Watched failing on 1 January 2027 with every Action still taken by
  tag, naming each, and again with `security.yml`'s first `checkout` put
  back to `@v7`; the pin was restored.

## Context

A tag is a pointer whoever owns the action can move. Until this record,
third-party actions in `gates.yml` and `release.yml` were pinned to a
commit, and so was the validator job's `setup-java`. GitHub's own, of its
`actions` organisation, were taken by tag: `actions/checkout@v7`,
`setup-node@v7`, `cache@v6`, `upload-artifact@v7`, `download-artifact@v8`.
`security.yml` pinned none: CodeQL's `github/codeql-action/*@v4` and
`actions/dependency-review-action@v5` among them. `release.yml` already
said why a tag is not enough: `sign` and `publish` run with an identity
that can sign and publish. The same pointer moves in CI, in the CLA check
and in `security.yml`, which runs on a pull request with
`security-events: write`.

On 1 January 2027 those tags, read from each action's repository, named:

- `actions/checkout@v7` → `3d3c42e5aac5ba805825da76410c181273ba90b1` (v7.0.1)
- `actions/setup-node@v7` → `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` (v7.2.0)
- `actions/cache@v6` → `55cc8345863c7cc4c66a329aec7e433d2d1c52a9` (v6.1.0)
- `actions/upload-artifact@v7` → `cf430e030ddbb5b0abf93d22962f4752f3646cd9` (v7.0.2)
- `actions/download-artifact@v8` → `9000827ccba6bdab643e8b6fd33ac0654aef8333` (v8.0.2)
- `github/codeql-action@v4` → `536ab0cf61cdc964bbc218ac93b5274e7c297b2c` (v4.39.7; `v4` is an annotated tag)
- `actions/dependency-review-action@v5` → `bbc44d14a204704ccc493733616cd1e93a0321ec` (v5.0.1; `v5` is a branch, not a tag)

The versions already pinned stay as they were: Codecov v7.1.1, setup-java
v6.3.0, cosign-installer v4.1.4, action-gh-release v3.0.6.

## Decision

**Every action in `gates.yml`, `release.yml`, `ci.yml`, `cla.yml` and
`security.yml` is pinned to a full commit SHA, with the tag kept as a
comment on the same line.** A local reusable workflow,
`./.github/workflows/gates.yml`, stays as it is: it is this repository at
the commit the run already checked out. Updating an action means reading
what changed and writing a new hash.

## Consequences

**What it buys.** A moved tag or branch no longer changes the code a
workflow runs. The pin is the same in CI, the release, the CLA check and
security, and the test fails on one that is not.

**What it costs.**
- **Updating an action is a person's reading**, of the diff between two
  commits, and a new hash. Dependabot can open that pull request; nothing
  here merges it.
- **The comment can drift from the SHA.** The test holds that a comment is
  there, not that it still names the commit the SHA is.

## Alternatives considered

- **Pin third-party actions alone, as before.** GitHub's own tags move
  too, and `publish` runs them with npm's identity. The exception was the
  debt.
- **Pin `security.yml` and leave CI on tags.** A pull request's CodeQL
  job writes security events; a moved `v4` would run there first.
- **Hold the comment to the tag the SHA still is.** That reading needs the
  network, which `pnpm test:repo` does not take.
