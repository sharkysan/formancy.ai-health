# 0046 — A group the host names with its components is one Observation, a component for each, and one nobody answered says that its value is missing

- **Status:** accepted
- **Date:** 2026-12-25
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **`observations.test.ts`** and **`extract.test.ts`** in
    health-questionnaire -- what a group and its fields say in the
    Questionnaire, the one Observation made of them, one left unanswered or
    not asked, a computed one beside none answered, a field beside them that
    is none of them, and every definition refused.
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
  before the code was there, and 33 faults planted one at a time in the
  package, each caught by one of its two suites, three once their cases were
  added. A fresh review found the first version wrong where it now has a case:
  a component another group's to an extractor, a category handed down, an
  Observation of an untouched form, and one component lost with a class's
  getter.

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
  and `observationExtract` with the code `component`. What else is an
  observation inside such a group is marked `independent`: of true alone, the
  guide says there, "the expected relationship is undefined".
- **`toObservations` makes one Observation of the group,** without a value,
  its components in the order the host names them, and the group's key as its
  linkId.
- **A component without a value says so,** in its `dataAbsentReason`: `unknown`
  where a person was asked and did not answer, `not-asked` where a rule hid the
  question or the form computes the answer and had none.
- **Only what a person answers makes an Observation.** Where no component that
  a person was asked has an answer there is none, whatever a rule computed or
  the host filled in unseen: an untouched form computes "not high", of a
  person nobody measured.
- **Refused, at the definition:**
  - components of what is no group or page;
  - a component outside its group, or with another named group between them,
    whose component it is to SDC;
  - one in a repeater inside the group, or of several answers, where R4's
    component has one value;
  - two components of one code, which nobody could tell apart;
  - components a person answers none of;
  - a field named twice, in both its places;
  - an observation without a category in a group that has one, since SDC's
    category is "for the current item and descendant items";
  - definitions that are no plain data. A getter of a host's class is no member
    of the object, and its component would be left out without a word;
  - and what 0043 refuses of any definition.
- **A field of the group that is no component** is what it is anywhere: an
  Observation of its own where the host names it so, and none otherwise.

**A warning without a message id may be registered.** Of a component's unit the
validator gives the warning it gives of any offline, with an id, and R4's blood
pressure profile, checking the same unit, a second one without.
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
- **An extractor by the guide says less than this does.** The guide's approach
  "does not allow for" a `dataAbsentReason`, so one would leave the missing
  number out, which R4's blood pressure profile refuses.
- **A computed answer alone still makes an Observation of its own** where the
  host names it by itself (0043). Only as a component does it need another.
- **What the host filled in unseen is lost with the rest** where a person
  answered nothing of the group.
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
