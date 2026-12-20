# 0026 — An option chosen alone is R4's optionExclusive, and an answer holding it beside another is refused

- **Status:** accepted
- **Date:** 2026-12-20
- **Deciders:** Daniel Bacher
- **Supersedes in part:** [0022](0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md),
  its refusal of an option's `exclusive`.
- **Extends:** [0006](0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md),
  which writes what a field says where R4 or SDC has an element that says
  it, [0007](0007-a-formancy-submission-is-a-questionnaireresponse-of-the-same-mapping-refused-whole-where-an-answer-cannot-be-one.md),
  whose answers' export reads the Questionnaire's options, and
  [0025](0025-a-fields-default-is-what-its-item-starts-with-written-as-the-answer-it-is.md),
  whose default is written and refused as that answer is.
- **Verified by:** the questionnaire package's suite, the demo's and
  `pnpm test:repo` on 20 December 2026, and the validator gate run here
  the same day. Each case below was watched failing first; each fault
  planted after it was put back, its file compared byte for byte before
  and after:
  - **`packages/health-questionnaire/src/items.test.ts`**, in the `test`
    job -- an option chosen alone carries R4's
    `questionnaire-optionExclusive`, true, before its coding, and the
    others none; `exclusive: false` writes the Questionnaire of the form
    without it; a default holding the option beside another is refused at
    the default, and one holding it alone selects it. Each failed first at
    the option's `exclusive`, refused ("nothing in the resource says what
    it says, and nothing here approximates it").
  - **`packages/health-questionnaire/src/answers.test.ts`** -- a list of
    ticks holding an option chosen alone beside another, or two such
    options, is refused at the list, as `option`; holding it alone, it is
    answered. With the check taken out, this case and the default's failed
    ("expected [ …(2) ] to deeply equal [ 'option answers.topics' ]").
  - **`scripts/validator/corpus.test.mjs`**, in `pnpm test:repo` -- every
    extension the package writes on an option, derived by offering each
    field type with options one whose first option is chosen alone, stands
    in a Questionnaire the gate judges. Failed before the intake held one
    ("expected [ Array(1) ] to deeply equal []").
  - **`apps/demo/src/read-out.test.ts`**, in the demo's suite -- the
    intake, read out, is read whole. Before the read-out knew an option's
    extension, 16 of its cases failed ("the read-out stopped at
    $.item[0].item[12].answerOption[3].extension"). Its case that planted
    an option's extension as unknown now plants an `itemWeight` and stops
    at that extension, and a case plants an option's `id`.
  - **The validator gate**, `scripts/validator.mjs` and the `validator`
    job -- the intake, its list of ticks ending in an option chosen alone,
    is accepted against SDC 4.0.0, and so is the routine response that
    chooses that option by itself; a copy of that response with another
    topic ticked before it is refused for exactly
    `QUESTIONNAIRE_QR_ITEM_EXCLUSIVE` at the option chosen alone.
    Validator 7.0.2, run here on Java 25 against the registered packages,
    judged the corpus's 53 resources as it expects.

## Context

From spec version 5 an option of a formancy list of ticks may be
`exclusive`: "that option is chosen alone or not at all"
(formancy.ai 0199). formancy's engine refuses a list holding it with
anything else -- several options may be exclusive, and each excludes the
others too -- and its validator refuses `exclusive` on any field but a
list of ticks (`option.exclusiveNotAList`, probed on `@formancy/spec`
0.15.0 on 20 December 2026); a ranking and a matrix are refused here
before their options are read.
[0022](0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md)
refused it by name.

R4 has an extension for it, in its own core package, which the validator
loads: `http://hl7.org/fhir/StructureDefinition/questionnaire-optionExclusive`,
a boolean on `Questionnaire.item.answerOption`: "If true, indicates that
if this answerOption is selected, no other possible answers may be
selected, even if the item is a repeating question." The validator reads
it when it judges a response: an answer beside an exclusive one is an
error, `QUESTIONNAIRE_QR_ITEM_EXCLUSIVE` (measured, above).

## Decision

- **An option chosen alone carries R4's `questionnaire-optionExclusive`,
  true**, written before its coding, in R4's order of an answerOption's
  elements. `exclusive: false` is what an option without the extension
  says, and nothing is written for it.
- **A list of ticks holding an option chosen alone beside another is
  refused** by the answers' export, at the list, as `option`: the pair is
  wrong and neither tick is. The export reads which options are alone from
  the Questionnaire's own item (`chosenAlone`, beside the writing in
  options.ts), as it reads which options there are.
- **A default is held to it** as the answer it is (0025): one holding the
  option beside another is refused at the default.
- **`option`'s words say so.** health-core's message for the rule names
  an option chosen beside one to be chosen alone, beside an option not
  offered and one chosen twice; a host branching on the rule is
  unchanged.
- **No option property is refused.** `exclusive` was the last, and the
  refusal that read 0022's table for an option goes with it: the option
  table's type now allows only `mapped` and `not carried`, so a property
  a spec release adds to an option fails the build until it is mapped,
  left out as presentation, or its refusal is written back. Marking
  `exclusive` refused failed the typecheck ("Type '"refused"' is not
  assignable to type '"mapped" | "not carried"'").
- **The corpus's intake ends its list of ticks with an option chosen
  alone, which the routine submission chooses by itself**, and the gate
  judges a copy of that response with a second topic ticked, refused for
  exactly what it breaks. The corpus's guard derives every extension the
  package writes on an option. **The demo's read-out knows an option's
  extension** and leaves what it says to the JSON
  ([0013](0013-the-demo-reads-its-questionnaire-out-from-the-bytes-it-shows-and-renders-no-questionnaire.md));
  the demo's own referral has none, and its page is what it was.

## Consequences

**What it buys.**
- A form whose list of ticks offers "None of these" or "Prefer not to say"
  as formancy means them is exported, when nothing else in it is refused,
  and a renderer and the validator both hold a response to it.
- A response the package writes never answers an option chosen alone
  beside another: it refuses one before the validator would.

**What it costs.**
- **A second implementation of formancy's check.** The answers' export
  refuses what formancy's engine refuses, by its own code, held to it by
  tests and not by formancy's.
- **The extension is R4's, marked draft.** It is in R4's core package and
  the validator reads it; a renderer that does not know it shows an
  ordinary option, and a person may tick it beside another, which the
  package refuses when the answers come back.
- **0.1.0 still refuses every form of 5 to 7.** `main` maps it; the next
  release carries it.

**What it forecloses.** An exclusive option written another way, and a
response answering one beside another.

## Alternatives considered

- **Writing `exclusive: false` as the extension, false.** Rejected: it
  says what no extension says, and a form that writes it would differ
  from the same form without it, byte for byte, for nothing.
- **A refusal rule of its own.** Rejected: `option` is the rule a value a
  choice cannot hold is refused by, a tick given twice among them; a
  host branching on it already handles this.
- **Refusing at the option chosen alone, as the validator does.**
  Rejected: neither tick is wrong by itself, the pair is; and where both
  are chosen alone, no one tick is the one to name.
- **Refusing it, as 0022 did.** Rejected: R4 says exactly what formancy
  says, and the validator holds a response to it.

## Older records

Each was read again and stamped
(`node scripts/release-report/limitations.mjs --stamp NNNN`), its Status
line naming this record.

- [0022](0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md)
  still reads forms of 5 to 7 and decides the rest of what they add; its
  refusal of an option's `exclusive` is superseded here.
