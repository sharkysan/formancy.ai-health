# 0042 — Move the packages, the demo and the lint rules to formancy 0.17.0, and stand the demo in its light room

- **Status:** accepted
- **Date:** 2026-12-24
- **Deciders:** Daniel Bacher
- **Verified by:** every package's suite, the demo's suite and its browser
  gate, the install gate, `pnpm test:repo` and the pictures' check, on
  formancy 0.17.0:
  - **`apps/demo/scripts/gate-page.test.mjs`** -- the room read from the
    installed `room.css`, drawn for a light scheme, every colour of the
    workbench's set to one of its own; and the browser gate, which holds the
    page to it as each browser computes it, and the contrast of every text in
    view.
  - **`apps/demo/src/styles.test.ts`** -- no colour and no variable of the
    page's own, as before.
  - **`packages/health-questionnaire/src/response.test.ts`** -- an answer
    formancy set aside is refused where it stands, at the top of a submission
    and in a row.

  Compared on 24 December 2026, 0.15.0's packages with 0.17.0's: every table
  and pattern `@formancy/spec` exports is the same, but for one function more,
  `matchFields`; a field's type is the same; and the code of `@formancy/core`'s
  that says what an answer is and what a rule hides is the same, line for line.

  **Not mechanically enforced:** that the page is pleasant to work in all day.

## Context

formancy 0.17.0 turns its room round: white sheets on a tinted ground, one
violet for what a person acts on, because what is made there is a form on
white paper and somebody reads in it all day
([formancy.ai 0292](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0292-the-room-is-light-and-has-one-accent.md)).
The demo wears that room by importing it
([0015](0015-the-demo-wears-formancy-ais-room-imported-from-formancy-0-6-0-and-the-packages-read-forms-through-the-same-release.md)),
so the release moves every colour of the page, and none of its rules. Rules
written for a dark ground put a field on the ground's colour, where it looked
switched off, and what was chosen on white, where nothing told it from the rest.

The same release checks a form in time that no longer grows with the square of
its mistakes, which the demo's bounds were drawn against
([0039](0039-the-demo-opens-a-form-of-the-visitors-own-read-in-the-page-and-kept-nowhere.md)).

## Decision

- **Every `@formancy/*` package of formancy's is at 0.17.0 exactly:** the spec
  the packages read forms through, the demo's engine, renderer and themes, and
  the lint rules.
- **The room's colours have one part each on the page.** What is read or typed
  in stands on a white sheet: the list, the result, a field, a dialog. The
  tinted ground is behind the sheets, and the form's paper lies on it. What
  stands at a sheet's edge, its head and its foot, has the panel's colour.
  `--chosen` is under what is chosen, the row and the JSON's lines alike, so
  that the two are seen to belong together; `--on-client` is on the violet.
- **A submission that holds an answer formancy set aside is refused as before,**
  and from 0.17.0 on in a row too. A draft resumed after its form changed keeps
  the answer to a question that is gone under `__orphaned`. This form's
  Questionnaire has no item for it, so it is refused as `unknown` at the object
  that holds it, and not left out: whether it may go is the host's to say.
- **The release waited its day,** as every release does here: pnpm excuses none
  from its minimum release age. pnpm wrote the excuses into the workspace by
  itself when it was asked for the new versions, and they were taken out.

## Consequences

**What this buys.** One look with formancy.ai's admin, and with Formancy Data's
pages. A chosen field and its lines are one colour on both sides of the page.

**What it costs.**

- **The README's pictures and every description of the dark page changed.**
- **An export of a resumed draft needs the host to decide.** Taking
  `__orphaned` out of the submission, at the top and in each row, is what lets
  it through.
- **The page is light for everybody.** Whoever asks their system for dark gets
  a light page: the room has one scheme.

**What it forecloses.** Nothing.

## Alternatives considered

- **The dark room kept, by a copy of 0.16.2's file.** Rejected: 0002 copies
  nothing, and the family would have two looks.
- **The release's day skipped, since it is formancy's own.** Rejected: the day
  is for finding out that a release is not what its author made.
- **The demo's bounds on a form raised, now that the check is quick.** Not done
  here: they hold for drawing the page too, and each is a number to measure.

## Older records

- [0015](0015-the-demo-wears-formancy-ais-room-imported-from-formancy-0-6-0-and-the-packages-read-forms-through-the-same-release.md)
  still decides that the room is imported, and where; what it says of a dark
  ground is of the releases before.
- [0020](0020-formancy-0-15-0-throughout-and-forms-of-spec-versions-5-to-7-refused-whole-until-a-decision-maps-them.md)
  and [0022](0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md)
  still decide which spec versions are mapped: 0.17.0 reads the same seven.
