# 0025 — A field's default is what its item starts with, written as the answer it is

- **Status:** accepted
- **Date:** 2026-12-20
- **Deciders:** Daniel Bacher
- **Supersedes in part:** [0022](0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md),
  its refusal of a field's `default`.
- **Extends:** [0006](0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md),
  which writes what a field says where SDC has an element that says it,
  and [0007](0007-a-formancy-submission-is-a-questionnaireresponse-of-the-same-mapping-refused-whole-where-an-answer-cannot-be-one.md),
  whose writing of an answer a default is written by.
- **Verified by:** the questionnaire package's suite and `pnpm test:repo`
  on 20 December 2026. Each case below was watched failing first, every
  one at the default, refused ("nothing in the resource says what it
  says, and nothing here approximates it"); each fault planted after it
  was put back, its file compared byte for byte before and after:
  - **`packages/health-questionnaire/src/items.test.ts`**, in the `test`
    job -- a text's, a long text's, a hidden field's, a whole number's, a
    decimal's, a tick box's, a date's, a time's and a date and time's
    default is the item's `initial`, of its type; a radio's option and a
    list of ticks' options are `initialSelected`, and the item has no
    `initial`; `initial` stands after `maxLength` and before the item's
    items; a default that is no option, past a bound or a day the calendar
    lacks is refused at it as the same answer is; one on a computed field
    is refused at it; and one of nothing but whitespace starts the item
    with none. The computed field's case failed with its refusal taken
    out ("expected the export to be refused, and it was exported").
  - **`packages/health-questionnaire/src/response.test.ts`** -- a field
    the submission leaves unanswered has no answer, its default
    notwithstanding, and the response is the one of the same form without
    defaults.
  - **`scripts/validator/corpus.test.mjs`**, in `pnpm test:repo` -- every
    value the package starts an item with, derived by offering each field
    type, and a number with a step of one, a value of every kind a default
    can be, stands in a Questionnaire the gate judges. Failed before the
    intake held a default ("expected [ 'initialSelected', …(7) ] to
    deeply equal []").
  - **`apps/demo/src/read-out.test.ts`**, in the demo's suite -- the
    intake, read out, is read whole. Before the read-out knew `initial`
    and `initialSelected`, 16 of its cases failed, the reading stopped at
    the first ("the read-out stopped at $.item[0].item[4].initial"). Its
    two cases that planted those members as unknown plant a `prefix` and
    an option's `itemWeight` instead, which the package does not write.
  - **The validator gate**, `scripts/validator.mjs` and the `validator`
    job -- the intake, its defaults on a hidden text, a decimal, a whole
    number in a repeater, a tick box, a date, a time, a date and time and
    a radio, is accepted by the HL7 FHIR validator against SDC 4.0.0, as
    are the responses to it, with no warning the register does not hold:
    validator 7.0.2, run here on 20 December 2026 on Java 25 against the
    registered packages, judged the corpus's 52 resources as it expects.

## Context

From spec version 5 a formancy field may carry a `default`: "The answer
this field starts with in a new form -- 'CH', 2, true, or the options a
list of ticks starts ticked. An answer like any other: it is submitted
unless somebody changes it ... Stored as written, and not translated"
(`@formancy/spec` 0.15.0's schema), on a text, long text, hidden, number,
tick box, date, time, date and time and choice field. It is where a fresh
form starts, a new repeater row and a field shown again after its hiding
cleared it; a draft, a prefill and a replay start as they were handed in
(formancy.ai 0197). A default on a computed field is refused, since the
engine's value would overwrite it unseen (formancy.ai 0181).
[0022](0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md)
refused it by name.

`@formancy/spec`'s validator, which this package reads forms through,
reads a default's shape and no more: probed on 0.15.0 on 20 December
2026, a default that is no option, past a bound, a day the calendar lacks
or on a computed field is valid there. formancy's engine refuses each, as
`modelViolations`, and this package does not run the engine.

R4's `Questionnaire.item.initial` is "one or more values that should be
pre-populated in the answer when initially rendering the questionnaire
for user input", of the item's type; que-8 allows none on a group or a
display item, que-13 more than one only on a repeating item, and que-11
none beside `answerOption`, whose `initialSelected` marks an option
selected at the start instead.

## Decision

- **A field's `default` is what its item starts with, written by the
  answers' export** (answers.ts): the value an answer of it would be, of
  the item's type, as `initial` -- a time with its seconds, a whole
  number an integer, a tick box's false an answer -- or, on a choice,
  each option the default names `initialSelected`. It stands where R4
  orders it, after `answerOption` and before the item's items.
- **Refused where the same answer would be**, at the default: no option,
  past a bound, a date, a time or an instant not in formancy's shape or
  not in the calendar, a whole number past R4's 32 bits. formancy's
  engine refuses such a form; here it is refused for what the answer
  would break.
- **Refused on a computed field**, whose value is the engine's
  (formancy.ai 0181).
- **A default of nothing but whitespace starts the item with none**,
  formancy holding it as no answer, as it holds such an answer.
- **The submission stays what was handed in.** A field it leaves
  unanswered has no answer in the response, whatever its default.
- **The corpus's intake holds a default of every value type an item
  starts with**, and the corpus's guard derives every one the package
  writes and holds the corpus to them. **The demo's read-out knows
  `initial` and `initialSelected`** and leaves what they say to the JSON
  ([0013](0013-the-demo-reads-its-questionnaire-out-from-the-bytes-it-shows-and-renders-no-questionnaire.md));
  the demo's own referral holds no default, and its page is what it was.

## Consequences

**What it buys.**
- A form formancy's admin writes with defaults is exported, when it holds
  nothing else that is refused, and a renderer starts each item where
  formancy does.
- One writing of a value: a default and an answer cannot disagree on its
  type, its digits or what refuses it, because the same code writes both.

**What it costs.**
- **Where else formancy starts it is not said.** formancy starts a new
  repeater row, and a field shown again after its hiding cleared it, with
  the default too. R4's `initial` is for "initially rendering"; what a
  renderer does for a new repetition or a re-enabled item is its own.
- **The package refuses what formancy's engine refuses, by its own
  check.** It checks a default as it checks an answer, which is what the
  engine does (formancy.ai 0197), but it is a second implementation of
  that check, held to formancy's by its tests and not by formancy's code.
- **A default formancy's engine would refuse for a reason the answers'
  export does not check is written.** The export checks what the item
  states; a rule of formancy's beyond that is not this package's.
- **0.1.0 still refuses every form of 5 to 7.** `main` maps defaults; the
  next release carries them.

**What it forecloses.** A default written by a second mapping of formancy's
values, and a submission filled from defaults.

## Alternatives considered

- **SDC's `initialExpression`.** Rejected: it is an expression, FHIRPath,
  evaluated by the renderer, where a default is a value; and 0006 writes
  no FHIRPath.
- **Writing a choice's default as `initial` with a coding.** Rejected:
  R4's que-11 allows no `initial` beside `answerOption`, which every
  choice item here has.
- **Filling an unanswered field of the submission with its default.**
  Rejected: formancy starts a draft, a prefill and a replay as they were
  handed in (formancy.ai 0197); filling one would put back an answer
  somebody cleared.
- **Trusting `@formancy/spec`'s validator for the default's value.** Not
  possible: it reads the shape alone, and a default no option has would
  be written as an option selected that is not there.
- **Refusing it, as 0022 did.** Rejected: formancy's admin offers a
  default on most fields, and every form that uses one was refused.

## Older records

Each was read again and stamped
(`node scripts/release-report/limitations.mjs --stamp NNNN`), its Status
line naming this record.

- [0022](0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md)
  still reads forms of 5 to 7 and decides the rest of what they add; its
  refusal of a field's `default` is superseded here.
