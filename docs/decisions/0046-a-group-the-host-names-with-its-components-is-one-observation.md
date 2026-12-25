# 0046 — A group the host names with its components is one Observation, a component for each, and one nobody answered says that its value is missing

- **Status:** accepted
- **Date:** 2026-12-25
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **`observations.test.ts`** and **`extract.test.ts`** in
    health-questionnaire -- what a group and its fields say in the
    Questionnaire, the one Observation made of them, one left unanswered, a
    field beside them that is none of them, and every definition refused.
  - **The validator gate**, on a synthetic form of two groups
    (`panels` in `scripts/validator/observations.mjs`): a blood pressure, held
    to R4's own profile for its code, whole and with its lower number
    unanswered; and one whose components are of every type of value, which
    `scripts/validator/corpus.test.mjs` derives from the package. The half one
    with the missing number left out is refused by that profile.
  - **`scripts/validator/judge.test.mjs`** -- a warning without an id accepted
    by its very words, in the files its entry names, and no other.
  - **`scripts/terminology.test.mjs`** -- the three LOINC codes and the unit
    recorded.

  Watched failing on 25 December 2026: the package's cases and the register's
  before the code was there, and 14 faults planted one at a time in the
  package, each caught by one of its two suites.

  **Not mechanically enforced:** that the components a host names are those its
  code has.

## Context

[0043](0043-the-answers-a-host-says-are-observations-are-taken-out-of-a-completed-response-each-by-its-code-and-in-its-unit.md)
took answers out as Observations of one value each and left out what is several
numbers of one measurement. A blood pressure is the first a practice asks for:
R4's profile wants one Observation, no value, and its two numbers as components.
Two Observations, one for each number, would not say that they belong together.

SDC 4.0.0 has the case. A group's code may be "the Observation.code of an
Observation with no value but with multiple Observation.component elements", and
whether its children are components or Observations of their own "is conveyed
using the code value found in the observationExtract extension"
(<https://hl7.org/fhir/uv/sdc/STU4/en/extraction.html>, read on 24 December
2026).

## Decision

- **The host names a group with its components:**
  `pressure: { code, category, components: { systolic: { code, unit }, diastolic: { code, unit } } }`,
  each component by its field's key. A component has no category: it is its
  Observation's.
- **The Questionnaire says it as SDC reads it:** the group has its code, its
  category and `observationExtract` true; each component its code, its unit
  and `observationExtract` with the code `component`.
- **`toObservations` makes one Observation of the group,** without a value,
  its components in the order the host names them, and the group's key as its
  linkId.
- **A component nobody answered says so:** `dataAbsentReason` `unknown`. Why
  it was not answered, a submission does not say. With none answered there is
  no Observation.
- **Refused, at the definition:** components of what is no group or page; a
  component outside its group, in a repeater inside it, or of several answers,
  where R4's component has one value; a field named twice; and what 0043
  refuses of any definition.
- **A field of the group that is no component** is what it is anywhere: an
  Observation of its own where the host names it so, and none otherwise.

**A warning without a message id may be registered.** Of a unit in a component
the validator gives the warning it gives anywhere offline, and no id.
[0005](0005-a-fhir-resource-is-proved-by-the-hl7-validator-against-pinned-guide-packages.md)
let no such warning be registered. An entry of `warnings.json` may now hold its
issue type and its very words instead, and has to name its files.

## Consequences

**What this buys.** A blood pressure a clinical system files as one, held by
R4's profile for it. And any group of answers that is one finding.

**What it costs.**

- **Whether the components are the right ones is the host's.** R4's profile
  for blood pressure asks for both numbers by their codes; at run time nothing
  here does.
- **`unknown` is said of a question a rule hid, too.** The submission leaves
  out both alike.
- **One level.** An Observation whose members are Observations of their own,
  SDC's `member`, is not written, nor a component's own parts.
- **A new validator release may word its warning otherwise,** and the gate
  fails until the entry is read again.

**What it forecloses.** Nothing.

## Alternatives considered

- **Every named field in a named group a component, without saying so.**
  Rejected: a field beside them, the arm it was measured on, would become one
  unseen.
- **A component nobody answered left out.** Rejected: R4's profile refuses it,
  and a reader would not hear that it had been asked.
- **No Observation of half a blood pressure.** Rejected: the number that was
  measured would be lost.
- **The unit's warning avoided by leaving the blood pressure out of the
  corpus.** Rejected: a claim without its proof.

## Older records

- [0043](0043-the-answers-a-host-says-are-observations-are-taken-out-of-a-completed-response-each-by-its-code-and-in-its-unit.md)
  still decides what an Observation of an answer is; that a group is refused
  holds only of one named without components.
- [0005](0005-a-fhir-resource-is-proved-by-the-hl7-validator-against-pinned-guide-packages.md)
  still decides the gate; that a warning without an id cannot be registered
  holds no longer.
