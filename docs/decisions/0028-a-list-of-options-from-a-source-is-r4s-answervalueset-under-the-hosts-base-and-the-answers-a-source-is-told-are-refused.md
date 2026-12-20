# 0028 — A list of options from a source is R4's answerValueSet under the host's base, and the answers a source is told are refused

- **Status:** accepted
- **Date:** 2026-12-20
- **Deciders:** Daniel Bacher
- **Supersedes in part:** [0006](0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md),
  its refusal of `optionsSource`, and
  [0013](0013-the-demo-reads-its-questionnaire-out-from-the-bytes-it-shows-and-renders-no-questionnaire.md),
  its read-out's refusal of answers from a value set.
- **Decides:** what [0022](0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md)
  left refused until a decision mapped it, a field's `optionsReads`: it
  stays refused.
- **Verified by:** the questionnaire package's suite, the demo's and
  `pnpm test:repo` on 20 December 2026, and the validator gate run here
  the same day. Each case below was watched failing first -- the
  package's at the source, refused ("nothing in the resource says what it
  says, and nothing here approximates it") -- and each fault planted after
  it was put back, its file compared byte for byte before and after:
  - **`packages/health-questionnaire/src/items.test.ts`**, in the `test`
    job -- a select's and a list of ticks' source is the item's
    `answerValueSet`, `<base>/ValueSet/<source>`, after `required`, with
    no `answerOption`; a default is `initial`, a coding of
    `<base>/CodeSystem/<source>` with no display, after `answerValueSet`,
    and one R4's code grammar refuses is refused at it as `grammar`; an
    `optionsReads` beside a source is refused at it, and the source is
    not.
  - **`packages/health-questionnaire/src/answers.test.ts`** -- an answer
    and each tick is a coding of the source's code system, its code the
    value, with no display; a value R4's code grammar refuses, a value of
    another type and a tick given twice are refused as any choice's are.
    With an answer written as an option's coding, this case and the
    default's failed.
  - **`packages/health-questionnaire/src/conditions.test.ts`** -- a rule's
    literal on a select or a list of ticks from a source is an
    `answerCoding` of the source's code system. With that branch taken
    out, it failed.
  - **`scripts/validator/corpus.test.mjs`**, in `pnpm test:repo` -- every
    field type that offers options, offered a source in their place with a
    default, a condition and an answer, writes `answerValueSet`, an
    `initial` `valueCoding`, an `enableWhen` `answerCoding` and an
    answer's `valueCoding`, and the corpus holds each on an item of a
    value set. Failed before the intake held one ("expected [ 'answer
    valueCoding', …(3) ] to deeply equal []").
  - **The validator gate**, `scripts/validator.mjs` and the `validator`
    job -- its first run refused both intake responses, and every
    document carrying the urgent one, for `Terminology_TX_ValueSet_NotFound`,
    which no entry registered; registered, with the reason below,
    validator 7.0.2, run here on Java 25 against the registered packages,
    judged the corpus's 53 resources as it expects.
  - **`apps/demo/src/read-out.test.ts`** and **`read-out-view.test.tsx`**
    -- the intake read out whole, the site's value set by its canonical
    and no options, and the condition on it by its code, with no display;
    a value set beside options (R4's que-4) refused at the item, and one
    named by no text at its member. Each of the three branches, planted
    out alone, failed its case.

## Context

A formancy select may take its options from a source instead of the
form, `optionsSource`: "A NAME in the document. The deployment resolves
it. Never a URL", matching `^[a-z][a-z0-9-]*$` and at most 64
characters, exclusive of `options`
([formancy.ai 0077](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0077-options-may-come-from-a-named-source.md));
a list of ticks may too
([formancy.ai 0085](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0085-a-tag-picker-is-a-widget-and-a-widget-has-a-version.md)),
and a radio may not. Probed with `@formancy/spec` 0.15.0's
`validateSchema` on 20 December 2026, a form of spec version 2 or later
may name one. What a select from a source stores, in 0077's words, is "a
string of 1 to 200 characters that the deployment's own source confirmed
was a member at the instant the submission was accepted — or, where the
deployment supplied no `members` function, that nothing checked at all";
its label is not stored. From
version 7 a field may also name `optionsReads`, the data paths of other
answers the source is told, so that a city's list follows its canton's
([formancy.ai 0252](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0252-a-list-from-a-source-can-be-told-the-answers-it-depends-on.md)).
[0006](0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md)
refused a source, and
[0022](0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md)
`optionsReads` beside it.

R4 names a list of answers the Questionnaire does not hold by
`Questionnaire.item.answerValueSet`, a canonical of a ValueSet, never
beside `answerOption` (que-4), only on a choice (que-5); an item with no
`answerOption` may carry `initial` (que-11). SDC 4.0.0 narrows a list by
other answers only by an expression: `answerExpression`, a FHIRPath, CQL
or x-fhir-query Expression the renderer evaluates against the response.
0006 writes no FHIRPath until a record admits an engine.

Measured with validator 7.0.2 offline (`-tx n/a`) on 20 December 2026,
the value set and its code system unknown to every registered package:
`answerValueSet` is information, `TYPE_SPECIFIC_CHECKS_DT_CANONICAL_RESOLVE`;
a coding it starts with, and an `enableWhen` comparing with one, are
information, `UNKNOWN_CODESYSTEM`; an answer is a warning,
`Terminology_TX_ValueSet_NotFound`, "ValueSet '…' not found", beside
that information.

## Decision

- **A source is the item's `answerValueSet`, `<base>/ValueSet/<source>`**,
  the host's canonical base and the source's name, as the Questionnaire's
  url is `<base>/Questionnaire/<id>`: an identifier, never fetched. The
  item holds no `answerOption`.
- **An answer is a coding of `<base>/CodeSystem/<source>`**, its code the
  value formancy holds, with no display, which the submission does not
  hold. So is a default, as `initial`, and a rule's literal, as an
  `enableWhen`'s `answerCoding`. One function writes the coding
  (options.ts), for all three.
- **Whether a code is a member is the source's to say.** The answers'
  export holds a value to R4's code grammar and refuses it as `grammar`
  otherwise, a value of another type as `answer-type`, a tick given twice
  as `option`, as for any choice; it checks no membership, having no list
  to check against.
- **`optionsReads` is refused, at it, whatever it holds**, as `unmapped`.
- **The corpus's intake ends its first page with a select from a
  source**, `sites`, with a default, a condition on it and an answer in
  each submission; its guard derives what the package writes of a source
  from the package and holds the corpus to it.
- **The validator's warning on an answer is registered**, by its id, in
  `scripts/validator/warnings.json`, with the measurement above.
- **The demo's read-out reads `answerValueSet`**: an item's value set is
  drawn by its canonical in place of its options, a condition on it by
  the code it names, and a value set beside options is refused, as que-4
  forbids.

## Consequences

**What it buys.**
- A form whose list comes from a source the deployment names is exported,
  when nothing else in it is refused, with its answers, defaults and
  conditions, and the validator accepts it.
- The same source in two forms, or in two fields, is one value set and
  one code system: an answer to either is the same coding.

**What it costs.**
- **The host publishes what the Questionnaire names.** A receiver that
  resolves `<base>/ValueSet/<source>` finds nothing unless the host
  publishes a ValueSet there that includes `<base>/CodeSystem/<source>`'s
  codes. Nothing here writes, publishes or checks either: this is no
  terminology service. A host that names its value sets otherwise cannot
  say so yet; that is a reason to add a context member.
- **No display.** A receiver that does not resolve the value set shows a
  code, and formancy stores no label to write.
- **Membership is unchecked here.** A code is written as the submission
  holds it: one formancy's server confirmed when it accepted the
  submission, where the deployment supplied a `members` function, and one
  nothing checked where it did not, which a submission does not say. The
  gate cannot check it
  either, offline, with no package holding the host's value set; the
  warning that says so is accepted by its id wherever the corpus raises
  it, as 0006 names of every entry, so a value set any other resource
  names that the gate cannot find would pass too.
- **A list that follows other answers is refused.** A form whose source
  is told other answers is not exported: written as an expression, it
  needs an engine no record admits; dropped, it would offer the whole
  list, which formancy does not.
- **0.1.0 still refuses every form of 5 to 7, and a source in every
  version.** `main` maps it; the next release carries it.

**What it forecloses.** A source's list frozen into the Questionnaire as
options of its own, or an answer from a source given a display the
submission does not hold.

## Alternatives considered

- **The source's members as `answerOption`, handed over by the host at
  export.** Rejected: the Questionnaire would state a fixed list where
  formancy's follows the source, and the host would resolve every source
  at every export, through a port the packages do not have.
- **The code system under the Questionnaire's url, as a form's own
  options are.** Rejected: one source in two forms would be two code
  systems, and the same member two codings.
- **A canonical per source, named by the host in the context.**
  Deferred: one more member every host supplies for every source, where
  the base already names the Questionnaire the same way. A host whose
  value sets stand elsewhere is the reason to add it.
- **`optionsReads` as an `answerExpression` of x-fhir-query.** Rejected:
  its query embeds FHIRPath, which 0006 writes none of.
- **`optionsReads` passed over, the whole value set offered.** Rejected:
  an approximation; a person would be offered what formancy does not
  offer them.
- **Refusing a source, as 0006 did.** Rejected: R4 has the element, the
  validator accepts what it is written with, and what it leaves unchecked
  can be said.

## Older records

Each was read again and stamped
(`node scripts/release-report/limitations.mjs --stamp NNNN`), its Status
line naming this record.

- [0006](0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md)
  still decides how a form becomes a Questionnaire; its refusal of
  `optionsSource` is superseded here, and its limitation no longer names a
  sourced list.
- [0013](0013-the-demo-reads-its-questionnaire-out-from-the-bytes-it-shows-and-renders-no-questionnaire.md)
  still reads the demo's Questionnaire from its bytes and refuses what it
  cannot read; it now reads answers from a value set.
- [0022](0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md)
  still reads forms of 5 to 7; the refusal of `optionsReads` it left to a
  decision is decided here, and kept.
