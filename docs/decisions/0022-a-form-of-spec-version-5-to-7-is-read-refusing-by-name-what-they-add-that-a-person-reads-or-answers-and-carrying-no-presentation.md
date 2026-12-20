# 0022 — Read a form of spec version 5, 6 or 7, refusing by name what they add that a person reads or answers, and carrying none of what is presentation

- **Status:** accepted; its refusal of a field's `description` superseded, the help text a help item in the item it explains, by [0023](0023-a-fields-help-text-is-a-help-item-in-the-item-it-explains.md); its refusal of a field's `placeholder` superseded, the example R4's `entryFormat`, translated and never an answer, by [0024](0024-a-fields-example-answer-is-r4s-entryformat-translated-and-never-an-answer.md); its refusal of a field's `default` superseded, the default what its item starts with, written as the answer it is, by [0025](0025-a-fields-default-is-what-its-item-starts-with-written-as-the-answer-it-is.md); its refusal of an option's `exclusive` superseded, the option R4's `questionnaire-optionExclusive` and an answer holding it beside another refused, by [0026](0026-an-option-chosen-alone-is-r4s-optionexclusive-and-an-answer-holding-it-beside-another-is-refused.md); its refusal of a field's `precision` superseded, the width a time's or an instant's values are written at and a time with a fraction refused, by [0027](0027-a-times-or-an-instants-precision-is-the-width-its-values-are-written-at-and-a-time-with-a-fraction-is-refused.md); its refusal of `optionsReads`, left to a decision, decided and kept, by [0028](0028-a-list-of-options-from-a-source-is-r4s-answervalueset-under-the-hosts-base-and-the-answers-a-source-is-told-are-refused.md)
- **Date:** 2026-12-20
- **Deciders:** Daniel Bacher
- **Supersedes in part:** [0020](0020-formancy-0-15-0-throughout-and-forms-of-spec-versions-5-to-7-refused-whole-until-a-decision-maps-them.md),
  its refusal of a form of spec version 5, 6 or 7 whole at its version.
- **Extends:** [0006](0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md),
  whose line between what an item says and what it does not carry this
  record draws for the properties 5 to 7 add.
- **Verified by:** the questionnaire package's suite and `pnpm test:repo`
  on 20 December 2026. Each case below was watched failing first: before
  the version list was widened, every one failed at `form.specVersion`,
  the form refused for its version; each fault planted after it was put
  back, its file's SHA-256 compared before and after:
  - **`packages/health-questionnaire/src/questionnaire.test.ts`**, in the
    `test` job -- `SPEC_VERSIONS_MAPPED` is every version the
    `@formancy/spec` it reads reads, and no other ("expected [ '1', '2',
    '3', '4' ] to deeply equal [ '1', '2', '3', '4', '5', '6', '7' ]"
    before); and a form of 5, of 6 and of 7 holding only version 4's
    constructs, a page, a choice and a visible rule among them, is the
    same Questionnaire, byte for byte, as the same form of 4. A version
    no release reads, 8, is still refused at `form.specVersion`.
  - **`packages/health-questionnaire/src/items.test.ts`**, in the same
    suite -- a field's `description`, `placeholder` and `default`, a time's
    `precision`, an option's `exclusive`, and the `optionsReads` beside an
    `optionsSource` are each refused at their path; a `shuffle`, an
    option's `keepPlace`, a number's `grouping` and `decimals`, and an
    `autocomplete` purpose leave the item the one written without them.
    The description's and the exclusive's cases failed again with their
    entries in `properties.ts` set to `not carried` ("expected [ …(2) ]
    to deeply equal [ …(3) ]").
  - **`packages/health-questionnaire/src/conditions.test.ts`** -- a
    `suggest` and an `offered` rule are refused at their `kind`, and a
    visible rule that calls `hasRole("reviewer")` at its `cel`, each in a
    version 7 form.
  - **`packages/health-questionnaire/src/response.test.ts`** -- the
    answers to a form of 7 are the QuestionnaireResponse the same answers
    to the same form of 4 are, byte for byte.
  - **`packages/health-questionnaire/src/properties.ts`**, in `pnpm
    typecheck` -- its two tables are typed `satisfies Record<keyof
    FieldDef, Handling>` and `Record<keyof FieldOption, Handling>`, so a
    property the spec has and the table does not, or the other way round,
    fails the build. Failed with `grouping` taken out (TS1360, "does not
    satisfy the expected type 'Record<keyof FieldDef, Handling>'") and
    with an option property `colour` added (TS2353, "'colour' does not
    exist in type 'Record<keyof FieldOption, Handling>'").
  - **`scripts/validator/corpus.test.mjs`**, in `pnpm test:repo` -- the
    corpus's intake is a form of version 7 carrying each property this
    record does not carry; with `SPEC_VERSIONS_MAPPED` put back to 1 to 4
    and the package built again, the suite failed to load: "the package
    refused a corpus submission: form.specVersion". Its 52 entries are
    byte for byte, by SHA-256, what they were with the intake at 4, and
    the validator gate judges them in CI as before.

## Context

[0020](0020-formancy-0-15-0-throughout-and-forms-of-spec-versions-5-to-7-refused-whole-until-a-decision-maps-them.md)
moved the packages to formancy 0.15.0, whose `@formancy/spec` reads
versions 1 to 7 and whose admin writes 7 into every form it makes, and
refused 5 to 7 whole at their version until a decision mapped what they
add. Every form formancy's admin makes was refused.

What 5 to 7 add is formancy's version ledger,
`packages/spec/src/version-ledger.ts` at its tag `v0.15.0`, read on
20 December 2026. No field type, no layout kind and no document property:
- **on a field**, from 5, `description`, the help text under a question
  (formancy.ai 0194); `autocomplete`, the input purpose a browser fills a
  box for (0195); `placeholder`, an example of the answer in the empty box
  (0196); `default`, the answer a fresh form starts with (0197); and
  `shuffle`, which formancy calls "Presentation only" (0200). From 6, a
  time's and an instant's `precision`, the width of every answer, fractions
  of a second included (formancy.ai 0238). From 7, `optionsReads`, the
  answers a source of options is told, "only beside `optionsSource`"
  (0252), and a number's `grouping` and `decimals`, "how the answer is
  shown and typed, never what is stored" (0254);
- **on an option**, from 5, `exclusive`, chosen alone or not at all, which
  the engine holds an answer to (0199), and `keepPlace`, where a shuffled
  option stays (0200);
- **on a rule**, from 5, a validate rule's `message` (0198); from 7, the
  kinds `suggest` (0249) and `offered` (0262) and an offered rule's
  `option`;
- **in an expression**, from 7, the calls `hasRole(string)` (0261), `dec`,
  `round` and `roundSignificant`.

formancy froze version 7 (formancy.ai 0269), so a later release adds
nothing to 1 to 7: what it adds is a version 8, refused at its version. A
field without a `precision` keeps every answer width it had before
(formancy.ai 0238 supersedes 0067 only for a field that declares one).

Much of it is already refused here. Every rule but a visible, a skip and a
computed one is refused at its `kind` (0006), a validate rule's `message`
and an offered rule's `option` with it. The CEL reader takes a comparison
of an answer with a literal and nothing else, so a call is refused at the
rule's `cel`. An `optionsSource` is refused, and `optionsReads` stands
only beside one. And 0006 already does not carry what says how a form
looks and not what it collects or what an answer means: a widget, a
datagrid's columns, a repeater's button labels, an option's picture, the
form's layouts.

## Decision

- **health-questionnaire reads a form of every version `@formancy/spec`
  0.15.0 reads**, 1 to 7: `SPEC_VERSIONS_MAPPED` lists them, and a form of
  any other is refused at `form.specVersion`, as before.
- **Every property a field or an option can carry has one handling,
  written once** in `packages/health-questionnaire/src/properties.ts`:
  `mapped` (the mapping reads it, and writes it or refuses it by what it
  holds), `refused` (refused, by name, whatever it holds), `with its type`
  (it stands only on a field type that is refused, and goes with it), or
  `not carried`. The refusals of a field and of an option read the table.
- **Refused by name**, until a decision maps each: a field's
  `description`, `placeholder`, `default` and `precision`, an
  `optionsReads`, and an option's `exclusive`. Each says what a person
  reads or answers, or what an answer may be.
- **Not carried**, as presentation: `autocomplete`, `shuffle`, an option's
  `keepPlace`, `grouping` and `decimals`.
- **The rules and the calls 5 to 7 add are refused as before**, at a
  rule's `kind` or its `cel`; the tests hold that for a version 7 form.
- **The corpus's intake is a form of version 7**, carrying every property
  this record does not carry, and its resources are what they were.

## Consequences

**What it buys.**
- A form formancy's admin makes is exported when it holds nothing this
  record refuses, and what it does hold is refused at its name rather
  than at the form's version.
- A property is never read as though it were not there: a spec release
  that adds one, or takes one away, fails the build until the table says
  what it is.
- Nothing a package writes changed.

**What it costs.**
- **A form with help text, an example answer, a default, a precision, an
  exclusive option or a source told answers is still refused whole.**
  formancy's admin may write help text and examples into many forms; each
  is the next decisions' to map, where SDC has an element for it (a help
  item, `entryFormat`, `initial[x]`, `questionnaire-optionExclusive`).
- **Refused whatever it holds.** `exclusive: false` says nothing a
  Questionnaire would miss, and refuses the form all the same: the table
  decides by the property, never by its value.
- **What is not carried is not there.** A Questionnaire rendered
  elsewhere shows options in the order written, numbers without grouping
  or places, and no purpose a browser fills a box for; its answers are
  the same.
- **The table is a claim beside the code.** `refused` is what the
  refusals read, but `mapped` says that items.ts and its modules read a
  property, which their tests hold and the table does not.
- **0.1.0 still refuses every form of 5 to 7.** `main` reads them; the
  next release carries this.

**What it forecloses.** A form of version 5 to 7 refused for its version
alone, and a property of one read as though it were not there.

## Alternatives considered

- **Refusing every property 5 to 7 add by name, presentation included.**
  Rejected: 0006 already carries no widget, picture or layout, and a
  shuffle refused beside a widget not carried would draw that line
  nowhere; a form that shuffles its options would be refused for nothing
  its answers say.
- **Mapping help text, examples, defaults and exclusive options now.**
  Rejected for this change: each is a decision of its own -- a help
  item's linkId beside the field keys, `entryFormat`'s translations, an
  `initial` of the item's own type for the validator to judge, an
  exclusive option's extension in R4 -- with its own corpus form, and
  this change reads versions and writes nothing new, which its
  byte-identical corpus shows.
- **Refusing 5 to 7 whole, as 0020 did.** Rejected: every form formancy's
  admin makes is version 7.
- **Reading what each version adds from `@formancy/spec`.** Not possible:
  the version ledger is not exported, and a property's handling is a
  decision about FHIR, which no spec release can make.

## Older records

Each was read again and stamped
(`node scripts/release-report/limitations.mjs --stamp NNNN`), its Status
line naming this record.

- [0006](0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md)
  still decides the mapping; its line of what is not carried is drawn
  here for 5 to 7, and a version other than 1 to 7 is refused first.
- [0020](0020-formancy-0-15-0-throughout-and-forms-of-spec-versions-5-to-7-refused-whole-until-a-decision-maps-them.md)
  still decides the move to 0.15.0; its refusal of 5 to 7 whole is
  superseded here.
