# 0045 — Hold a form's texts and a person's answers to the characters a resource can carry, as a host's text is held, and refuse the field that has another

- **Status:** accepted
- **Date:** 2026-12-25
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **`packages/health-core/src/host.test.ts`** -- `string` keeps any text a
    resource can carry and refuses the rest, in the language a translation is
    in; `text` holds the same rule as before.
  - **`answers.test.ts`**, **`texts.test.ts`** and **`conditions.test.ts`** in
    health-questionnaire -- an answer, a default, a label, a translation, a
    title and the text a rule compares with, each refused at its field, and a
    tab, a line break and a whole emoji kept.
  - **The validator gate** -- a response with a vertical tab in an answer
    refused for the warning the validator raises of it.

  Watched failing on 25 December 2026: each case of health-questionnaire's
  before the code was there, and nine faults planted one at a time in the two
  packages, each caught by its suite.

  **Not mechanically enforced:** that a place a string is written in later is
  held too.

## Context

health-core has held a host's own text to what a resource can carry since
[0009](0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md):
no control character but the tab and the line breaks, no surrogate alone, no
U+FFFE or U+FFFF. A form's texts and an answer went through unchecked. A review
of [0043](0043-the-answers-a-host-says-are-observations-are-taken-out-of-a-completed-response-each-by-its-code-and-in-its-unit.md)
found it on an answer; the labels, the translations, the title and the text a
rule compares with had it too.

Such characters come from a word processor, a broken import, or a text cut at a
length in the middle of an emoji. Measured with the HL7 validator 7.0.2 on
25 December 2026, in an answer:

- of a NUL, a vertical tab and an escape it warns that the character "is illegal
  in the XML version of FHIR";
- of half a surrogate pair and of U+FFFE it says nothing. Half a pair cannot be
  written as UTF-8 either: a file of the response would hold U+FFFD in its
  place, and nobody would hear that the answer had changed.

## Decision

- **One rule for every text**, health-core's `string`, which `text` is built
  on. health-questionnaire holds to it what it writes of a form and of an
  answer.
- **Refused as `grammar` at the field**, a translation's with its language, and
  the character never repeated.
- **Never cleaned.** Taking a character out of an answer would change what a
  person wrote.

## Consequences

**What this buys.** A resource that passes here can be written as XML and as
UTF-8 with every character it had.

**What it costs.**

- **One such character refuses the whole export.** A host whose forms take
  pasted text has to take them out where the person can see it, as they type or
  before they send.
- **A form or an answer that was exported before may be refused now.** What it
  wrote was a resource the validator warned of.

**What it forecloses.** Nothing.

## Alternatives considered

- **The characters taken out, or replaced by a space.** Rejected: an answer is
  written as it was given or not at all.
- **Checked in `writeJson`, for every string at once.** Rejected here: it
  throws, at a path in the resource, after the export said it was well; the
  field is known earlier.
- **Only what the validator warns of.** Rejected: half a surrogate pair is the
  one that changes without a word.

## Older records

- [0006](0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md)
  and [0007](0007-a-formancy-submission-is-a-questionnaireresponse-of-the-same-mapping-refused-whole-where-an-answer-cannot-be-one.md)
  still decide what is refused and how; this adds a reason to both.
