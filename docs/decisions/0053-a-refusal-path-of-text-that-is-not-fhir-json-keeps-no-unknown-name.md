# 0053 — Keep no unknown name in a refusal path of text that is not FHIR JSON

- **Status:** accepted; narrows
  [0004](0004-fhir-json-is-written-and-read-exactly-with-primitives-of-its-own.md)
  and
  [0009](0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md)
- **Date:** 2027-01-01
- **Deciders:** Daniel Bacher
- **Verified by:** the tests of `@formancy/health-questionnaire` and
  `@formancy/health-ch`, run by their `test:coverage` jobs in CI:
  - **A form**: `questionnaire.test.ts`, "refuses an unknown name of a form
    without repeating it", a property formancy's validator names in its
    pointer; `refusals.test.ts` holds a locale and a message id to the
    index each stands at, and the schema's property names a path may
    repeat to `@formancy/spec` 0.17.0.
  - **An observation**: `observations.test.ts`, "refuses an unknown
    observation name without repeating it", a key the form does not have,
    refused at the object that holds it.
  - **A CH ORF document's answers**: health-ch's `response.test.ts`,
    "refuses an unknown name below the response without repeating it", a
    name under an item, refused before the copy.

  On 1 January 2027 each of the three named cases was watched failing
  while the unknown name still stood in the path, and the files were put
  back.

## Context

A refusal names a rule and a path, never a value
([0004](0004-fhir-json-is-written-and-read-exactly-with-primitives-of-its-own.md)).
The path is made of the names the text gives and of indices. In FHIR JSON
every name is an element's, which FHIR defines. A formancy form, a
submission, the host's observation keys and the host's answers under a CH
ORF document are not that: a property the schema does not name, a locale,
a message id, a field key the form does not have, a member below the
response's own, may be a person's. 0004 accepted that a path of such text
repeats the names it passed through, and 0009 that a refusal inside the
host's answers, below their own members, spells a name the host chose. A
submission's unknown answer name was already refused at the object that
holds it, without the name
([0007](0007-a-formancy-submission-is-a-questionnaireresponse-of-the-same-mapping-refused-whole-where-an-answer-cannot-be-one.md)).
A security review of 1 January 2027 asked that the same hold wherever the
text read is not FHIR JSON.

## Decision

Where the text read is not FHIR JSON, a path keeps a name the format or
the form gives -- a schema property, a field key the form has, an element
of a QuestionnaireResponse -- and replaces an unknown name by the index it
stands at among the object's own names, or refuses at the object that
holds it, without the name, as an unknown answer name already is. FHIR
JSON paths keep element names.

## Consequences

**What it buys.**
- A diagnostic a host logs cannot carry a person's name that stood only
  as a key of a form, of an observation, or of an answer below a CH ORF
  document's own members.
- One rule with the unknown answer name: the object that holds it, not
  the name.

**What it costs.**
- A host reading `invalid form[4]` must count the form's own names to see
  which property formancy refused; the name itself is not in the path.
- Two unknown observation keys, or two unknown members of one item, are
  refused once at the object that holds them, and the path does not say
  which.
- A schema property name written where it does not belong -- `label` as a
  message id -- stays in the path: those words are the schema's, not a
  person's.

**What it forecloses.**
- Putting an unknown name of non-FHIR text into a refusal path, quoted or
  not.

## Alternatives considered

**Say in the host documentation that a path repeats names of the text
handed over, and leave the path.** Rejected: the review asked for the
path change, and a sentence in the documentation does not keep a name out
of a log.

**Replace every name of non-FHIR text by an index, known field keys
included.** Rejected: a known field key is the form's, the demo maps
`context.observations.weight` to that field, and a host reading
`answers.weight` reads the form's own name.

**Keep health-core's `member` from writing a name that is not a FHIR
element.** Rejected: `member` has no definition of the element; FHIR JSON
paths may keep element names, and the packages that read other text are
the ones that know which names those texts give.
