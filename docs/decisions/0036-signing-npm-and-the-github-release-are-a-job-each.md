# 0036 — Signing, npm and the GitHub release are a job each, with the one permission each needs

- **Status:** accepted; narrows [0035](0035-a-release-publishes-to-npm-by-its-own-identity-and-stores-no-token.md), and splits the `publish` job of [0011](0011-a-release-report-is-derived-from-the-run-that-gated-it.md) in three; GitHub's own actions pinned to a commit by [0051](0051-every-workflow-action-is-pinned-to-a-commit.md)
- **Date:** 2026-12-23
- **Deciders:** Daniel Bacher
- **Verified by:** `scripts/workflows.test.mjs`, in `pnpm test:repo`: what each
  job may do, which two name the `npm` environment, that those two run
  nothing but GitHub's own actions and one script, the order of the three,
  what each downloads, where to, and refuses; and
  `scripts/release/pins.test.mjs`: a signature changed, missing or added
  between the jobs is refused, and a file that came with the SBOM. The commands
  of `sign` and `github-release` were run on one machine on 23 December 2026,
  with cosign 3.1.5, a key and no network. No release had run the three jobs by
  then.

## Context

[0035](0035-a-release-publishes-to-npm-by-its-own-identity-and-stores-no-token.md)
has npm take the `publish` job's GitHub identity in place of a stored token.
GitHub gives an identity to a job, so every step of it may ask for one. That job
also ran the action that installs cosign and the one that makes the GitHub
release, neither of them GitHub's or this repository's, and it might write to
the repository. Any of its steps could have published to npm. 0035 named a job
of npm's own as the better boundary and left it for this.

## Decision

**Three jobs take the place of `publish`, one after the other.**

| Job | May | Runs of somebody else's |
|---|---|---|
| `sign` | ask for an identity, in no environment | cosign and the action that installs it |
| `publish` | ask for an identity, in the `npm` environment | nothing: GitHub's own actions and `publish.mjs` |
| `github-release` | write to the repository, with no identity | the action that makes the release |

npm trusts this workflow in the `npm` environment alone, so it refuses the
identity `sign` can ask for.

**What passes between them is pinned**, as what `check` passes on already was.
`sign` writes the sha256 of each signature as its output, and `github-release`
attaches none that differs.

**No artefact is fetched over the checkout.** The SBOM's was, until now. Any job
of a run can write any artefact, and cdxgen, whose dependencies nothing locks,
runs in the job that uploads that one: a `scripts/release/pins.mjs` beside the
SBOM would have replaced the script that judges it, in the job that signs. Run
on one machine that day, such an artefact had `sign` sign another SBOM, and is
refused now. Each goes into a directory of its own name, is read whole, and is refused for a file
nobody pinned; and what the release attaches is named in full, not by a pattern.

## Consequences

**What it buys.**
- No action of somebody else's shares a job with an identity npm takes, or has
  both an identity and the right to write to the repository.
- A GitHub release that fails is made by running `github-release` again, and
  npm is not asked again. A `publish` run again signs nothing again: 0.2.0's
  four attempts left four signatures of each file in Rekor.

**What it costs.**
- **Two more jobs**, each fetching what it needs and holding it to the pins, and
  one more thing to pin.
- **A path no rehearsal runs has changed**, together with the identity of 0035
  and the first use of cosign 3. The next release runs all of it first.
- **`sign` can still sign anything as this workflow**, and so could a changed
  cosign action. Its commit is pinned, and a person reads what changed.
- **GitHub's own actions are pinned to a commit**, in `publish` too, as
  they are everywhere here
  ([0051](0051-every-workflow-action-is-pinned-to-a-commit.md)).

## Alternatives considered

- **npm alone in a job, signing and the GitHub release together after it or
  before it.** One job fewer. Together before npm, a GitHub release would name
  packages npm does not have yet; together after it, npm would have versions
  whose report nobody signed; and either way the action that makes the release
  could sign.
- **The one job, with its actions pinned and read.** Nothing would change
  before the next release. The pin says which code runs, and not that it may
  publish.
- **Steps that drop the identity before an action runs.** GitHub hands a step no
  way to take a permission from the next.
