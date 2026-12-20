# 0023 — A field's help text is a help item in the item it explains

- **Status:** accepted
- **Date:** 2026-12-20
- **Deciders:** Daniel Bacher
- **Supersedes in part:** [0022](0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md),
  its refusal of a field's `description`.
- **Extends:** [0006](0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md),
  which writes what a field says where SDC has an element that says it.
- **Verified by:** the questionnaire package's suite and `pnpm test:repo`
  on 20 December 2026. Each case below was watched failing first, every
  one at the description, refused ("nothing in the resource says what it
  says, and nothing here approximates it"); each fault planted after it
  was put back, its file compared byte for byte before and after:
  - **`packages/health-questionnaire/src/items.test.ts`**, in the `test`
    job -- a question's help text is a display item in its item, linkId
    the key and `.help`, claiming R4's item control `help`; a group's, a
    page's and a repeater's stands first in it, before its fields; it is
    translated into each language asked for, and refused at it where the
    catalogue lacks one; and a static text's is refused at it. The static
    case failed with the refusal taken out ("expected the export to be
    refused, and it was exported").
  - **`packages/health-questionnaire/src/response.test.ts`** -- the
    answers to a form whose question, group, page and repeater carry help
    texts are the QuestionnaireResponse, byte for byte, of the same form
    without them. Failed with the answers' walk no longer passing over a
    help item ("the items are not one per field").
  - **`scripts/validator/corpus.test.mjs`**, in `pnpm test:repo` -- every
    item control the package writes, derived by offering each field type
    a help text, stands in a Questionnaire the gate judges. Failed before
    the intake held one ("expected [ 'help' ] to deeply equal []").
  - **`apps/demo/src/read-out.test.ts`**, in the demo's suite -- the
    intake, read out, holds each help item where the resource nests it,
    in the question or the group it explains. Before the read-out knew
    the item control, 16 of its cases failed, the reading stopped at it
    ("the read-out stopped at $.item[0].item[0].item[0].extension[0]").
  - **The validator gate**, `scripts/validator.mjs` and the `validator`
    job -- the intake, its help texts on a question, a group, a repeater
    and a page, each with its two translations, is accepted by the HL7
    FHIR validator against SDC 4.0.0, as are the responses to it, with no
    warning the register does not hold: validator 7.0.2, run here on
    20 December 2026 on Java 25 against the registered packages, judged
    the corpus's 52 resources as it expects.

## Context

From spec version 5 a formancy field may carry a `description`: "Help
text under the question -- 'as on your passport' -- read out with the
control rather than as part of its name, so the label stays short. On a
group, a page or a repeater it is read out with the whole set"
(`@formancy/spec` 0.15.0's schema; formancy.ai 0194). It is text, or a
reference into the form's catalogue, as a label is.
[0022](0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md)
refused it by name until a decision mapped it, so every form with help
text was refused whole.

R4 says help as a display item nested in what it explains, claiming the
`questionnaire-itemControl` extension, whose value is a CodeableConcept
from R4's item-control code system, bound extensibly, on
`Questionnaire.item` and `Questionnaire.item.item`. That code system,
`http://hl7.org/fhir/questionnaire-item-control` 4.0.1 in
`hl7.fhir.r4.core` 4.0.1 (read on 20 December 2026), defines four codes
for a display item's text:
- `inline`, the default: "displayed as a paragraph in a sequential
  position between sibling items";
- `prompt`: "displayed immediately below or within the answer-entry area
  of the containing question item (typically as a guide for what to
  enter)";
- `flyover`: "temporarily visible over top of an item if the mouse is
  positioned over top of the text for the containing item";
- `help`: "displayed in a dialog box or similar control if invoked by
  pushing a button or some other UI-appropriate action to request 'help'
  for a question, group or the questionnaire as a whole (depending what
  the text is nested within)".

## Decision

- **A field's `description` is a help item**: a display item with the
  extension `questionnaire-itemControl` coding `help` in R4's code system,
  its linkId the field's key and `.help`, its text and translations
  written as a label's are (texts.ts). It stands in the field's own item:
  a question's only nested item, and first in a group's, a page's or a
  repeater's, before the fields it explains.
- **A static text's `description` is refused at it.** A static text is
  itself a display item, which R4's que-1 lets hold no item.
- **The answers' walk passes over a help item**, which no answer is
  given to: the QuestionnaireResponse is the one of the same form without
  help texts.
- **The demo's read-out knows the item control**, as it knows every
  extension the package writes on an item, and reads a help item where
  the resource nests it; what the control says it leaves to the JSON, as
  it leaves an item's bounds
  ([0013](0013-the-demo-reads-its-questionnaire-out-from-the-bytes-it-shows-and-renders-no-questionnaire.md)).
  The demo's own referral holds no help text, and its page is what it
  was.
- **The corpus's intake holds a help text on a question, a group, a
  repeater and a page**, in its three languages, and the corpus's guard
  derives every item control the package writes and holds the corpus to
  it.

## Consequences

**What it buys.**
- A form formancy's admin writes with help text is exported, when it
  holds nothing else that is refused, and the help travels with its
  translations.
- What the text is travels too: R4's `help` says it explains the item it
  stands in, for a question and a group alike, which a renderer and a
  reader can both tell.

**What it costs.**
- **Where it is shown is not formancy's.** formancy draws help text under
  the question and reads it out after the control's name; R4's `help`
  shows it when a person asks, behind a button or the like. A renderer
  that follows R4 hides it until asked. That is presentation, which the
  Questionnaire does not carry (0006): the words and what they explain
  are there.
- **A question item now holds an item.** R4 allows it, and the validator
  accepts it, but a reader that looks for nested items only in a group
  meets one in a question.
- **The help item's linkId is a name made here.** `<key>.help` follows
  the key: a key renamed in formancy renames it, as it renames the field's
  own linkId.
- **A static text with a description is refused whole.**
- **0.1.0 still refuses every form of 5 to 7.** `main` maps help text; the
  next release carries it.

**What it forecloses.** A help text written as part of the question's
text, or as a display item that does not say what it explains.

## Alternatives considered

- **The `prompt` control.** Closest to where formancy draws it, below the
  answer area, and "a guide for what to enter" is what "as on your
  passport" is. Rejected: R4 defines it for "the containing question
  item" alone, so a group's, a page's or a repeater's help would need
  another code, and one formancy property would be mapped two ways.
- **The `flyover` control.** Rejected: text shown while a mouse is over
  the item may never be reached by a keyboard or on a touch screen, where
  formancy reads it out.
- **A display item without a control.** Rejected: `inline` is "a
  paragraph in a sequential position between sibling items", a text of
  the form's own; nothing would say it explains the item it stands in.
- **The question's own text, the label and the help joined.** Rejected:
  formancy.ai 0194 made `description` to keep help out of a control's
  name, and the joined text would be both the question and its
  explanation.
- **Refusing it, as 0022 did.** Rejected: formancy's admin offers help
  text on every field, and every form that uses it was refused.

## Older records

Each was read again and stamped
(`node scripts/release-report/limitations.mjs --stamp NNNN`), its Status
line naming this record.

- [0022](0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md)
  still reads forms of 5 to 7 and decides the rest of what they add; its
  refusal of a field's `description` is superseded here.
