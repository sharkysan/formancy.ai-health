# 0027 — A time's or an instant's precision is the width its values are written at, and a time with a fraction is refused

- **Status:** accepted
- **Date:** 2026-12-20
- **Deciders:** Daniel Bacher
- **Supersedes in part:** [0022](0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md),
  its refusal of a field's `precision`.
- **Extends:** [0006](0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md),
  which writes a formancy value as the FHIR value of its item's type,
  once for a bound, a condition's literal and an answer, and
  [0007](0007-a-formancy-submission-is-a-questionnaireresponse-of-the-same-mapping-refused-whole-where-an-answer-cannot-be-one.md)
  and [0025](0025-a-fields-default-is-what-its-item-starts-with-written-as-the-answer-it-is.md),
  whose answers and defaults are written by it.
- **Verified by:** the questionnaire package's suite, the demo's and
  `pnpm test:repo` on 20 December 2026, and the validator gate run here
  the same day. Each case below was watched failing first, at the
  precision, refused ("nothing in the resource says what it says, and
  nothing here approximates it"); each fault planted after it was put
  back, its file compared byte for byte before and after:
  - **`packages/health-questionnaire/src/items.test.ts`**, in the `test`
    job -- a time's precision of 1, 3 or 9 digits is refused at it; a
    time to the second is bounded as written, and an instant's bound keeps
    its fraction, a trailing zero included; a default is at the width,
    and one of another width is refused at it as `grammar`; the item
    holds nothing of the width, and is the one of the field without a
    precision. With the refusal of a time with a fraction taken out, its
    three cases failed; with a time to the second padded as a minute is, the
    bounds', the default's, the literal's and the answers' cases failed.
  - **`packages/health-questionnaire/src/answers.test.ts`** -- an answer
    to the second, and one to nine digits of a second with its trailing
    zero, are written as given; one of another width is refused as
    `grammar`, and a day the calendar lacks as `calendar`.
  - **`packages/health-questionnaire/src/conditions.test.ts`** -- a rule's
    literal at the width is the enableWhen's answer as written; one of
    another width is refused at the rule as `grammar`.
  - **`scripts/validator/corpus.test.mjs`**, in `pnpm test:repo` -- each
    width the package writes a time or an instant at, derived by offering
    both types every precision formancy has, is held by a field of the
    corpus with that precision. Failed before the intake held one
    ("expected [ 'datetime to the second', …(2) ] to deeply equal []").
  - **The validator gate**, `scripts/validator.mjs` and the `validator`
    job -- the intake's time to the second and its date and time to the
    millisecond, each with its bounds, default, rule and answer at that
    width, and a date and time to the second the urgent response answers,
    are accepted against SDC 4.0.0. Validator 7.0.2, run here on Java 25
    against the registered packages, judged the corpus's 53 resources as
    it expects.
  - **The demo's suite** -- the intake read out holds the new item on the
    contact page and the literal with its milliseconds.

## Context

From spec version 6 a formancy `time` or `datetime` may declare
`precision`, "an integer from 0 to 9: how many digits follow the seconds"
(formancy.ai 0238). Without it a time is `HH:MM` and a date and time
`YYYY-MM-DDTHH:MM:SSZ`; with 0, a time is `HH:MM:SS`; with n, both carry
n digits after the seconds. "Every answer to one field has its one
width": formancy's engine refuses an answer of another, its validator a
bound of another (`bounds.width`), and its publish check a rule's literal
of another. `@formancy/spec`'s `validateSchema`, which this package reads
forms through, lets a default and a literal of another width through
(probed on 0.15.0 on 20 December 2026). One function of formancy's,
`temporalShapeRegExp(type, precision)`, gives each width's pattern.
[0022](0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md)
refused it by name.

R4's time is `([01][0-9]|2[0-3]):[0-5][0-9]:([0-5][0-9]|60)(\.[0-9]+)?`
and its dateTime ends the same way before its zone, both in R4's own
StructureDefinitions. Probed with validator 7.0.2 offline on 20 December
2026: every time with a fraction is refused, at one digit and at nine
(`Type_Specific_Checks_DT_Time_Valid`, "The time '10:00:00.1' is not a
valid time"); a dateTime with one digit or nine is accepted, and a
`minValue` with a fraction bounds an answer. R4 has no element for a
width: its `regex` extension, allowed on an item, is deprecated in the
extensions package the validator loads, and the validator reads it on a
string answer alone, neither on a time nor on a dateTime (measured the
same day).

## Decision

- **A precision is the width a field's values are read and written at**:
  its bounds, its default, a rule's literal comparing with it, and every
  answer, each held to formancy's own `temporalShapeRegExp` and written as
  it is -- a time to the second as `HH:MM:SS`, an instant's fraction digit
  for digit, a trailing zero kept. One function writes them all
  (values.ts), as for a field without a precision.
- **One of another width is refused** as `grammar`, at the default, the
  rule or the answer; a bound of another width formancy's validator
  refuses first.
- **A time's precision of 1 to 9 is refused, at it**, as `unmapped`:
  every answer would be a time the validator refuses.
- **The item says nothing of the width**, as it says nothing for a field
  without a precision.
- **The corpus's intake holds a time to the second and a date and time to
  the millisecond**, each with its bounds, default, rule and answer, and
  **a date and time to the second** on the contact page, which the urgent
  response answers. The corpus's guard derives each width the package
  writes and holds the corpus to them.

## Consequences

**What it buys.**
- A form whose times are taken to the second, or whose instants to a
  fraction of one, is exported, when nothing else in it is refused, and
  every value of it is written with the digits formancy holds.
- formancy's width is checked by formancy's own function, not a copy of
  its patterns.

**What it costs.**
- **The Questionnaire does not say the width.** A renderer working from
  it alone takes a time or an instant of any width R4 allows, as it does
  for a field without a precision, whose minute or whole second the item
  does not say either; the response the package writes holds only
  answers at the width.
- **A time to a fraction of a second is refused**, though R4's grammar
  admits it, because the validator does not: a form that takes one is
  not exported. A later validator that accepts one is a reason to map it.
- **0.1.0 still refuses every form of 5 to 7.** `main` maps it; the next
  release carries it.

**What it forecloses.** A value of a field with a precision written at
another width, rounded, cut or padded.

## Alternatives considered

- **R4's `regex` extension on the item, a pattern of the width.**
  Rejected: deprecated in the extensions package the validator loads, read
  by the validator on a string answer alone, and 0006 rejected it for a
  pattern because it names no dialect; nothing would check what it says.
- **Writing a time with a fraction, as R4's grammar allows.** Rejected:
  the validator refuses every one, and a conformance claim is the
  validator's (0005).
- **Refusing it, as 0022 did.** Rejected: the item already says nothing
  of a width for a field without a precision, and the response holds the
  width exactly, which the validator accepts.

## Older records

Each was read again and stamped
(`node scripts/release-report/limitations.mjs --stamp NNNN`), its Status
line naming this record.

- [0022](0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md)
  still reads forms of 5 to 7 and decides the rest of what they add; its
  refusal of a field's `precision` is superseded here.
