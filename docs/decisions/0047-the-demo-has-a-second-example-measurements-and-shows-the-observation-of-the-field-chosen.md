# 0047 — Give the demo a second example, measurements, and show the Observation the chosen field's answer is in

- **Status:** accepted; its cost that a form of the visitor's own has no Observations taken away by [0048](0048-a-visitor-says-which-fields-of-their-own-form-are-observations-at-the-field-and-the-package-judges-it-before-the-dialog-closes.md)
- **Date:** 2026-12-25
- **Deciders:** Daniel Bacher
- **Verified by:** the demo's suite and its browser gate, which CI runs on
  every pull request, and the validator gate:
  - **`apps/demo/src/observed-journey.test.tsx`**, with axe -- the
    measurements as they open, in each language, every Observation the
    corpus's entry of its name; which one a field's answer is in, at the lines
    that say it, and what it says at a glance; an answer changed, left out and
    refused; and a field that is none.
  - **`apps/demo/src/build/plugin.test.ts`** -- the build stops when the page
    makes other bytes of the measurements than the corpus holds.
  - **`apps/demo/scripts/gate-observed.mjs`**, in every pass of the journey --
    the same in a browser, a number typed over a letter at a time among it.
  - **`apps/demo/src/program.test.ts`** -- the program of the measurements run
    by Node: the Questionnaire and each Observation the page shows, byte for
    byte.
  - **The validator gate**, on `scripts/validator/demo-vitals.mjs`'s form,
    response and three Observations, held to R4's profiles of a body weight, a
    body height and a blood pressure.

  Watched failing on 25 December 2026: 24 faults planted one at a time in the
  page, four caught only once their cases were added. Before it was merged, a
  reviewer who had not built it criticised it as a design and tried it as a
  developer new to it, by keyboard alone and on a phone, and another reviewed
  what it says and does. What they found is in the page and in the cases now,
  with 33 more faults planted, one caught only once its case was added, and
  the first of them looked again; what was left is below.

  **Not mechanically enforced:** that a developer understands from the page
  that the codes are theirs to give.

## Context

[0043](0043-the-answers-a-host-says-are-observations-are-taken-out-of-a-completed-response-each-by-its-code-and-in-its-unit.md)
and [0046](0046-a-group-the-host-names-with-its-components-is-one-observation.md)
take answers out of a response as Observations, and the demo showed nothing of
it: its one form is a referral, which measures nothing. Codes added to the
referral would have said that it does.

The page shows, beside a field, what is made of it. For an Observation that is
the question a developer has: which one did this answer become, and what does it
say?

## Decision

- **A second example, whole:** a weight, a height, a blood pressure and a
  remark, with the codes and units a synthetic host gives them. The remark is no
  observation, so that the page has a field to show that of.
- **A result of its own, "Observations":** for the field chosen, the one its
  answer is in. A number of a blood pressure leads to its component, the group
  to both. Above the JSON stands what it says: the code, and each value in its
  unit. Under it stands who made it, of what, and that the code and the unit are
  the call's to give.
- **A field that is none is no failure.** It says that the call does not name it,
  and leads to its answer. Where the response is refused, the reason stands in
  the place of the Observation, since that is where somebody typing looks; and
  under another field's name it says which field it is of.
- **The program goes on to the Observations,** of the example's own answers and
  never of what was typed: which call makes them, of what, and what is the
  application's to say.
- **Each is a file of its own,** as `toObservations` hands them back. No Bundle
  is put around them, which no package makes.
- **Beside the form it is the result shown:** a number typed changes a line. One
  of the blood pressure's cleared says that its value is missing, the height
  cleared that there is no Observation. The lowest value of each number is 0
  and none that a body has, since 1 and 14 on the way to 141 would each be
  refused.
- **The Questionnaire's read-out says what it reads:** an item's code, its unit,
  and what becomes of its answer. The list has columns for the code and the
  unit where a form has any, and one for a condition where it has one; two
  versions compared say which of the three changed.
- **No CH ORF document and no letter:** nobody is referred with measurements.

## Consequences

**What this buys.** What the packages do with a measurement can be tried in a
minute, with a number of one's own.

**What it costs.**

- **A form of the visitor's own has none.** Its fields' codes would have to be
  given on the page, and a dialog for that is not built.
- **The page's script is some twenty-six kilobytes larger.**
- **A code's name stands in English** in every language of the page, as LOINC
  has it: a translation would be ours.
- **A number refused on the way flashes a failure** in a form of the visitor's
  own whose numbers have a lowest value: everything is made again at each digit
  (0038). To wait until somebody has finished typing is not built.
- **Another example opened starts at its list,** at its first answers, as every
  one does: what was typed into the one before is gone.

**What it forecloses.** Nothing.

## Alternatives considered

- **Every Observation in one list.** Rejected: it would be the one result that
  does not follow the field chosen.
- **A Bundle of them.** Rejected: the page shows what the packages make.
- **Codes on a field of the referral.** Rejected: it measures nothing.

## Older records

- [0012](0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)
  still decides what the demo is and where; it opens a second synthetic form.
- [0013](0013-the-demo-reads-its-questionnaire-out-from-the-bytes-it-shows-and-renders-no-questionnaire.md)
  still decides what the read-out reads from; it reads three things more.
