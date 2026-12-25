# 0049 — Refuse a form whose objects and lists stand more than a hundred deep before formancy's validator reads it, and an attachment that carries one PDF and names another, and know an Expression by its element

- **Status:** accepted
- **Date:** 2026-12-25
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **`questionnaire.test.ts`** in health-questionnaire -- a field in
    forty-eight groups exported, one in forty-nine and one in twenty thousand
    refused by both exports, a form that holds itself refused; and nothing
    shared between two exports or two items.
  - **`response.test.ts`** -- an answer nested a hundred thousand deep, in a
    row and on a disabled item, refused for what it is, and one that holds
    itself read to its end.
  - **`bundle.test.ts`** in health-document -- an attachment whose data are not
    the Binary's its url names refused, with a size and a hash and without; a
    reference with a `language` beside it resolved as any other; an
    Expression's uri under each kind of name R4 gives one left alone.

  Watched failing on 25 December 2026: each new case before the code was
  there, and seventeen faults planted one at a time in the two packages, each
  caught by its suite.

  **Not mechanically enforced:** that a later R4 element that is an Expression
  is named here; and that a later walk over what a host hands over keeps a
  stack of its own.

## Context

A review of the packages on 25 December 2026 looked for places where a host's
input gets by unread, or ends a call with something else than a refusal. It
found these:

- **A form.** formancy's validator walks one on the call stack, and so does the
  mapping. Measured that day on Node 26.15.1, with `@formancy/spec` 0.15.0 and
  0.17.0 alike, each depth in a process of its own: a field in 150 groups is
  exported, one in 200 ends in a RangeError; with half of Node's stack, one in
  50 is exported and one in 98 is not. The demo bounds what it opens; the
  packages did not.
- **An answer.** Whether a row or a disabled item holds an answer is asked
  before the answer's type is, and that walk was on the call stack too.
- **An attachment.** R4 says of its url: "If both data and url are provided,
  the url SHALL point to the same content as the data contains"
  (hl7.fhir.r4.core 4.0.1). [0008](0008-a-document-is-a-bundle-of-what-it-refers-to-and-a-pdf-its-own-bytes-never-an-unproved-pdf-a.md)
  held a size and a hash to the data where there were data, and then did not
  look at the Binary.
- **A reference.** 0008 told an Expression's `reference`, a uri, from a
  Reference's by the `language` beside it. A host's resource is not held here to
  R4's definition of it, so a Reference may have one too, and was not resolved.
- **An extension.** Two constants stood in every Questionnaire that has a help
  text or an option chosen alone, so a host that changed one export's changed
  the next one's.

## Decision

- **A form's objects and lists stand at most a hundred deep**, which is a field
  in forty-eight groups. One deeper is refused as `depth`, a rule of its own, at
  `form`, after its spec version and before formancy's validator. The walk that
  counts has its own stack.
- **The bound stands at what half of Node's stack reads.** A host calls from a
  stack partly used, and a browser's is its own.
- **An answer is walked with a stack of its own**, each object once.
- **An attachment with data that names a Binary carries that Binary's bytes**,
  or is refused as `mismatch` at its url, whether it states a size and a hash or
  neither.
- **An Expression is known by its element's name and its `language`**: the names
  R4 4.0.1's definitions give one, none of them a Reference's too. A
  TriggerDefinition's `condition`, which an Encounter's diagnosis has as a
  Reference, is read as a Reference.
- **An extension is made for each item.**

## Consequences

**What this buys.** An export answers with a resource or with refusals for any
form and any answer, however deep, and a document's DocumentReference tells of
the PDF a receiver gets by either way.

**What it costs.**

- **A form in more than forty-eight groups is refused**, though a host with the
  whole stack free could have exported it until now. Nobody makes one by hand.
- **The number of fields is not bounded.** A host that takes forms from
  strangers bounds their size first, as the demo does. Measured on the same
  day and machine: 2,000 fields of text took 0.1 s; of a type formancy does not
  know, 2,000 took 21.8 s and 1,000 took 5.6 s with `@formancy/spec` 0.15.0,
  and no longer than 1 s with 0.17.0, which mends it.
- **A document with a TriggerDefinition whose condition names its expression by
  a uri is refused.** Nothing here writes one.

**What it forecloses.** Nothing: a formancy that walks a form with its own stack
lets the bound go up, in one place.

## Alternatives considered

- **The RangeError caught, and made a refusal.** Rejected: where the stack ends
  depends on who calls and on what the engine has compiled, so the same form
  would be a Questionnaire once and a refusal the next time.
- **The demo's bound, two hundred.** Rejected: half a stack does not read it.
- **Data and url together refused.** Rejected: R4 allows both, and what it asks
  of them can be checked.
- **A narrative in a host's entry refused, or read.** Not decided here: R4 wants
  one on most resources, and reading it takes a reader of R4's allowed markup.
  It goes into the document as the host wrote it, and the package's README and
  the architecture say so now; the architecture had said that no narrative is
  ever taken from a host.

## Older records

- [0008](0008-a-document-is-a-bundle-of-what-it-refers-to-and-a-pdf-its-own-bytes-never-an-unproved-pdf-a.md)
  still decides what a document holds; how an Expression is told apart, and what
  an attachment is held to, are decided here.
- [0006](0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md)
  still decides what a form is refused for; this adds a reason.
