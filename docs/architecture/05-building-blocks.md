# 5. Building blocks

## Level 1 — the layers

Dependencies point downward only. Every package below the line marked
*private* is published, and none of them has a framework, Node or the
network ([§2](02-constraints.md#technical-constraints)).

```
    apps/demo                      private, never published: the demo at
                                   formancy.ai/health/, the packages run on
                                   the corpus's synthetic referral in a
                                   browser
    health-corpus                  private test support, never published:
                                   the referral letter Report renders, and
                                   the documents the validator gate judges
─────────────────────────────────────────────────────────── private ──
L2  health-ch                      a referral → a CH ORF document: its
                                   people and orders in CH Core, the
                                   answers, the Swiss identifiers checked
─────────────────────────────────────────────────────────────────────
L1  health-questionnaire           health-document
    a form → Questionnaire         a PDF → DocumentReference, Binary
    its answers → Response         resources → a document Bundle,
                                   its Composition's narrative
─────────────────────────────────────────────────────────────────────
L0  health-core                    primitives · FHIR JSON · Refusal ·
                                   base64Binary · references by name ·
                                   the readers of a host's context ·
                                   XHTML text

    beside them, depended on by no package:
    scripts/validator.mjs, scripts/validator/    the validator gate
    docs/release/                                the registers it runs on,
                                                 and the release report's
    scripts/install-test.mjs,                    the install gate, under Node
    scripts/install-browser.mjs                  and in the browsers
    docs/getting-started.md                      the guide it compiles and runs
    scripts/release-report/                      the release report
    apps/demo/scripts/, scripts/browsers.mjs     the demo's browser gate
    scripts/pictures.mjs, scripts/pictures/      the README's pictures of the demo
```

| Package | Published | May import | Record |
|---|---|---|---|
| `@formancy/health-core` | yes | nothing, in production | [0004](../decisions/0004-fhir-json-is-written-and-read-exactly-with-primitives-of-its-own.md), [0008](../decisions/0008-a-document-is-a-bundle-of-what-it-refers-to-and-a-pdf-its-own-bytes-never-an-unproved-pdf-a.md) |
| `@formancy/health-questionnaire` | yes | health-core, and `@formancy/spec` at exactly the release it reads forms through | [0006](../decisions/0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md), [0007](../decisions/0007-a-formancy-submission-is-a-questionnaireresponse-of-the-same-mapping-refused-whole-where-an-answer-cannot-be-one.md) |
| `@formancy/health-document` | yes | health-core alone, and no renderer: the PDF is the host's, and a producer of PDF/A is named as text, never imported | [0008](../decisions/0008-a-document-is-a-bundle-of-what-it-refers-to-and-a-pdf-its-own-bytes-never-an-unproved-pdf-a.md), [0019](../decisions/0019-a-pdf-a-2b-is-attached-from-a-producer-the-validator-gate-proves-and-whose-own-metadata-says-so.md) |
| `@formancy/health-ch` | yes | health-core, health-document and health-questionnaire; `@formancy/spec` only as a devDependency, for the forms its tests answer | [0009](../decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md) |
| `@formancy/health-corpus` | no, private | health-core, health-document, and Formancy Report's `report-spec`, `report-runtime` and `report-render-pdf`, each at the exact release the README's [table](../../README.md#what-it-is-built-and-judged-against) names: the only place Report is a dependency | [0008](../decisions/0008-a-document-is-a-bundle-of-what-it-refers-to-and-a-pdf-its-own-bytes-never-an-unproved-pdf-a.md), [0002](../decisions/0002-depend-on-upstream-never-copy-it.md) |
| `@formancy/health-demo` | no, private, served at formancy.ai/health/ | health-core, health-questionnaire, health-document and health-ch; formancy's `@formancy/core`, `@formancy/react`, `@formancy/spec` and `@formancy/themes`, each at the exact release its manifest pins, its stylesheets imported and none copied; React, and the faces from Fontsource; at build, health-corpus, whose letter the build renders and whose `@formancy/health-corpus/documents` the page bundles. Never Formancy Report in the page | [0012](../decisions/0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md), [0002](../decisions/0002-depend-on-upstream-never-copy-it.md), [0008](../decisions/0008-a-document-is-a-bundle-of-what-it-refers-to-and-a-pdf-its-own-bytes-never-an-unproved-pdf-a.md) |

The *May import* column restates the records and the package path in
[`CLAUDE.md`](../../CLAUDE.md#how-the-pieces-fit), and nothing compares
them, so a change to one is made to the others in the same pull request,
and review holds that. That every package is named here, and every module
and script named as code is a file git would commit, the architecture's
guard holds ([0010](../decisions/0010-the-architecture-is-documented-in-arc42s-sections-held-to-the-repository-by-a-guard.md)).

**One app, the demo.** `apps/demo` is a page, not the product
([0012](../decisions/0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)): the
corpus's synthetic referral filled with formancy's React renderer, and
what the packages make of it, in the visitor's browser. Its colours are
`@formancy/themes`' as the release its manifest pins ships them, the
workbench, formancy.ai's room after it and Blueprint for the form, at
0.17.0, imported
([0015](../decisions/0015-the-demo-wears-formancy-ais-room-imported-from-formancy-0-6-0-and-the-packages-read-forms-through-the-same-release.md),
[0042](../decisions/0042-formancy-0-17-0-throughout-and-the-demo-stands-in-the-light-room.md)),
and its own stylesheet states
none and declares no variable
([0002](../decisions/0002-depend-on-upstream-never-copy-it.md)); its build
holds the resources it shows first to the validator gate's corpus, byte
for byte, and carries the letter only as the bytes
[`docs/release/letter.json`](../release/letter.json) registers. It asks
for every face its stylesheets declare as it starts
([`faces.ts`](../../apps/demo/src/faces.ts)), so that nothing shown or
typed later asks the server for one -- in WebKit, while each face's first
file arrives -- and what jsdom cannot see of it its browser gate measures
in Chromium, Firefox and WebKit, what they disagree on named and held in
[`browsers.mjs`](../../scripts/browsers.mjs)'s table and
[`gate-facts.mjs`](../../apps/demo/scripts/gate-facts.mjs)
([`browser-test.mjs`](../../apps/demo/scripts/browser-test.mjs),
[§10](10-verification.md#102-the-gates), [0014](../decisions/0014-the-demos-browser-gate-runs-in-chromium-firefox-and-webkit-and-each-fact-the-browsers-disagree-on-is-named-and-held.md)). It reads its Questionnaire out
above the JSON, from the bytes it shows and never from the form, each
item leading to the field the form drew for it where formancy's renderer
draws one with the id its engine mints that takes the keyboard; it renders no Questionnaire
([0013](../decisions/0013-the-demo-reads-its-questionnaire-out-from-the-bytes-it-shows-and-renders-no-questionnaire.md)).
The README's pictures of it are taken by a script from its build, in
Chromium, and held to the text they show
([0016](../decisions/0016-the-readmes-pictures-of-the-demo-are-taken-by-a-script-and-held-to-the-text-they-show.md)).
The packages still have no page and no network.

The packages the plan proposes next, each depending only on those before
it, are in [`CLAUDE.md`](../../CLAUDE.md#how-the-pieces-fit); each arrives
with the record that says what it may import.

### What holds the layers

- **A package resolves only what its manifest declares.**
  [`.npmrc`](../../.npmrc) sets `node-linker=isolated`, so an import of a
  package the manifest does not name is a compile error in
  `pnpm typecheck`. Watched on 17 October 2026, each of these imports
  planted and refused:
  - `@formancy/spec` in health-document;
  - health-questionnaire in health-core;
  - Report's renderer in health-core;
  - Report's renderer in health-questionnaire.
- **Nothing from `node_modules` is inlined.** Each package's
  [`tsdown.config.ts`](../../packages/health-ch/tsdown.config.ts) bundles
  no package, so tsdown refuses one the manifest does not declare as a
  production or peer dependency, and `pnpm build` fails: a devDependency,
  such as health-ch's `@formancy/spec`, cannot reach a published package's
  code. Watched on 17 October 2026, a re-export of one of
  `@formancy/spec`'s values planted in health-ch's index, refused, and the
  file put back.
- **What a manifest may declare.** An upstream `@formancy/*` package only
  at an exact released version
  ([`scripts/upstream-deps.mjs`](../../scripts/upstream-deps.mjs),
  [0002](../decisions/0002-depend-on-upstream-never-copy-it.md)); in a
  published package, nothing whose licence is not permissive, which refuses
  Report's and Data's source-available packages there
  ([`scripts/dependency-licences.mjs`](../../scripts/dependency-licences.mjs)).
- **No Node, no DOM.** The published packages compile without
  `@types/node` and against the ECMAScript library alone, as
  [formancy.ai 0008](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0008-layered-packages.md)
  holds its core packages; [§2](02-constraints.md#technical-constraints)
  says what was planted to watch it.
- **What nothing holds.** That health-core takes no sibling,
  health-document no health-questionnaire, and neither of them health-ch,
  is the manifests' and review's:
  the licence guard walks through a sibling as this repository's own, so a
  manifest that added one, or a third-party package under a permissive
  licence that no record admits, would fail no gate.

## Level 2 — inside each package

### `@formancy/health-core` (L0)

The primitives every resource is made of, FHIR JSON, and the readers
every package reads a host's context with. No production dependency
([0004](../decisions/0004-fhir-json-is-written-and-read-exactly-with-primitives-of-its-own.md),
[0009](../decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md)).

| Module | Responsibility |
|---|---|
| [`version.ts`](../../packages/health-core/src/version.ts) | `FHIR_VERSION`, the release every resource is written for, typed as its literal; independent of the npm version |
| [`numbers.ts`](../../packages/health-core/src/numbers.ts) | decimal, integer, positiveInt and unsignedInt as a `FhirNumber`: the text, checked once, told apart by a private field; a JavaScript number refused. `compareNumbers`, by value and exactly, for reading what a number means and never for writing one |
| [`strings.ts`](../../packages/health-core/src/strings.ts) | date, dateTime, instant, time, id, code, uri, uuid and `language` as checked strings, branded with their type; nothing completed or normalised |
| [`base64.ts`](../../packages/health-core/src/base64.ts) | base64Binary in RFC 4648's one canonical spelling, written, checked and read back, character by character ([0008](../decisions/0008-a-document-is-a-bundle-of-what-it-refers-to-and-a-pdf-its-own-bytes-never-an-unproved-pdf-a.md)) |
| [`references.ts`](../../packages/health-core/src/references.ts) | `reference()`: a resource type and an id, or a `urn:uuid:`, of the types R4 allows where it stands; an address refused |
| [`host.ts`](../../packages/health-core/src/host.ts) | The readers of a host's context, moved here from health-document so that every package refuses alike ([0009](../decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md)): `valueAt`, a value the object holds as its own; `needed` and `optional`, a value a primitive makes, or `absent`, a null handed to the primitive; `text`, a string with something but whitespace in it and nothing a resource cannot carry; `codeOf`, a code of a required binding; `known` and `objectAt`, an object read for the members its context names, one more refused as `unmapped` without its name; `readItems`, a list read at every index, a hole's too |
| [`characters.ts`](../../packages/health-core/src/characters.ts) | Which characters a resource can carry, XML 1.0's: no control character but the tab and the line breaks, no surrogate alone, no U+FFFE or U+FFFF. `string`, `text` and `xhtmlText` hold this one rule; FHIR JSON holds a lone surrogate and a string's length through the same walk of characters ([0051](../decisions/0051-fhir-json-refuses-a-lone-surrogate-and-a-string-past-r4s-1-mb.md)) |
| [`xhtml.ts`](../../packages/health-core/src/xhtml.ts) | `xhtmlText`: a text as XHTML element content, `&`, `<` and `>` escaped and nothing else changed, refused where XML cannot carry it; no XHTML is read |
| [`json.ts`](../../packages/health-core/src/json.ts), [`json-write.ts`](../../packages/health-core/src/json-write.ts), [`json-read.ts`](../../packages/health-core/src/json-read.ts) | FHIR JSON as values and the path writers `member` and `item`; `writeJson`, names in the order given and no whitespace; `readJson`, a parser of its own with its own stack, every number kept as its text; a lone surrogate and a string past R4's 1 MB refused, a canonical base64Binary past that length kept ([0051](../decisions/0051-fhir-json-refuses-a-lone-surrogate-and-a-string-past-r4s-1-mb.md)) |
| [`refusal.ts`](../../packages/health-core/src/refusal.ts), [`refusals.ts`](../../packages/health-core/src/refusals.ts) | `Refusal`, the one error every package refuses with -- a rule, a path, and never a value -- and `Refusals`, which collects one export's, so that each answers with all of them or with the resource |

### `@formancy/health-questionnaire` (L1)

A formancy form as an SDC Questionnaire, and a submission of it as a
QuestionnaireResponse, both from one mapping
([0006](../decisions/0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md),
[0007](../decisions/0007-a-formancy-submission-is-a-questionnaireresponse-of-the-same-mapping-refused-whole-where-an-answer-cannot-be-one.md)).
The form is read through `@formancy/spec`'s own validator, never its engine,
which is no dependency.

| Module | Responsibility |
|---|---|
| [`questionnaire.ts`](../../packages/health-questionnaire/src/questionnaire.ts) | `toQuestionnaire`, and `mapForm`, the mapping both exports walk: the spec version first, then formancy's `validateSchema`, then every field, rule and text |
| [`items.ts`](../../packages/health-questionnaire/src/items.ts), [`item-types.ts`](../../packages/health-questionnaire/src/item-types.ts), [`options.ts`](../../packages/health-questionnaire/src/options.ts), [`values.ts`](../../packages/health-questionnaire/src/values.ts) | One item per field, its key the linkId, a help text a help item in it ([0023](../decisions/0023-a-fields-help-text-is-a-help-item-in-the-item-it-explains.md)), an example its `entryFormat` ([0024](../decisions/0024-a-fields-example-answer-is-r4s-entryformat-translated-and-never-an-answer.md)), a default what it starts with, written as an answer ([0025](../decisions/0025-a-fields-default-is-what-its-item-starts-with-written-as-the-answer-it-is.md)), an option chosen alone R4's `questionnaire-optionExclusive`, which the answers' export reads back ([0026](../decisions/0026-an-option-chosen-alone-is-r4s-optionexclusive-and-an-answer-holding-it-beside-another-is-refused.md)), a time's or an instant's precision the width its values are written at, by formancy's own pattern ([0027](../decisions/0027-a-times-or-an-instants-precision-is-the-width-its-values-are-written-at-and-a-time-with-a-fraction-is-refused.md)), and a list from a source R4's `answerValueSet` under the host's base, its answers, default and literals codings of the source's code system ([0028](../decisions/0028-a-list-of-options-from-a-source-is-r4s-answervalueset-under-the-hosts-base-and-the-answers-a-source-is-told-are-refused.md)); which item type each field type becomes, decided in one table that the conditions read too; options as codings of a code system under the Questionnaire's url; a formancy value as the FHIR value of its item's type, decided once for a bound, a condition's literal and an answer |
| [`properties.ts`](../../packages/health-questionnaire/src/properties.ts) | What becomes of every property a field or an option can carry -- mapped, refused by name, refused with its type, or not carried -- one table each, typed against the spec's own `FieldDef` and `FieldOption`, which the refusals of a field and an option read ([0022](../decisions/0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md)) |
| [`places.ts`](../../packages/health-questionnaire/src/places.ts) | Where each field stands: its path in the form, its data path -- formancy's identity of an answer, which a page does not scope -- the page it is on, and what holds it |
| [`rules.ts`](../../packages/health-questionnaire/src/rules.ts), [`cel.ts`](../../packages/health-questionnaire/src/cel.ts), [`conditions.ts`](../../packages/health-questionnaire/src/conditions.ts) | The few rules that are simple comparisons, read from their CEL without evaluating it: a visible rule as `enableWhen`, a skip rule as its page's, negated, a computed field read-only; every other rule refused |
| [`texts.ts`](../../packages/health-questionnaire/src/texts.ts) | The default language's texts, and a `translation` for each language the host asks for; one missing is refused |
| [`response.ts`](../../packages/health-questionnaire/src/response.ts), [`answers.ts`](../../packages/health-questionnaire/src/answers.ts), [`enablement.ts`](../../packages/health-questionnaire/src/enablement.ts) | `toQuestionnaireResponse`, walked from `mapForm`'s items in their order; each value as its item's answers; whether an item is enabled, read as the HL7 FHIR validator reads `enableWhen` |
| [`observations.ts`](../../packages/health-questionnaire/src/observations.ts), [`extract.ts`](../../packages/health-questionnaire/src/extract.ts), [`observation-resource.ts`](../../packages/health-questionnaire/src/observation-resource.ts) | Which fields are observations, as the host says, held to the form and written on their items; `toObservations`, which takes their answers out of the response `response.ts` makes; the Observation written ([0043](../decisions/0043-the-answers-a-host-says-are-observations-are-taken-out-of-a-completed-response-each-by-its-code-and-in-its-unit.md)), of a value or of a group's components ([0046](../decisions/0046-a-group-the-host-names-with-its-components-is-one-observation.md)) |
| [`context.ts`](../../packages/health-questionnaire/src/context.ts), [`response-context.ts`](../../packages/health-questionnaire/src/response-context.ts) | What the host supplies, checked, a member neither names refused; `ResponseContext.profiles`, the host's claims, written after SDC's in the one place a response's meta is written ([0009](../decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md)) |
| [`resource.ts`](../../packages/health-questionnaire/src/resource.ts), [`response-resource.ts`](../../packages/health-questionnaire/src/response-resource.ts), [`refusals.ts`](../../packages/health-questionnaire/src/refusals.ts) | The resources written, typed with health-core's primitives; where a refusal of a form's export points |

### `@formancy/health-document` (L1)

A PDF by its own bytes, and a document Bundle of what its Composition
refers to, every reference resolved
([0008](../decisions/0008-a-document-is-a-bundle-of-what-it-refers-to-and-a-pdf-its-own-bytes-never-an-unproved-pdf-a.md));
the Composition's narrative, and the profiles the host names for the
Bundle and the Composition to claim ([0009](../decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md));
a PDF/A-2b from a producer the validator gate proves, whose own metadata
says so ([0019](../decisions/0019-a-pdf-a-2b-is-attached-from-a-producer-the-validator-gate-proves-and-whose-own-metadata-says-so.md)). What it may import is what
0008 decided: the producers it admits are text, and veraPDF, which proves
them, runs in a gate and is no dependency of any package.

| Module | Responsibility |
|---|---|
| [`pdf.ts`](../../packages/health-document/src/pdf.ts) | The bytes, the profile and the producer the host declares; one table of what a gate here proved -- for each PDF/A, its producers and the part and conformance its bytes must declare -- from which `PROVED_PDF_PROFILES` and `PROVED_PDF_PRODUCERS` are derived; a plain PDF by its first and last lines, a PDF/A-2b's identification by a linear scan of the copy, every other PDF/A refused as unproved |
| [`sha1.ts`](../../packages/health-document/src/sha1.ts) | SHA-1 for an attachment's hash, as FIPS 180-4 gives it, because nothing this package may use computes it: Node's is Node's, and the platform's is asynchronous and reached through `crypto`, which the exactness guard refuses |
| [`document-reference.ts`](../../packages/health-document/src/document-reference.ts) | `toDocumentReference`: the bytes copied once, by calling nothing they bring, and written in the attachment or in a Binary it names |
| [`bundle.ts`](../../packages/health-document/src/bundle.ts), [`composition.ts`](../../packages/health-document/src/composition.ts), [`entries.ts`](../../packages/health-document/src/entries.ts) | `toDocumentBundle`, the Bundle claiming `DocumentContext.profile` where the host names one; the Composition from what the host says, claiming `CompositionContext.profile`, with its narrative, `generated`, of its title and its sections' titles as headings, escaped by health-core's `xhtmlText` and never taken from a host; the host's entries, each written and read back by health-core, so the Bundle shares nothing with the host's objects |
| [`links.ts`](../../packages/health-document/src/links.ts), [`targets.ts`](../../packages/health-document/src/targets.ts) | Every reference in a resource, at any depth; the types R4 allows each element to name, in one table |
| [`attachments.ts`](../../packages/health-document/src/attachments.ts) | Each attachment held to the bytes it carries or names: size, hash, media type |
| [`context.ts`](../../packages/health-document/src/context.ts), [`resource.ts`](../../packages/health-document/src/resource.ts) | The datatypes this package reads of a host's context -- a coding, a reference, an identifier -- with health-core's readers; the resources written, typed with health-core's primitives, `Narrative` and `Claims` among them |

### `@formancy/health-ch` (L2)

Switzerland: a CH ORF document of the host's referral, its patient, author
and orders in CH Core's profiles and the answers health-questionnaire
wrote, the Questionnaire named by its versioned canonical and not carried,
assembled by health-document; nothing is sent ([0009](../decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md)). It writes only what
CH Core and CH ORF add -- the people, the orders, the identifiers, the
claims -- and decides nothing of a Composition again
([§4](04-solution-strategy.md#6-a-country-is-a-package-on-the-generic-ones)).

| Module | Responsibility |
|---|---|
| [`document.ts`](../../packages/health-ch/src/document.ts) | `toChOrfDocument`: health-ch's own reading of the context first, every refusal at once, then health-document asked to assemble what passed; health-document's refusals of the host's values given at the host's paths, and one of anything health-ch wrote thrown as a bug; the entries in the order of CH ORF's own example ([§6.4](06-runtime-view.md#64-a-referral-becomes-a-ch-orf-document)) |
| [`context.ts`](../../packages/health-ch/src/context.ts) | What the host says of a referral, each object read for the members it names: the Composition's values, the patient, the author with their practitioner and organisation, the orders, the answers; R4's codes for an order, and the genders CH Core takes |
| [`people.ts`](../../packages/health-ch/src/people.ts) | The Patient, Practitioner, Organization and PractitionerRole as CH Core profiles them, ch-pat-1's and ch-pat-2's warnings and ch-pract-1's error held as refusals |
| [`service-request.ts`](../../packages/health-ch/src/service-request.ts) | Each order as CH ORF's ServiceRequest: the placer's number typed PLAC, R4's status, intent and priority, the patient, the author's role as requester |
| [`response.ts`](../../packages/health-ch/src/response.ts) | The host's answers, copied once by health-core's writer and reader and held as copied: CH ORF's claim, the patient as subject, an author and a source among the document's entries, the Questionnaire by a versioned canonical, and no member toQuestionnaireResponse does not write |
| [`identifiers.ts`](../../packages/health-ch/src/identifiers.ts) | `gln()` and `ahvn13()`: a GLN's thirteen digits and GS1's check digit; an AHV number's 756, nine digits and GS1's check digit, without points; a host's own identifier under none of CH Core's Swiss systems, `CH_SYSTEMS`, in any case ([§8.5](08-crosscutting-concepts.md#85-identity-is-the-hosts-and-a-name-is-never-an-address)) |
| [`profiles.ts`](../../packages/health-ch/src/profiles.ts) | The releases of CH ORF and CH Core the document is written for; the profile each resource claims, with its guide's version but for the Bundle's, unversioned as CH ORF's Submit Bundle asks; and the codes those profiles fix, LOINC 93037-0 with its long common name |
| [`resource.ts`](../../packages/health-ch/src/resource.ts) | The resources written, typed with health-core's primitives; the Composition and the Bundle are health-document's, the response health-questionnaire's |
| [`test-support.ts`](../../packages/health-ch/src/test-support.ts) | The tests' synthetic host: local numbers under ITU-T's example arc, GLNs under GS1's prefix for examples, no AHV number that passes its check, and HL7's own codes |

### `@formancy/health-corpus` (private)

Test support, never published
([0008](../decisions/0008-a-document-is-a-bundle-of-what-it-refers-to-and-a-pdf-its-own-bytes-never-an-unproved-pdf-a.md)).
The guards that read every package walk it -- the trademark, size, test
matrix and codecov guards -- and those that read only what is published do
not: the exactness guard, the licence checks and the install gate.

| Module | Responsibility |
|---|---|
| [`referral.ts`](../../packages/health-corpus/src/referral.ts) | A synthetic referral letter in Swiss German, as a Formancy Report definition and its data; nothing in it computes, scores or suggests |
| [`pdf.ts`](../../packages/health-corpus/src/pdf.ts) | `renderReferral(profile)`: the letter resolved and drawn by Report's released packages, plain or with `pdfa: '2b'`, its creation date fixed, so the same bytes each time |
| [`documents.ts`](../../packages/health-corpus/src/documents.ts) | What a synthetic host says of the letter, and the DocumentReferences and documents health-document makes of it, plain or declared PDF/A-2b; `LETTER_PROFILES`, the two the letter is drawn as, and `REPORT_PRODUCER`, the producer its PDF/A-2b names, which its tests hold to health-corpus's manifest; an entry of its own as well, `@formancy/health-corpus/documents`, without the letter's renderer, which the demo bundles: the module the index re-exports, reaching health-core and health-document alone, as built, which [`corpus-documents.test.mjs`](../../scripts/corpus-documents.test.mjs) holds |

### `@formancy/health-demo` (private, the demo)

A page, never packed
([0012](../decisions/0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)).
The guards that read every workspace package walk it -- the trademark,
size, test matrix and codecov guards -- and those that read only what is
published do not: the exactness guard, the licence checks and the install
gate. Its own suite and its browser gate hold it instead.

| Module | Responsibility |
|---|---|
| [`src/build/plugin.ts`](../../apps/demo/src/build/plugin.ts) | The build's three modules, read in Node: the corpus's demo referral and measurements, the letter's two PDFs, plain and PDF/A-2b, taken through `registeredLetters`, and the facts the page states -- the registers' releases, the notices, CLAUDE.md's sentence -- after holding the page's first resources to the corpus's entries, byte for byte, or stopping the build |
| [`src/exports.ts`](../../apps/demo/src/exports.ts), [`examples.ts`](../../apps/demo/src/examples.ts), [`results.ts`](../../apps/demo/src/results.ts) | The one place the page calls the packages, the same in the build: what the sample and the answers make, every resource written by `writeJson`; what the page can open, the corpus's referral, its measurements ([0047](../decisions/0047-the-demo-has-a-second-example-measurements-and-shows-the-observation-of-the-field-chosen.md)), and the referral broken on purpose in one way each; and the results with their makers, their files and the one verdict over them |
| [`src/engine.ts`](../../apps/demo/src/engine.ts) | formancy's engine for the form, with a capability source of constants; formancy's words the page gives its renderer; and `targetOf`, the control formancy's engine names for a Questionnaire item's key, where its renderer draws one with that id, and whether the form shows it |
| [`src/read-out.ts`](../../apps/demo/src/read-out.ts), [`rows.ts`](../../apps/demo/src/rows.ts), [`item-facts.tsx`](../../apps/demo/src/item-facts.tsx) | The Questionnaire read out of the bytes its JSON region shows, by health-core's `readJson`, in the page's language: every item, its text, linkId, type, options -- or the value set they come from, by its canonical ([0028](../decisions/0028-a-list-of-options-from-a-source-is-r4s-answervalueset-under-the-hosts-base-and-the-answers-a-source-is-told-are-refused.md)) -- and conditions, refused whole where it holds a member or an extension it does not know or cannot be read ([0013](../decisions/0013-the-demo-reads-its-questionnaire-out-from-the-bytes-it-shows-and-renders-no-questionnaire.md)); a row of the list for each, or for each of the form's own fields where there is no Questionnaire, and the row a refusal's path is about ([0038](../decisions/0038-the-demo-is-a-workbench-one-verdict-a-list-of-fields-and-the-result-at-the-field-chosen.md)); and what an item says beyond its row |
| [`src/demo.tsx`](../../apps/demo/src/demo.tsx), [`workbench.tsx`](../../apps/demo/src/workbench.tsx), [`ways.ts`](../../apps/demo/src/ways.ts), [`work.ts`](../../apps/demo/src/work.ts), [`made.ts`](../../apps/demo/src/made.ts) | The page: its language, what is open and the answers, which live in the engine for as long as the page is open; what the packages make of them, kept while what each is made of is the same; and what happens when a person goes from one of its parts to another, and where that leaves the keyboard ([0038](../decisions/0038-the-demo-is-a-workbench-one-verdict-a-list-of-fields-and-the-result-at-the-field-chosen.md)) |
| [`bar.tsx`](../../apps/demo/src/bar.tsx), [`verdict-line.tsx`](../../apps/demo/src/verdict-line.tsx), [`field-list.tsx`](../../apps/demo/src/field-list.tsx), [`fill.tsx`](../../apps/demo/src/fill.tsx), [`detail.tsx`](../../apps/demo/src/detail.tsx), [`pane.tsx`](../../apps/demo/src/pane.tsx), [`choice.tsx`](../../apps/demo/src/choice.tsx), [`notices.tsx`](../../apps/demo/src/notices.tsx) | Its parts: the bar, the verdict over everything, the list of fields, the form, the result at the field chosen, the pane that and a difference stand in, how a list is gone through, and what the page says of itself |
| [`example-note.tsx`](../../apps/demo/src/example-note.tsx), [`why.ts`](../../apps/demo/src/why.ts), [`technical.tsx`](../../apps/demo/src/technical.tsx) | What the example that is open shows, over its fields and over the form; what a refusal means and what to do about it, in the page's words; and the package's own rule and message, folded under them ([0050](../decisions/0050-an-example-says-what-it-shows-and-a-refusal-what-is-wrong-and-what-to-do-with-the-packages-own-words-folded-under-it.md)) |
| [`json-view.tsx`](../../apps/demo/src/json-view.tsx), [`lines.ts`](../../apps/demo/src/lines.ts), [`changed.ts`](../../apps/demo/src/changed.ts), [`drawn.tsx`](../../apps/demo/src/drawn.tsx) | The JSON laid out for reading, a number and a path at each line, the chosen field's lines drawn apart and in view, those a change brought marked, translations and base64 folded, and of very many lines a stretch drawn ([0038](../decisions/0038-the-demo-is-a-workbench-one-verdict-a-list-of-fields-and-the-result-at-the-field-chosen.md)) |
| [`download.tsx`](../../apps/demo/src/download.tsx), [`copy.tsx`](../../apps/demo/src/copy.tsx) | The bytes as `writeJson` wrote them, taken along: a download from a Blob, revoked when they change, or the clipboard when a person asks |
| [`own.ts`](../../apps/demo/src/own.ts), [`open-form.tsx`](../../apps/demo/src/open-form.tsx), [`details-form.tsx`](../../apps/demo/src/details-form.tsx), [`asking.tsx`](../../apps/demo/src/asking.tsx), [`dialog.tsx`](../../apps/demo/src/dialog.tsx) | A form of the visitor's own: its text read within bounds, letters first and then depth and parts before it is parsed, or why it is none; what is said beside it at first; the dialogs that take the one and change the other, the browser's own; and a file let go anywhere on the page ([0039](../decisions/0039-the-demo-opens-a-form-of-the-visitors-own-read-in-the-page-and-kept-nowhere.md)) |
| [`compare.ts`](../../apps/demo/src/compare.ts), [`comparing.ts`](../../apps/demo/src/comparing.ts), [`compare-list.tsx`](../../apps/demo/src/compare-list.tsx), [`compare-detail.tsx`](../../apps/demo/src/compare-detail.tsx) | Two versions of a form compared as their Questionnaires, item by item, and which two; the list of what differs, and the lines of the one chosen ([0040](../decisions/0040-the-demo-compares-two-versions-of-a-form-as-the-questionnaires-made-of-them.md)) |
| [`observed.ts`](../../apps/demo/src/observed.ts), [`observed-view.tsx`](../../apps/demo/src/observed-view.tsx), [`take.tsx`](../../apps/demo/src/take.tsx), [`fresh.ts`](../../apps/demo/src/fresh.ts) | Which Observation a field's answer is in, by the host's definitions, and what one says, read from its bytes; its view, with what a person takes along; and which lines the last change brought, of any result ([0047](../decisions/0047-the-demo-has-a-second-example-measurements-and-shows-the-observation-of-the-field-chosen.md)) |
| [`naming.ts`](../../apps/demo/src/naming.ts), [`naming-form.tsx`](../../apps/demo/src/naming-form.tsx), [`asked-field.tsx`](../../apps/demo/src/asked-field.tsx) | Which fields of a form of the visitor's own are observations, as they say it: the fields it can be said of, the definition made of what was typed, the package's refusal of it at the input it is about, and what of it stands for another version of the form; its dialog, and an input as every dialog asks for one ([0048](../decisions/0048-a-visitor-says-which-fields-of-their-own-form-are-observations-at-the-field-and-the-package-judges-it-before-the-dialog-closes.md)) |
| [`program.ts`](../../apps/demo/src/program.ts), [`program-view.tsx`](../../apps/demo/src/program-view.tsx) | The program that makes the Questionnaire of what is open, and the Observations where a field is one, as text the page runs nowhere, taken along with the form it reads and, of the visitor's own, the answers ([0041](../decisions/0041-the-demo-shows-the-program-that-makes-the-questionnaire-beside-it-and-a-test-runs-it.md)) |
| [`narrow.ts`](../../apps/demo/src/narrow.ts) | The width below which the result covers the page, the stylesheet's own |
| [`src/faces.ts`](../../apps/demo/src/faces.ts), [`styles/fonts.css`](../../apps/demo/src/styles/fonts.css), [`styles/demo.css`](../../apps/demo/src/styles/demo.css), [`fields.css`](../../apps/demo/src/styles/fields.css), [`result.css`](../../apps/demo/src/styles/result.css), [`asked.css`](../../apps/demo/src/styles/asked.css) | Every face asked for as the page starts; the faces from the build, Archivo for the room's headings among them; the layout -- the frame, the list and the form, the result, the dialogs -- in the room's variables, with no colour or variable of its own ([0015](../decisions/0015-the-demo-wears-formancy-ais-room-imported-from-formancy-0-6-0-and-the-packages-read-forms-through-the-same-release.md)) |
| [`src/words/index.ts`](../../apps/demo/src/words/index.ts) | The page's words in de-CH, fr, it and en, and the language it opens in |
| [`scripts/demo-headers.mjs`](../../scripts/demo-headers.mjs) | The headers every response carries, decided once as a function of the address the page is served at: the deploy writes them for formancy.ai, `vite preview` and the gate serve them for their own |
| [`scripts/third-party-notices.mjs`](../../scripts/third-party-notices.mjs) | The build's `THIRD-PARTY-NOTICES.txt`, which the footer links: every package the bundle holds with the licence and notice files it ships, each held to [`dependency-licences.mjs`](../../scripts/dependency-licences.mjs)' policy, or the build stops |
| [`scripts/demo.mjs`](../../scripts/demo.mjs) | The deploy Workers Builds runs: the config and the build checked, the build staged under `/health/` with `_headers`, the pinned Wrangler run |
| [`scripts/notices.mjs`](../../scripts/notices.mjs), [`purpose.mjs`](../../scripts/purpose.mjs) | HL7's and LOINC's notices and HL7's marks in a name, and the reading of CLAUDE.md's sentence of what the product is not: one text each, which the guards hold the files to and the build hands the page |
| [`apps/demo/scripts/browser-test.mjs`](../../apps/demo/scripts/browser-test.mjs), [`gate-page.mjs`](../../apps/demo/scripts/gate-page.mjs), [`gate-journey.mjs`](../../apps/demo/scripts/gate-journey.mjs), [`gate-visitor.mjs`](../../apps/demo/scripts/gate-visitor.mjs), [`gate-taken.mjs`](../../apps/demo/scripts/gate-taken.mjs), [`gate-own.mjs`](../../apps/demo/scripts/gate-own.mjs), [`gate-observed.mjs`](../../apps/demo/scripts/gate-observed.mjs), [`gate-privacy.mjs`](../../apps/demo/scripts/gate-privacy.mjs), [`gate-results.mjs`](../../apps/demo/scripts/gate-results.mjs), [`gate-gradient.mjs`](../../apps/demo/scripts/gate-gradient.mjs) | The browser gate: its plan from the stylesheets' breakpoints, the journey, with the page's referral and with a form of a visitor's own, and how it goes about in the page, what the page asked for and kept, the results file the release report reads ([§6.7](06-runtime-view.md#67-the-demos-browser-gate-walks-the-page)), and formancy.ai-data 0178's rule for a select's text behind Blueprint's drawn arrow, ported, with its probe of the browser ([0021](../decisions/0021-the-demos-browser-gate-decides-a-selects-text-behind-its-drawn-arrow-by-formancy-ai-data-0178s-rule.md)) |
| [`apps/demo/scripts/pictures.mjs`](../../apps/demo/scripts/pictures.mjs) | The README's pictures of the page: one act per scene of [`scenes.json`](../../scripts/pictures/scenes.json), each reaching its state by role and name, in Chromium, 1440 pixels wide, past the breakpoints `gate-page.mjs` reads, the page served from the build under its path and the headers `demo-headers.mjs` decides ([0016](../decisions/0016-the-readmes-pictures-of-the-demo-are-taken-by-a-script-and-held-to-the-text-they-show.md)) |

### Beside the packages: the gates' own code

The validator's runner, its corpus and its registers stay outside
health-corpus: the synthetic forms need `@formancy/spec` and
health-questionnaire, which health-corpus does not depend on, and the
workflow runs the gate by its path
([0008](../decisions/0008-a-document-is-a-bundle-of-what-it-refers-to-and-a-pdf-its-own-bytes-never-an-unproved-pdf-a.md),
[0005](../decisions/0005-a-fhir-resource-is-proved-by-the-hl7-validator-against-pinned-guide-packages.md)).

| File | Responsibility |
|---|---|
| [`scripts/validator.mjs`](../../scripts/validator.mjs) | The gate: checks the registers, fetches, writes the corpus, runs the validator offline, judges, and writes the verdict at the gitignored path its `RESULTS` names |
| [`scripts/validator/cache.mjs`](../../scripts/validator/cache.mjs), [`tgz.mjs`](../../scripts/validator/tgz.mjs) | Downloads refused unless their SHA-256 is registered; a package's tarball unpacked by a reader of this repository's, which writes regular files and directories and refuses everything else |
| [`scripts/validator/corpus.mjs`](../../scripts/validator/corpus.mjs), [`forms.mjs`](../../scripts/validator/forms.mjs), [`ch-orf.mjs`](../../scripts/validator/ch-orf.mjs), [`demo-output.mjs`](../../scripts/validator/demo-output.mjs), [`demo-referral.mjs`](../../scripts/validator/demo-referral.mjs), [`demo-vitals.mjs`](../../scripts/validator/demo-vitals.mjs) | The corpus: what the packages as built make of synthetic forms, submissions, the referral letter and the CH ORF documents of synthetic referrals, the demo's referral and measurements among them, whose data the demo's build hands to its page; resources built by hand where no package builds one, and the resources broken on purpose |
| [`scripts/validator/letter.mjs`](../../scripts/validator/letter.mjs), [`docs/release/letter.json`](../release/letter.json) | The letter's two PDFs, plain and PDF/A-2b, each refused unless it is the bytes the register names by size and SHA-256, for the gate and the demo's build alike |
| [`scripts/validator/pdfa.mjs`](../../scripts/validator/pdfa.mjs), [`docs/release/verapdf.json`](../release/verapdf.json) | veraPDF in the gate: the PDFs decoded from every Bundle the corpus declares PDF/A, its command line with every HTTP and HTTPS proxy a dead port and the flavour forced, its report read, and the judgement -- each declared PDF the registered letter and compliant, the plain control refused, a run that crashed or skipped a file failed; and the release it runs, pinned by SHA-256, its licence admitted for the gate alone ([0019](../decisions/0019-a-pdf-a-2b-is-attached-from-a-producer-the-validator-gate-proves-and-whose-own-metadata-says-so.md)) |
| [`scripts/validator/judge.mjs`](../../scripts/validator/judge.mjs), [`outcome.mjs`](../../scripts/validator/outcome.mjs), [`registers.mjs`](../../scripts/validator/registers.mjs), [`warnings.json`](../../scripts/validator/warnings.json) | The verdict; the validator's output, read; the registers' shape, and `ADMITTED_LICENCES`, the licence a decision admits for one entry alone ([0009](../decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md)); each warning accepted, by its message id or, without one, its very words ([0046](../decisions/0046-a-group-the-host-names-with-its-components-is-one-observation.md)), with its reason |
| [`docs/release/validator.json`](../release/validator.json), [`ig-packages.json`](../release/ig-packages.json) | The validator release and every package it loads, each pinned by SHA-256 ([`docs/release/README.md`](../release/README.md)) |
| [`scripts/install-test.mjs`](../../scripts/install-test.mjs), [`install-hosts.mjs`](../../scripts/install-hosts.mjs), [`scripts/install-fixture/consume.ts`](../../scripts/install-fixture/consume.ts), [`guide-node.ts`](../../scripts/install-fixture/guide-node.ts) | The install gate; its three projects, the consumer's, holding the tarballs alone, the guide's, holding them beside what the guide installs, each read from the workspace's manifests, the two under one strict tsconfig, and a page's, the tarballs alone and no Node type (below); the consumer that knows nothing of the workspace; and the runner that holds the guide's program to the output the guide shows ([0011](../decisions/0011-a-release-report-is-derived-from-the-run-that-gated-it.md)) |
| [`scripts/install-browser.mjs`](../../scripts/install-browser.mjs), [`browser/made.ts`](../../scripts/install-fixture/browser/made.ts), [`vite.config.mjs`](../../scripts/install-fixture/browser/vite.config.mjs) | The install gate's page ([0044](../decisions/0044-the-packed-packages-run-in-the-browsers-and-make-there-the-bytes-they-make-under-node.md)): the program, which makes the validator gate's corpus by its own modules, copied in beside it, and each package's refusal; its build, as Vite's defaults make it but for an import of a Node built-in, which it refuses; and the runner that opens it in each browser of `scripts/browsers.mjs`, answers it from its build's files alone and holds its bytes to Node's |
| [`docs/getting-started.md`](../getting-started.md), [`scripts/getting-started.mjs`](../../scripts/getting-started.mjs) | The guide, from an empty npm project to a CH ORF document, and its one reading, which the install gate and [`getting-started.test.mjs`](../../scripts/getting-started.test.mjs) share: every block of code handed to the gate or refused with its line |
| [`scripts/built-packages.mjs`](../../scripts/built-packages.mjs) | The packages as `pnpm build` wrote them, for the guards of terminology and of synthetic identifiers: loaded one after another, since two loading at once can leave a guard and a package with a health-core each |
| [`scripts/markdown.mjs`](../../scripts/markdown.mjs) | Markdown as GitHub shows it -- where a fence or a comment is, a link, a heading's anchor -- read once for the architecture's guard, the guide's and the README's, [`readme.test.mjs`](../../scripts/readme.test.mjs), which holds the README's intended purpose to CLAUDE.md's sentence and its links to what exists ([0011](../decisions/0011-a-release-report-is-derived-from-the-run-that-gated-it.md)) |
| [`scripts/pictures.mjs`](../../scripts/pictures.mjs), [`scripts/pictures/session.mjs`](../../scripts/pictures/session.mjs), [`camera.mjs`](../../scripts/pictures/camera.mjs), [`faces.mjs`](../../scripts/pictures/faces.mjs) | The README's pictures, Report's pipeline adapted: the runner that takes them, or with `--check` walks them again and compares, writing the check's file the report reads; the walk, in `PICTURES_BROWSER` alone; the camera -- the page served from its build on an origin nothing resolves, the fonts waited for, the clip of whole sections refused where it shows what no section holds, the shot taken until it settles, WebP; and the faces' versions the record names ([0016](../decisions/0016-the-readmes-pictures-of-the-demo-are-taken-by-a-script-and-held-to-the-text-they-show.md)) |
| [`scripts/pictures/record.mjs`](../../scripts/pictures/record.mjs), [`aria-text.mjs`](../../scripts/pictures/aria-text.mjs), [`readme.mjs`](../../scripts/pictures/readme.mjs), [`scenes.json`](../../scripts/pictures/scenes.json), [`docs/images/readme/captured.json`](../images/readme/captured.json) | The scenes, their captions and quotes, written by hand; the record of what each picture was taken over and what its sections said, written only by a capture; what a check compares and a caption may quote, through Playwright's accessibility text decoded; and the README's two regions rendered from both, which [`readme.test.mjs`](../../scripts/pictures/readme.test.mjs) holds |
| [`scripts/sync-licenses.mjs`](../../scripts/sync-licenses.mjs) | Run by `pnpm build`: copies `LICENSE.md` and `NOTICE` into each published package, where they are gitignored, so that its tarball carries them |
| [`scripts/release/pins.mjs`](../../scripts/release/pins.mjs), [`publish.mjs`](../../scripts/release/publish.mjs) | A release's checks on the report and the tarballs it would publish, pinned by SHA-256 as its SBOM and its signatures are, and publishing exactly those ([0036](../decisions/0036-signing-npm-and-the-github-release-are-a-job-each.md), [0037](../decisions/0037-the-sbom-is-judged-in-another-job-than-the-one-that-makes-it.md)) |
| [`scripts/release/trust.mjs`](../../scripts/release/trust.mjs) | Asks npm, before a release signs anything, whether it takes the run's identity for every published package, and names each it does not ([0035](../decisions/0035-a-release-publishes-to-npm-by-its-own-identity-and-stores-no-token.md)) |
| [`scripts/release-report/collect.mjs`](../../scripts/release-report/collect.mjs) | What one job of the gates found, in one results file: a suite and the test files the checkout holds for it, a browser gate's file in its leg's browser and, in Chromium's, the README pictures' check's, the install gate's record, the validator gate's file and its job's run of the registers' test, and every published package's built `dist` ([0011](../decisions/0011-a-release-report-is-derived-from-the-run-that-gated-it.md)); Node's built-ins only |
| [`report.mjs`](../../scripts/release-report/report.mjs), [`results.mjs`](../../scripts/release-report/results.mjs), [`problems.mjs`](../../scripts/release-report/problems.mjs), [`artefacts.mjs`](../../scripts/release-report/artefacts.mjs) | The report from every job's results, and what fails the run: a skip only the validator job's pass of the same test accounts for, the install gate held to the projects `install-hosts.mjs` plans, which `report.mjs` imports, the pictures' check held to every scene `scenes.json` gives its app, the validator gate held to the registers and each row to its own counts, each section read from the job that leaves it, build identity, the artefacts of one run |
| [`tested-on.mjs`](../../scripts/release-report/tested-on.mjs), [`versions.mjs`](../../scripts/release-report/versions.mjs), [`render.mjs`](../../scripts/release-report/render.mjs), [`render-validator.mjs`](../../scripts/release-report/render-validator.mjs), [`table.mjs`](../../scripts/release-report/table.mjs) | What the checkout is tested with, the tuple read through `scripts/compatibility.mjs`, what the run ran -- a consumer's clean install apart from the guide's project -- and the report as Markdown with the limitations the run shows; its validator section, veraPDF's line and table among it ([0019](../decisions/0019-a-pdf-a-2b-is-attached-from-a-producer-the-validator-gate-proves-and-whose-own-metadata-says-so.md)); and the one spelling of a Markdown table both use |
| [`gates.mjs`](../../scripts/release-report/gates.mjs), [`limitations.mjs`](../../scripts/release-report/limitations.mjs), [`verify-publish.mjs`](../../scripts/release-report/verify-publish.mjs) | The two registers, [`docs/release/gates.json`](../release/gates.json) and [`limitations.json`](../release/limitations.json), held to the repository and the records; and what a release refuses of the report, and of the SBOM against it and against npm's lockfile of the install it describes |
