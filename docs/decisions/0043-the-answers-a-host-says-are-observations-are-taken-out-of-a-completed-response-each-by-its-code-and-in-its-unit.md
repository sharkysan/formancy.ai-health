# 0043 — Take the answers a host says are observations out of a completed response as Observations, each by its code and in its unit

- **Status:** accepted; a group named with its components is one Observation of them, by [0046](0046-a-group-the-host-names-with-its-components-is-one-observation.md)
- **Date:** 2026-12-24
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The validator gate**, on what health-questionnaire makes of a synthetic
    form of measurements (`scripts/validator/observations.mjs`): the
    Questionnaire against SDC 4.0.0's own profile of this extraction, and an
    Observation of every type of value the package writes. The two vital signs
    are held to R4's profiles of body weight and body height, which the
    validator applies to their codes unasked. Two Observations with one thing
    the package refuses put back, a weight in centimetres and one written as a
    decimal are refused, each for what is wrong with it.
  - **`observations.test.ts`** and **`extract.test.ts`** in
    health-questionnaire -- what an item says, what a definition may not name,
    each element of an Observation, the digits of a value, and every response
    nothing is taken out of.
  - **`scripts/validator/corpus.test.mjs`** -- every type of value the package
    gives an Observation is in one the gate accepts, derived from the package.
  - **`scripts/validator/judge.test.mjs`** -- a warning accepted in the files
    its entry names, and in no other.
  - **`scripts/terminology.test.mjs`** -- each LOINC code recorded with its
    name, and each unit.
  - **The install gate**, on the packed packages: the consumer and the guide
    take a weight out.

  Watched failing on 24 December 2026: 28 faults planted one at a time in the
  extraction and the definitions, each file put back and its SHA-256 compared,
  each caught by one of the two suites.

  **Not mechanically enforced:** that a question asks for what its code says,
  in the unit it is given, about now, and about the person whose response it is;
  and that the host did not fill the answer in itself.

## Context

A weight typed into a form ends up as an answer in a QuestionnaireResponse.
The system that receives it wants it where every other weight is: as an
Observation, with a code and a unit. SDC 4.0.0 gives four ways to get there.
The first reads the code off the Questionnaire's item, and needs no expression
language.

formancy's form says none of it. "Weight in kilograms" is a label: text, in
several languages, which a person reads. A code guessed from it, or a unit,
would be a measurement nobody made.

## Decision

- **The host says which fields are observations**, by key, in the context it
  exports the form with: the code of each, by one coding or several, R4's
  category, and the unit of a number, which each number needs.
- **The Questionnaire carries it as SDC reads it:** `item.code`,
  `observationExtract`, the category, R4's `questionnaire-unit`, and the claim
  to SDC's profile of the mechanism. A receiver that extracts by itself needs
  nothing else.
- **`toObservations` takes them out** of the response
  `toQuestionnaireResponse` makes of the same form, answers and context, so
  what refuses the one refuses the other. What is wrong with the answers and
  with the context is said at once. Each element is filled as the guide says:
  the subject, the author and the time are the response's, the status is
  `final`, and the response is what it is derived from, by the name the host
  gives it. Several answers are an Observation each. No answer is none.
- **Refused, and not guessed:**
  - a number without its unit, whole or not. R4's Observation has a value for a
    whole number alone, and a height, a pulse and a blood pressure are asked for
    in whole numbers: a unit forgotten there would go out as a finished
    measurement. A count says so, by UCUM's `1` or a unit in braces;
  - a unit on what is no number;
  - a group or a page, whose members or components nothing here relates yet;
  - a field in a repeater, whose Observations would not say which row they
    are of;
  - a field the form does not have;
  - a field with a default, at the default: the submission does not say whether
    anybody answered it, and "no allergy" of a person nobody asked is none;
  - definitions that name no field: an empty object, a list or a Map;
  - a context without definitions, by `toObservations`: an empty list would read
    as nothing found, where nobody said what to look for;
  - a response that is not `completed`, has no subject, was authored on no day --
    R4's vital signs ask for one -- or was written by a device, which R4 does
    not let perform an observation.
- **Nothing gets an identity, and nothing is sent.** The Observations are
  handed back in the response's order, each with its item's linkId.

**A registered warning may name the files it is accepted in.** Offline the
validator cannot look up a code of LOINC, of UCUM or of a host, and warns of it.
Accepted everywhere, those warnings would pass on a resource nobody meant them
for. An entry of `warnings.json` with `files` accepts its warning in those
alone, and each of them has to raise it. That every code is a recorded one is
the terminology guard's to hold: of a LOINC code on an Observation the validator
says nothing at all.

## Consequences

**What this buys.** From an answered form to measurements a clinical system
files under their code, without an expression engine. A number, a date and a
yes or no need no mapping of the host's own; a choice comes out by the form's
own code for the option, and mapping that to a clinical one is the host's. It
is what Germany's ISiK asks of a form renderer (plan, H12).

**What it costs.**

- **The codes are the host's to get right.** Whether LOINC has a code, or UCUM
  a unit, and whether the question asks for what the code says, is checked by
  nothing here. R4's vital signs profiles are applied by the validator, and by
  no package at run time.
- **The question has to ask for one unit.** A form that lets a person choose
  between kilograms and pounds cannot say it here.
- **The time is when the answers were written down.** SDC infers from it when
  the observation was made, and warns that the question must ask about now. A
  question about the past, "your weight a year ago", must not be named.
- **A computed value is an Observation like any other.** A body mass index the
  form works out comes out with all the digits it was worked out to, by the
  response's author. Nothing in the Observation says it was computed, and a rule
  that gives a value where nobody answered anything gives an Observation of it.
- **Three things the guide asks are not done.** Where a host fills an answer in
  from an Observation it has, the guide makes none of an unchanged one, and puts
  a changed one right; here each is a new Observation with today's time, so such
  a field must not be named. An encounter, an order or a procedure the response
  belongs to is copied there, and a response here cannot say one. And the
  guide's result is a transaction Bundle.
- **Every Observation is of the response's subject.** A question about somebody
  else, a child's weight on the mother's form, must not be named.
- **A published version changes.** The codes are in the Questionnaire. Naming a
  field for a version that is out already makes another resource of the same url
  and version: name them before it is published, or with the next version.
- **An amended response is refused.** Whether an Observation made before is put
  right or made again depends on what the host kept.
- **A panel is not one.** Blood pressure, whose two numbers are components of
  one Observation, cannot be taken out as R4's profile wants it.

**What it forecloses.** Nothing. Members and components are an addition to a
definition, and definition-based extraction a mechanism of its own.

## Alternatives considered

- **Codes in the form.** Rejected: formancy's format has no place for one, and
  a key or a label that stood for a code would be read as one by nobody else.
- **Units read from the label.** Rejected: a guess.
- **A transaction Bundle as the result,** as the guide has it. Rejected for now:
  its entries need names only the host can give, and a host that posts each has
  no use for it.
- **A whole number without a unit as an integer.** Rejected after a review: R4
  allows it, and it is how a forgotten unit would go out unseen.
- **A default taken for an answer.** Rejected after the same review: the engine
  submits it untouched, and it would be somebody's finding.
- **FHIRPath, for the template-based way.** Rejected here: the engine it needs
  is refused by the dependency policy (0006).
- **A decimal as a quantity without a unit.** Rejected: R4 allows it, and a
  reader could not tell kilograms from pounds.

## Older records

- [0005](0005-a-fhir-resource-is-proved-by-the-hl7-validator-against-pinned-guide-packages.md)
  still decides the gate; a registered warning may name its files now.
- [0006](0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md)
  and [0007](0007-a-formancy-submission-is-a-questionnaireresponse-of-the-same-mapping-refused-whole-where-an-answer-cannot-be-one.md)
  still decide the Questionnaire and the response, which are as before where no
  field is said to be an observation.
