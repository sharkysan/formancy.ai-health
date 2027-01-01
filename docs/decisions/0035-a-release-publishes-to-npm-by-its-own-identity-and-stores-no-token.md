# 0035 — A release publishes to npm by its own identity and stores no token, and asks npm for every package before anything is signed

- **Status:** accepted; the release of [0011](0011-a-release-report-is-derived-from-the-run-that-gated-it.md) holds no npm token, and its `npm-token` job is `npm-identity`; narrowed by [0036](0036-signing-npm-and-the-github-release-are-a-job-each.md): `publish` signs nothing and makes no GitHub release, and runs no action but GitHub's; GitHub's own actions pinned to a commit by [0051](0051-every-workflow-action-is-pinned-to-a-commit.md)
- **Date:** 2026-12-23
- **Deciders:** Daniel Bacher
- **Verified by:** `scripts/workflows.test.mjs`, in `pnpm test:repo`: the
  release holds no secret and no npm token, two jobs name the `npm`
  environment, those two alone may have an identity, and one step reaches npm;
  and `scripts/release/trust.test.mjs`: what is asked of GitHub and npm, that
  every package refused is named and no credential is, and that the command in
  RELEASING.md names every published package, the workflow and the environment.
  What no test holds is that npm agrees: nothing here reads what npm was told,
  and no release had published this way by 23 December 2026.

## Context

0.1.0 and 0.2.0 were published with `NPM_TOKEN`, a granular token that skips
two-factor authentication, kept in the `npm` environment. npm refused one such
token at 0.2.0's tag and asked for a one-time password of the next two, after
the signatures ([RELEASING.md](../../RELEASING.md#secrets)). npm targets
28 February 2027 to refuse them all for direct publishing
([GitHub's changelog, 14 December 2026](https://github.blog/changelog/2026-12-14-npm-ending-bypass-2fa-direct-publishing-feb-28-2027-whats-next-ga/)).

What npm leaves a workflow that publishes by itself is
[trusted publishing](https://docs.npmjs.com/trusted-publishers): npm exchanges
the job's GitHub identity for a short-lived credential of one package, where
that package is set to trust the workflow's file, repository and environment.

Two things were known of it before it was built here, both on 23 December 2026:

- **npm says nothing where the exchange fails.** Read in npm 11.21.3 and run
  against a registry made up on one machine: it goes on with any token it
  finds, or stops with `ENEEDAUTH`. With two packages and only the first
  trusted, the first was published and the second was not. formancy.ai set its
  trust on 1 November 2026, and its 0.13.0 on 5 November was answered 404 for
  every package and published each with the token it still held.
- **A trust npm has not seen used expires after two days**, npm's documentation
  says. formancy.ai's was four days old. That this is why it was refused is
  likely, and not shown.

## Decision

**The release holds no npm token.** `publish` runs `npm publish` with the
job's identity and nothing to fall back to, so a refusal is an error.

**`npm-identity` asks first.** Beside the gates, on a tag alone and in the
`npm` environment, `scripts/release/trust.mjs` makes the exchange `npm publish`
will make, for every published package, drops what it is given, and is red with
the name of each package npm refuses and npm's answer. `publish` waits for it.

## Consequences

**What it buys.**
- Nothing is stored that can publish, expire or be read by another workflow.
- A package npm does not trust is known in the first minutes of a release, and
  not after the signatures and the packages before it.

**What it costs.**
- **Every step of `publish` can now ask for the identity**, where the token was
  handed to the npm step alone: the action that installs cosign and the one
  that makes the GitHub release among them. Both are pinned to a commit, and
  GitHub's own actions are too ([0051](0051-every-workflow-action-is-pinned-to-a-commit.md)).
  `npm-identity` runs no action but GitHub's.
- **The first release this way must follow the trust within two days**, and a
  person sets it for each package on npm.
- **npm's exchange is called by this repository too**, and not by npm alone. If
  npm changes it, `npm-identity` is red with nothing wrong, and stops a release.
- **A yes is not the whole answer**: a trust that allows staging alone may be
  taken there and refused at the publish.
- **A new package needs a first version published by hand**, since npm trusts a
  workflow only with a package it holds.
- **A rehearsal shows none of it.** The environment admits `v*` tags alone.

## Alternatives considered

- **The identity first, and the token where it fails.** Nothing would have to
  be right the first time. It is what formancy.ai ran, and the reason nobody
  saw the exchange fail; and it ends when npm refuses the token.
- **`npm stage publish`, approved by a person.** It keeps a person's second
  factor on every release, and works with a token after February 2027. The
  release would end unpublished, waiting, and the GitHub release that follows
  npm would come before npm has the packages.
- **`npm publish` alone, without asking first.** Less to maintain. It finds an
  untrusted package after the signatures, one at a time, and leaves a release
  in part.
- **npm in a job of its own**, signing and the GitHub release in others. No
  action but GitHub's would then share a job with the identity npm trusts. It is
  the better boundary, and moves what 0011 keeps in one job, on a path only a
  release runs; left for a change of its own.
