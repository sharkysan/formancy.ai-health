# 0052 — Refuse a lone surrogate and a string past R4's 1 MB in FHIR JSON, and keep a canonical base64Binary past that length

- **Status:** accepted
- **Date:** 2027-01-01
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **`json-read.test.ts`** -- a lone surrogate refused, from a `\u` escape
    and from the text, in a value and in a name; a pair kept; a string past
    1 MB of characters refused, counted as characters and not as UTF-16
    units; a string of exactly that length kept; canonical base64Binary
    past it kept; a name past it refused.
  - **`json-write.test.ts`** -- the same of the writer.
  - **`exactness.test.ts`** -- the reader and the writer refuse the same
    two breaks.
  - **`refusal.test.ts`** -- neither refusal quotes the string.

  Watched on 1 January 2027: the cases that now expect a refusal passed
  while the checks were absent, then failed once they asked for one, and
  passed again with the checks in place. The writer's surrogate check was
  then taken out, the case failed, and the file was put back.

## Context

[0004](0004-fhir-json-is-written-and-read-exactly-with-primitives-of-its-own.md)
left two of R4's rules unchecked in FHIR JSON: a lone surrogate, and a
string's 1 MB limit. Host texts, a form's texts and a person's answers
already refuse a surrogate alone, through `carried()` in `characters.ts`
([0045](0045-a-forms-texts-and-a-persons-answers-hold-only-characters-a-resource-can-carry.md)).
`readJson` decoded a `\ud800` escape and handed the string on, and
`writeJson` wrote it back as one. A host that read FHIR JSON of its own
received values UTF-8 cannot carry.

R4, read on 1 January 2027:

- a string is "A sequence of Unicode characters", and "strings SHALL NOT
  exceed 1MB (1024*1024 characters) in size"
  ([datatypes](https://hl7.org/fhir/R4/datatypes.html)); the string
  profile's `maxLength` is 1048576;
- FHIR JSON "is always UTF-8"
  ([json](https://hl7.org/fhir/R4/json.html));
- a `base64Binary` has "no specified upper limit to the size of a binary".

[0008](0008-a-document-is-a-bundle-of-what-it-refers-to-and-a-pdf-its-own-bytes-never-an-unproved-pdf-a.md)
sets no bound on a PDF's size. A PDF's bytes travel as a JSON string of
`base64Binary`: `toDocumentReference` writes them with `toBase64Binary`
into `Attachment.data` or `Binary.data`, and health-document copies the
resource by `writeJson` and `readJson`.

`readJson` and `writeJson` do not know an element's type
([0004](0004-fhir-json-is-written-and-read-exactly-with-primitives-of-its-own.md)).

## Decision

- **`readJson` and `writeJson` refuse a lone surrogate** in every JSON
  string, a name included, as `surrogate`. A pair is one character and is
  kept.
- **They refuse a string past 1 MB (1024*1024) of Unicode characters** as
  `too-long`, counted as characters: a pair is one, not two UTF-16 units.
- **A value past that length is kept when it is canonical base64**, the
  spelling `base64Binary` holds. The exception is kept because a PDF
  attachment would otherwise be refused: 786,432 bytes encode to exactly
  1,048,576 characters, and 786,433 bytes -- a PDF of that size, beginning
  `%PDF-` and ending `%%EOF` -- encode to 1,048,580. With every JSON
  string held to 1 MB, `writeJson` refused that attachment as `too-long`
  at `$.data`; with the exception it wrote it. Measured on 1 January 2027
  with health-core's `toBase64Binary` and `writeJson`. A name is never a
  base64Binary, so the length holds of every name.
- **Neither check cleans.** The string is refused, never rewritten.

## Consequences

**What it buys.** FHIR JSON this package reads or writes can be exchanged
as UTF-8, and a string R4's string type cannot carry is refused at the
JSON layer, where a host that never calls `string()` still meets it.

**What it costs.**

- **A host whose FHIR JSON held a lone surrogate, or a string past 1 MB
  that is not canonical base64, is refused now.** What it wrote before
  was a value R4 or UTF-8 does not carry.
- **Without the element's type, a string past 1 MB that happens to be
  canonical base64 is kept**, even when the element is a FHIR `string`.
  A later package that knows the type can refuse it as a string; this
  layer cannot tell that string from a PDF's bytes, and holding every
  JSON string to 1 MB would refuse a PDF attachment 0008 still writes.
- **Control characters, U+FFFE and U+FFFF stay unchecked in FHIR JSON.**
  Host texts refuse them; JSON still carries a `\u0001` a host wrote, as
  0004 left it.

**What it forecloses.** Nothing of 0008's unbounded PDF.

## Alternatives considered

- **Every JSON string held to 1 MB, base64Binary included.** Rejected: a
  PDF attachment whose base64 is longer than 1 MB would be refused. On
  1 January 2027, `writeJson` of a 786,433-byte PDF's canonical base64
  (1,048,580 characters) was refused as `too-long` at `$.data` when the
  exception was taken out, and 0008 set no such bound.
- **The 1 MB limit only in `string()` and `text()`.** Rejected: a host
  that reads or writes FHIR JSON without those primitives would still
  carry a string R4 refuses, which is the gap this record closes.
- **Lone surrogates replaced by U+FFFD.** Rejected: that would change the
  string without a word, which 0004 and 0045 already refuse to do.
- **Counting UTF-16 units, as JavaScript's `length` does.** Rejected: R4
  counts characters, and a pair is one character.

## Older records

- [0004](0004-fhir-json-is-written-and-read-exactly-with-primitives-of-its-own.md)
  still decides how FHIR JSON is written and read; this holds two rules
  it left unchecked.
