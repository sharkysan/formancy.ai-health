# 0024 — A field's example answer is R4's entryFormat, translated, and never an answer

- **Status:** accepted
- **Date:** 2026-12-20
- **Deciders:** Daniel Bacher
- **Supersedes in part:** [0022](0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md),
  its refusal of a field's `placeholder`.
- **Extends:** [0006](0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md),
  which writes what a field says where SDC has an element that says it.
- **Verified by:** the questionnaire package's suite and `pnpm test:repo`
  on 20 December 2026. Each case below was watched failing first, every
  one at the placeholder, refused ("nothing in the resource says what it
  says, and nothing here approximates it"); each fault planted after it
  was put back, its file compared byte for byte before and after:
  - **`packages/health-questionnaire/src/items.test.ts`**, in the `test`
    job -- a text's, a long text's and a number's example is the
    `entryFormat` extension of its item, its value the example; it stands
    after the bounds, and the item has no `initial`; it is translated
    into each language asked for on the extension's value, and refused at
    it where the catalogue lacks one. The translation case failed with the
    translations left off ("expected [ { …(2) } ] to deeply equal
    [ { …(3) } ]").
  - **`packages/health-questionnaire/src/response.test.ts`** -- the
    answers to a form whose fields carry examples are the
    QuestionnaireResponse, byte for byte, of the same form without them,
    and a box left empty under an example has no answer.
  - **`scripts/validator/corpus.test.mjs`**, in `pnpm test:repo` -- every
    extension and item control the package writes for a help text or an
    example, derived by offering each field type each, stands in a
    Questionnaire the gate judges. Failed before the intake held an
    example ("expected [ Array(1) ] to deeply equal []").
  - **`apps/demo/src/read-out.test.ts`**, in the demo's suite -- the
    intake, read out, is read whole. Before the read-out knew the
    extension, 16 of its cases failed, the reading stopped at it ("the
    read-out stopped at $.item[0].item[3].extension[0]").
  - **The validator gate**, `scripts/validator.mjs` and the `validator`
    job -- the intake, its examples on a text, a long text and a number,
    each with its two translations, is accepted by the HL7 FHIR validator
    against SDC 4.0.0, as are the responses to it, with no warning the
    register does not hold: validator 7.0.2, run here on 20 December 2026
    on Java 25 against the registered packages, judged the corpus's 52
    resources as it expects.

## Context

From spec version 5 a formancy field may carry a `placeholder`: "An
example of the answer, shown in the empty box until somebody types --
'079 123 45 67'. Never instead of a label: it disappears as soon as there
is an answer ... On text, long text and number fields" (`@formancy/spec`
0.15.0's schema; formancy.ai 0196). It is text, or a reference into the
form's catalogue, as a label is.
[0022](0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md)
refused it by name until a decision mapped it.

R4 has an extension for exactly this, `entryFormat`
(`http://hl7.org/fhir/StructureDefinition/entryFormat`, in
`hl7.fhir.r4.core` 4.0.1, read on 20 December 2026), a string on
`Questionnaire.item`: "Additional instructions for the user to guide
their input (i.e. a human readable version of a regular expression like
'nnn-nnn-nnn'). In most UIs this is the placeholder (or 'ghost') text
placed directly inside the edit controls and that disappear when the
control gets the focus." R4's `translation` extension stands on any
`string` element, the extension's own value among them.

## Decision

- **A field's `placeholder` is the `entryFormat` extension of its item**,
  its value the example in the form's default language and its
  translations, written as a label's are (texts.ts), on that value
  (`_valueString`). It stands after the item's bounds.
- **An example is never an answer.** It is not written as an `initial`,
  and a box left empty under one has no answer in the response.
- **The corpus's intake holds an example on a text, a long text and a
  number**, in its three languages, and the corpus's guard derives every
  extension and item control the package writes for a help text or an
  example and holds the corpus to them.
- **The demo's read-out knows the extension**, as it knows every
  extension the package writes on an item, and leaves what it says to
  the JSON
  ([0013](0013-the-demo-reads-its-questionnaire-out-from-the-bytes-it-shows-and-renders-no-questionnaire.md)).
  The demo's own referral holds no example, and its page is what it was.

## Consequences

**What it buys.**
- A form formancy's admin writes with an example in a box is exported,
  when it holds nothing else that is refused, and the example travels in
  every language asked for.
- A renderer that shows `entryFormat` as R4 says most UIs do shows the
  example where formancy does, in the empty box.

**What it costs.**
- **R4's words are wider than formancy's.** `entryFormat` is
  "instructions ... to guide their input" as well as an example; a
  reader cannot tell that this one is an example of the answer and not a
  format to follow.
- **A translated example rides on an extension's value**, which a
  renderer that reads translations only on an item's `text` shows in the
  default language.
- **0.1.0 still refuses every form of 5 to 7.** `main` maps examples; the
  next release carries them.

**What it forecloses.** An example written as an answer, or left out
while the form shows one.

## Alternatives considered

- **An `initial` value.** Rejected: an initial value is an answer the
  item starts with, which a person who types nothing submits; formancy's
  example disappears and is never stored. That is formancy's `default`,
  which is its own decision.
- **A display item with the `prompt` item control**, "a guide for what to
  enter" below or within the answer area. Rejected: it is a second item
  for one property, where R4 has an extension that says the same on the
  item itself.
- **Not carrying it, as presentation.** Rejected: an example tells a
  person how to answer, which formancy's schema says is what it is for;
  left out, a renderer shows an empty box where the form shows how to
  fill it.
- **Refusing it, as 0022 did.** Rejected: formancy's admin offers it on
  every text, long text and number field, and every form that uses it was
  refused.

## Older records

Each was read again and stamped
(`node scripts/release-report/limitations.mjs --stamp NNNN`), its Status
line naming this record.

- [0022](0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md)
  still reads forms of 5 to 7 and decides the rest of what they add; its
  refusal of a field's `placeholder` is superseded here.
