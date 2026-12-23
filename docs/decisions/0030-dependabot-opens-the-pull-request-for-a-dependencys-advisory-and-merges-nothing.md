# 0030 — Dependabot opens the pull request for a dependency's advisory, and merges nothing

- **Status:** accepted; how many of its pull requests stand open at once is
  bounded by [0033](0033-dependabot-is-asked-for-at-most-three-open-pull-requests-an-ecosystem.md)
- **Date:** 2026-12-22
- **Deciders:** Daniel Bacher
- **Verified by:** `scripts/dependabot.test.mjs`, in `pnpm test:repo`: the
  bot's commits pass the CLA check and a stranger's beside them do not; no
  step a pull request starts needs a secret without skipping itself where
  there is none; the directory the configuration names holds the lockfile; a release waits a week everywhere; a range that
  admits a release is not raised; nothing is ignored whole; and upstream
  and TypeScript are left where they are. Each watched failing with the
  thing it holds undone. That the repository's setting is on, and what
  GitHub opens, are GitHub's, and no test here holds them.

## Context

GitHub's alerts were on here and nothing followed from one: an alert is a
line on a page somebody has to open. None stood open on 22 December 2026,
when Formancy Data had five and Formancy Report two, one of them critical in
each. No bot had ever opened a pull request here.

formancy.ai decided the same day to have Dependabot open one
([formancy.ai 0284](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0284-dependabot-opens-the-pull-request-for-a-dependencys-advisory-and-merges-nothing.md)),
and the four repositories keep one way of working. Its commits are a bot's,
which the CLA check here refuses unless the bot is on record as a machine,
with a reason
([formancy.ai 0098](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0098-the-cla-is-checked-in-the-repository.md)).

## Decision

**Dependabot opens the pull request, and what is merged is decided as
before.**

- **A security fix comes at once,** by the repository's setting. Nothing in
  `.github/dependabot.yml` delays one or keeps one back.
- **Ordinary updates come on Mondays,** of releases that have been out a
  week: the minor and patch ones in one pull request, Angular's together,
  the lint tools' together, and each other major alone. For the packages and
  the GitHub Actions; this repository builds no image.
- **Upstream is not offered.** `@formancy/*` is adopted by hand, at an exact
  release, with a line that says why. Nor is a TypeScript past 6.0 or a
  major of Node's types. Each is ignored by the kind of update, which leaves
  a security fix alone; ignored by name, that would be held back too, in
  silence.
- **The bot is exempt from the CLA by its own address,** and nobody else is.
  Whoever adds a commit to its pull request under an address of their own is
  checked as anybody is.

## Consequences

**What it buys.** An advisory becomes a pull request with every gate run on
it, and not a page to remember.

**What it costs.**
- **A pull request a week that somebody reads,** and a run of every gate for
  it.
- **Its pull requests can be right and red.** One that moves a tool the
  validators or the PDF are proved with needs its evidence made again. That
  is the intent: the follow-up is part of the change.
- **A security fix is red on the day it is published.** pnpm refuses a
  lockfile that holds a release less than 24 hours old, and Dependabot
  offers a fix without waiting for that. The gates pass when they are run
  again the next day, and nothing runs them again by itself.
- **It may not reach what a parent pins.** GitHub's documentation does not
  say what it does for pnpm where a dependency pins the vulnerable version, so an alert with no pull request is
  still a page to open.
- **The CLA check believes a commit about its author,** as before: one made
  in the bot's name passes. What is merged is still read by a person.

## Alternatives considered

- **Renovate.** As much, and more finely. A second app with write access to
  the code, where Dependabot is GitHub's own and has the alerts already;
  with both, every pull request comes twice.
- **Merging a green one by itself.** Nothing on GitHub requires the gates
  here, and a dependency is somebody else's code arriving with the
  project's name on it.
- **Exempting whoever opens the pull request.** A commit anybody pushed onto
  the bot's branch would come in under its name.
