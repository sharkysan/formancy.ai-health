# 0037 — The SBOM is judged in another job than the one that makes it

- **Status:** accepted; splits the `check` job of [0011](0011-a-release-report-is-derived-from-the-run-that-gated-it.md) in three
- **Date:** 2026-12-23
- **Deciders:** Daniel Bacher
- **Verified by:** `scripts/workflows.test.mjs`, in `pnpm test:repo`: cdxgen, and
  anything else npx fetches, runs in `sbom` alone; that job has no output, and
  only `check-sbom` waits for it; what `check-sbom` downloads, that it holds the
  report and the tarballs to `check`'s pin first, and where the lockfile it holds
  the SBOM to comes from; and `scripts/release/pins.test.mjs`: an artefact of two
  files or none is refused, and a tarball written again. The commands of the
  three jobs and the first of `sign` were run on 23 December 2026, each job in a
  container of its own, on 0.2.0's report and tarballs. No runner of GitHub's had
  run the three jobs by then.

## Context

[0011](0011-a-release-report-is-derived-from-the-run-that-gated-it.md)'s `check`
job pinned the report and the tarballs, ran cdxgen, and then checked the SBOM
cdxgen had made. cdxgen comes from npm at an exact version, but nothing locks
what it depends on, so a release takes whatever npm serves that day. It ran in
the same workspace as what judged it: it could have replaced
`scripts/release/pins.mjs`, or npm's lockfile, which the SBOM is held to.

Run that way, a cdxgen that added a package to its SBOM and put a `pins.mjs` of
its own in the workspace had that SBOM pinned, and `sign` would have signed it.
A process that took over the runner could have written the pin of the tarballs
too. Nothing suggests that either has happened.

## Decision

**Three jobs take the place of `check`, one after the other**, each with
`contents: read` and no secret.

| Job | Does | Runs that nothing locks |
|---|---|---|
| `check` | holds the report and the tarballs to this run, and pins them | nothing |
| `sbom` | installs the tarballs, and makes the SBOM | cdxgen |
| `check-sbom` | holds the SBOM to the report and to an install, and pins it | nothing |

**Nothing rests on `sbom`'s word.** It has no output. It hands on one artefact,
which `check-sbom` reads whole and refuses unless it is one file.

**`check-sbom` trusts what `check` pinned, and nothing the job between them could
have written.** `sbom` can write every artefact of the run again, as any job can,
so the report and the tarballs are held to the pin first. The lockfile is npm's
own, written in `check-sbom` for the same tarballs with `--package-lock-only`,
which unpacks no package. For 0.2.0's tarballs it was byte for byte the one a
whole install wrote.

## Consequences

**What it buys.**
- A cdxgen gone bad can make an SBOM that is refused, and no more: it runs on a
  runner nothing else runs on, after the tarballs are pinned.
- An SBOM that names a package the release does not bring, or leaves one out,
  does not reach a signature, whoever made it.

**What it costs.**
- **Two more jobs**, and a second question to npm. A dependency published within
  a range between the two makes the lockfile and the SBOM differ, and the
  release stops until `sbom` is run again ([RELEASING.md](../../RELEASING.md#if-the-run-fails-before-sign)).
- **What the SBOM says of a package beyond its name, its version and what it
  depends on is still cdxgen's word**: a licence or a hash in it is held to
  nothing.
- **npm itself is taken as it comes with Node**, and what it resolves is the
  registry's answer.

## Alternatives considered

- **cdxgen before `check`, whose one job then checks everything.** One job fewer.
  It could write the report and the tarballs again before anything pinned them,
  and a report agrees with whatever it was written with.
- **cdxgen as a locked dependency of the workspace.** What it depends on would be
  held to the lockfile, and what runs would still share a workspace with its
  judge. It would also bring those dependencies into every install, and into
  Dependabot's pull requests.
- **The lockfile `sbom` wrote, handed on beside the SBOM.** It would agree with
  any SBOM made by whoever could write both.
