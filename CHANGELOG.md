# Changelog

All notable changes to Formancy Health. Every package moves on one version
number. The versions of the upstream `@formancy/*` packages this repository
depends on are a separate line, and a change to one is called out explicitly.

Loosely [Keep a Changelog](https://keepachangelog.com), with reasons attached —
a line that says only *what* changed is rarely the line you need six months
later.

## Unreleased

- **A refusal path of text that is not FHIR JSON keeps no unknown name.** A
  form's unknown property, a locale, a message id, an observation key the
  form does not have, and a member below a CH ORF response's own members
  used to stand in the path, and a host that chose a person's name there
  found it in a diagnostic. The path now gives the index the name stands
  at, or refuses at the object that holds it, without the name, as an
  unknown answer name already did. FHIR JSON paths keep element names.
  ([0051](docs/decisions/0051-a-refusal-path-of-text-that-is-not-fhir-json-keeps-no-unknown-name.md))
- **`readJson` and `writeJson` refuse a lone surrogate and a string past
  R4's 1 MB.** A lone surrogate is no Unicode character, and FHIR JSON is
  UTF-8; host texts already refused one, and FHIR JSON did not. R4 counts
  a string in characters, 1024*1024 of them. A value past that length is
  kept when it is canonical base64Binary, which is how a PDF's bytes
  travel and which R4 gives no upper limit. A host whose JSON held either
  break is refused now, as `surrogate` or `too-long`.
  ([0052](docs/decisions/0052-fhir-json-refuses-a-lone-surrogate-and-a-string-past-r4s-1-mb.md))
- **Every action in the workflows is pinned to a commit**, GitHub's own and
  `security.yml`'s among them, with the tag kept as a comment. A tag is a
  pointer its owner can move, and `release.yml`'s `sign` and `publish` jobs
  run with an identity that can sign and publish. Updating one now means
  reading what changed and writing a new hash.
  ([0051](docs/decisions/0051-every-workflow-action-is-pinned-to-a-commit.md))
- **The demo refuses a pasted form as soon as it is longer than the page
  takes.** A file that large is not read at all; a paste that long sat in the
  field until Open, and the tab held it.
- **The demo refuses a form that is too deep or of too many parts before it
  parses it.** A text within the letters the page takes was parsed first, and
  only then counted for brackets; where the parser threw a RangeError, the
  page said the text was no JSON, or showed its fallback. The letters stay
  bounded first.
- **The getting-started guide and health-document's README say whose the
  PDF/A claim is.** A host that declares PDF/A-2b makes that claim; a
  recipient checks the bytes; whoever promises PDF/A to a customer runs
  veraPDF on the producer they actually use, and the corpus letter's
  verdict covers that letter. The packages still open no PDF parser on
  those bytes unless a decision says otherwise, because parsing untrusted
  PDFs is attack surface they do not take
  ([0008](docs/decisions/0008-a-document-is-a-bundle-of-what-it-refers-to-and-a-pdf-its-own-bytes-never-an-unproved-pdf-a.md),
  [0019](docs/decisions/0019-a-pdf-a-2b-is-attached-from-a-producer-the-validator-gate-proves-and-whose-own-metadata-says-so.md)).
- **The demo takes its language from the link**, as `?lang=en`, before the
  browser's. formancy.ai is in English alone, and whoever followed its link with
  a German browser read a German page. A language the demo does not have is
  passed over, and an address that asks for none opens as it did.
- **The demo has formancy's mark in the browser's tab**, which was empty. It is in
  the page itself, so nothing more is asked for and the page's policy stays as
  it is.
- **The demo says what each example shows, and what a refusal asks of you.** The
  examples stand in two groups, those that work and those wrong on purpose, and
  each says in a few sentences what it is there for: their names alone told
  nobody who does not know the standard. A refusal says what is wrong and what to
  do, in the page's language; the package's own rule and message, which stood
  over everything in English, are one press away. The letter wrongly declared
  PDF/A-2b is no longer said to have been made as one.
  ([0050](docs/decisions/0050-an-example-says-what-it-shows-and-a-refusal-what-is-wrong-and-what-to-do-with-the-packages-own-words-folded-under-it.md))
- **The demo shows the Observations of your own form.** Open a form of your own,
  choose a field and say what it measures: a code and, for a number, its unit; or
  of a group, such as a blood pressure, a code for each of its fields. The page
  shows the Observation made of what you answer, whatever kind of answer it is.
  What the package refuses is said at the input, before the dialog closes. The
  program beside the results holds what you said, and reads the answers from a
  file of their own.
  ([0048](docs/decisions/0048-a-visitor-says-which-fields-of-their-own-form-are-observations-at-the-field-and-the-package-judges-it-before-the-dialog-closes.md))

## 0.3.0 — 2026-12-26

**The third developer preview.** Like the two before, it is for a vendor to
evaluate Formancy Health and build against it, and not yet for a production
export of a person's record: no lawyer has read the licence, the intended
purpose or the trademark position, and the release gates that ask for that
reading are open ([`docs/release/gates.json`](docs/release/gates.json)).

**If you run 0.2.0, move to this one.** 0.2.0 can end in a RangeError on a form
or an answer nested deeply enough, where it should refuse it, and it takes an
attachment that carries one PDF and names another
([0049](docs/decisions/0049-a-form-past-a-hundred-levels-and-an-attachment-that-carries-one-pdf-and-names-another-are-refused.md)).
What 0.3.0 refuses and 0.2.0 did not:
- a form with a field in more than forty-eight groups, as `depth`, a rule 0.2.0
  does not have;
- an attachment whose `data` are not the bytes of the Binary its `url` names;
- a reference to nothing in the document that has a `language` beside it;
- a text or an answer that holds a character no resource can carry
  ([0045](docs/decisions/0045-a-forms-texts-and-a-persons-answers-hold-only-characters-a-resource-can-carry.md)).

What it adds to 0.2.0:
- Measurements come out of the answers as Observations, a blood pressure as one
  ([0043](docs/decisions/0043-the-answers-a-host-says-are-observations-are-taken-out-of-a-completed-response-each-by-its-code-and-in-its-unit.md),
  [0046](docs/decisions/0046-a-group-the-host-names-with-its-components-is-one-observation.md)).
- The packages, as packed, are run in Chromium, Firefox and WebKit by a gate
  ([0044](docs/decisions/0044-the-packed-packages-run-in-the-browsers-and-make-there-the-bytes-they-make-under-node.md)).

Published at 0.3.0: `@formancy/health-core`, `health-questionnaire`,
`health-document` and `health-ch`. They are under the Formancy Health
Source-Available Licence, which no lawyer has reviewed yet
([0001](docs/decisions/0001-a-paid-module-in-its-own-repository.md)).
Besides one another they depend on one package, at an exact version: formancy's
`@formancy/spec`, 0.17.0 where 0.2.0 took 0.15.0. They take no peer.
`@formancy/health-corpus`, which renders its PDFs with Formancy Report 0.3.0's
released packages, stays private.

Not in this release:
- **The CH EPR's MHD document, and a PDF/A other than Report 0.3.0's
  PDF/A-2b**
  ([0019](docs/decisions/0019-a-pdf-a-2b-is-attached-from-a-producer-the-validator-gate-proves-and-whose-own-metadata-says-so.md)).
- **Extraction** of anything but Observations.
- **Germany, the United Kingdom, Austria and Europe.**
- **File, signature, ranking, matrix and rich-text items**, each refused with
  the form
  ([0006](docs/decisions/0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md)),
  and **FHIRPath** anywhere.
- **Of spec versions 5 to 7**, a time to a fraction of a second
  ([0027](docs/decisions/0027-a-times-or-an-instants-precision-is-the-width-its-values-are-written-at-and-a-time-with-a-fraction-is-refused.md)),
  a list from a source told other answers
  ([0028](docs/decisions/0028-a-list-of-options-from-a-source-is-r4s-answervalueset-under-the-hosts-base-and-the-answers-a-source-is-told-are-refused.md)),
  and the `suggest` and `offered` rules
  ([0022](docs/decisions/0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md)),
  each refused by name.
- **Of CH ORF**, the Questionnaire inside the Bundle, a PDF, the Composition's
  receivers and contacts, and the rest
  [0009](docs/decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md)
  refuses.
- **A page, a server or any transport**, in the packages: the demo is a page
  beside them, never published.

The release report of the run that gates this release lists, under "Known
limitations", what each decision record says a user will meet. What changed
since 0.2.0 follows, newest first.

- **An export answers for any form and any answer, however deep, and a document
  for the PDF it carries.** A form whose objects and lists stand more than a
  hundred deep is refused as `depth`, a new rule, before formancy's validator
  reads it, where the call could end in a RangeError; so could an answer in a
  repeater's row, which is refused for its type now. An attachment with `data`
  whose `url` names a Binary must carry that Binary's bytes, and a reference
  with a `language` beside it is resolved as any other. Two exports share no
  object any more, so changing one changes no other. How many fields a form has
  is still not bounded, and a narrative in a resource you hand over is still
  carried as you wrote it: both are said where you would look for them.
  ([0049](docs/decisions/0049-a-form-past-a-hundred-levels-and-an-attachment-that-carries-one-pdf-and-names-another-are-refused.md))
- **Forms are read through formancy 0.17.0, was 0.15.0,** exactly as before:
  the same seven spec versions, the same types and rules. Checking a form no
  longer takes time by the square of its mistakes. An application that types
  its forms with `@formancy/spec` moves with it, so that one copy is
  installed. A submission from a draft resumed on a changed form may now hold
  set-aside answers in a row, under `__orphaned`; it is refused there, as it
  was at the top.
  ([0042](docs/decisions/0042-formancy-0-17-0-throughout-and-the-demo-stands-in-the-light-room.md))
- **The demo is light,** as formancy.ai's admin is from 0.17.0 on: white sheets
  on a tinted ground. A field you choose and its lines in the JSON have one
  colour, on both sides of the page.
  ([0042](docs/decisions/0042-formancy-0-17-0-throughout-and-the-demo-stands-in-the-light-room.md))
- **The demo shows measurements.** Beside the referral it opens a second form, a
  weight, a height and a blood pressure, and for the field you choose the
  Observation its answer is in: the code, the value in its unit, and the JSON to
  take along. Type another number, or leave one out, and see what changes. The
  program beside the results makes them too. A column of the list that would
  stand empty is left out, for every form.
  ([0047](docs/decisions/0047-the-demo-has-a-second-example-measurements-and-shows-the-observation-of-the-field-chosen.md))
- **A blood pressure comes out as one Observation.** Name a group with its
  `components` -- each a field inside it, with its code and its unit -- and
  `toObservations` makes one Observation of them, as R4's profile wants it. A
  number nobody typed says that its value is missing, one a rule hid that it
  was not asked. The Questionnaire marks the fields as components, as SDC
  reads them.
  ([0046](docs/decisions/0046-a-group-the-host-names-with-its-components-is-one-observation.md))
- **A character no resource can carry is refused, in a form's texts and in an
  answer.** A NUL, a vertical tab or half an emoji went into the
  Questionnaire and the response, where the validator warns of the first two
  and a file silently changes the third. The export is refused now, as
  `grammar` at the field, and a translation's in its language; a host takes
  them out where the person sees it. health-core exports the rule as `string`.
  ([0045](docs/decisions/0045-a-forms-texts-and-a-persons-answers-hold-only-characters-a-resource-can-carry.md))
- **Answers that are measurements come out as Observations.** Say which fields
  are observations -- a code, and for a number its unit -- in the context you
  export the form with, `observations`, and the new `toObservations` hands back
  an Observation for each answer, of the response's patient, author and time.
  The Questionnaire carries the codes and units too, as SDC's
  observation-based extraction reads them. A number without a unit is
  refused, a count's being `1`, as are a field with a default, which nobody may
  have answered, an unfinished response and one of nobody. A context without
  `observations` gives the Questionnaire it gave before.
  ([0043](docs/decisions/0043-the-answers-a-host-says-are-observations-are-taken-out-of-a-completed-response-each-by-its-code-and-in-its-unit.md))
- **The packages, as packed, run in browsers, and a gate shows it.** Until
  now every gate that ran the tarballs ran them under Node. The install gate
  has a third project, a page's: the tarballs with no Node type beside them,
  type-checked against the DOM's, bundled by Vite, and run in Chromium,
  Firefox and WebKit, where one program makes the validator gate's corpus
  byte for byte as it does under Node. A package that imports a module of
  Node's fails it, where Vite alone would put an empty one in its place and
  build. No package's code changed. A contributor's `pnpm test:e2e:install`
  needs Playwright's browsers downloaded.
  ([0044](docs/decisions/0044-the-packed-packages-run-in-the-browsers-and-make-there-the-bytes-they-make-under-node.md))
- **CI and the release run Node 26, and what a host needs stays Node 22.13.**
  The install gate, which packs, installs and runs the packages as a host
  does, runs Node 22, so that floor is still tested. A clone installs pnpm
  with npm, since Node 25 and later ship no corepack. No package's code
  changed.
  ([0031](docs/decisions/0031-ci-and-the-release-run-node-26-and-the-install-gate-the-lowest-major-a-host-may-run.md))
- **Fixed, in the demo: Escape no longer fetches the keyboard back.** The page
  gave it to the control that had opened a dialog a second time, a moment
  after the browser had: whoever had gone on by then was brought back, and
  Enter opened the dialog just closed again.
- **The demo shows the program that makes your Questionnaire.** Beside the
  results stands a module with the call as you set it up on the page, the
  base, the version, the status and the languages in it, to copy or to
  download with the form it reads. Install the two packages it imports, run
  it with Node, and it prints the Questionnaire: a test does, and holds what
  is printed to the page.
  ([0041](docs/decisions/0041-the-demo-shows-the-program-that-makes-the-questionnaire-beside-it-and-a-test-runs-it.md))
- **The demo compares two versions of a form.** Open your form, change it,
  open it again: the page lists which fields are new, removed, moved or
  changed in the Questionnaire, and shows the lines that went and came. It
  compares what a receiver meets, not the form's own JSON, so a change that
  is none to them is not listed.
  ([0040](docs/decisions/0040-the-demo-compares-two-versions-of-a-form-as-the-questionnaires-made-of-them.md))
- **The demo opens a form of your own.** Choose its JSON file, paste it or let
  it go on the page, and see its Questionnaire, or each field that cannot be
  one and why, at its line in the form: the first question a vendor has, and
  it no longer takes an installation to ask it. The base of the canonical,
  the version, the status and the languages are yours to say, as your
  application's call would. The form is read in the browser, and sent and
  kept nowhere.
  ([0039](docs/decisions/0039-the-demo-opens-a-form-of-the-visitors-own-read-in-the-page-and-kept-nowhere.md))
- **The demo is a workbench, and no longer a page to scroll through.** One
  line at its head says whether everything is made, or what is refused, and
  leads there. Under it stand the form's fields in a list and the result
  beside them, the JSON at the lines of the field chosen, so that nobody
  searches a thousand lines for one item. The form is the list's other
  view: what an answer changes is marked beside it. A result can be copied
  as well as downloaded, and the examples broken on purpose are opened as a
  form of one's own would be. On a phone the result comes up over the list.
  It shows what it showed before, and keeps and sends nothing, as before.
  ([0038](docs/decisions/0038-the-demo-is-a-workbench-one-verdict-a-list-of-fields-and-the-result-at-the-field-chosen.md), which supersedes
  [0032](docs/decisions/0032-what-the-answers-make-stands-beside-the-form-and-what-no-answer-changes-under-both.md))
- **A release's signatures are written in sigstore's own bundle format.**
  The release signs the SBOM and the report with cosign 3.1.5, where 0.2.0
  was signed with 2.5.2, and cosign 3 writes each `.sigstore` file as
  `application/vnd.dev.sigstore.bundle.v0.3+json`, where 2.5.2 wrote a
  format of cosign's alone. A tool that reads the file itself meets other
  members in it. `cosign verify-blob --bundle` reads both, in either
  version: tried on 23 December 2026 on 0.2.0's SBOM, and on a file signed
  with a key by 3.1.5. No package's code changed.
- **RELEASING.md says how to check a release's signature.** The SBOM and
  the release report have been signed since 0.1.0, and nothing said with
  what command, or as whose signature, to check them. It verifies the files
  of both releases ([RELEASING.md](RELEASING.md#signatures)).
- **The next release is published by the workflow's own identity, and no npm
  token is stored.** npm targets 28 February 2027 to refuse the kind of token
  0.1.0 and 0.2.0 were published with. npm then names the workflow, and no
  person, as a version's publisher; its provenance is as before. Each package
  is set to trust the workflow on npm first, by hand
  ([0035](docs/decisions/0035-a-release-publishes-to-npm-by-its-own-identity-and-stores-no-token.md)).

## 0.2.0 — 2026-12-21

**The second developer preview.** Like 0.1.0, it is for a vendor to
evaluate Formancy Health and build against it, and not yet for a
production export of a person's record: no lawyer has read the licence,
the intended purpose or the trademark position, and the release gates
that ask for that reading are open
([`docs/release/gates.json`](docs/release/gates.json)). What it adds to
0.1.0: forms of spec version 5 to 7, which formancy 0.15.0's admin writes,
read and mapped field by field, what no decision maps yet refused by name
([0022](docs/decisions/0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md) to
[0028](docs/decisions/0028-a-list-of-options-from-a-source-is-r4s-answervalueset-under-the-hosts-base-and-the-answers-a-source-is-told-are-refused.md));
and a PDF/A-2b that Formancy Report 0.3.0's Node renderer drew, attached
and declared so, proved by veraPDF in the validator gate
([0019](docs/decisions/0019-a-pdf-a-2b-is-attached-from-a-producer-the-validator-gate-proves-and-whose-own-metadata-says-so.md)).

Published at 0.2.0: `@formancy/health-core`, `health-questionnaire`,
`health-document` and `health-ch`. They are under the Formancy Health
Source-Available Licence, which no lawyer has reviewed yet
([0001](docs/decisions/0001-a-paid-module-in-its-own-repository.md)).
Besides one another they depend on one package, at an exact version:
formancy's `@formancy/spec`, 0.15.0 where 0.1.0 took 0.6.0, the release
the README's table names and the release report's Tested on shows. They
take no peer, and run under Node in every gate and nowhere else.
`@formancy/health-corpus`, which renders its PDFs with Formancy Report
0.3.0's released packages, stays private.

Not in this release:
- **The CH EPR's MHD document, and a PDF/A other than Report 0.3.0's
  PDF/A-2b**: health-document refuses every other PDF/A declaration
  ([0019](docs/decisions/0019-a-pdf-a-2b-is-attached-from-a-producer-the-validator-gate-proves-and-whose-own-metadata-says-so.md)).
- **Extraction** from a QuestionnaireResponse.
- **Germany, the United Kingdom, Austria and Europe.**
- **File, signature, ranking, matrix and rich-text items**, each refused
  with the form
  ([0006](docs/decisions/0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md)),
  and **FHIRPath** anywhere.
- **Of spec versions 5 to 7**, a time to a fraction of a second
  ([0027](docs/decisions/0027-a-times-or-an-instants-precision-is-the-width-its-values-are-written-at-and-a-time-with-a-fraction-is-refused.md)),
  a list from a source told other answers
  ([0028](docs/decisions/0028-a-list-of-options-from-a-source-is-r4s-answervalueset-under-the-hosts-base-and-the-answers-a-source-is-told-are-refused.md)),
  and the `suggest` and `offered` rules
  ([0022](docs/decisions/0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md)),
  each refused by name.
- **Of CH ORF**, the Questionnaire inside the Bundle, and a PDF, the
  Composition's receivers and contacts and the rest
  [0009](docs/decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md)
  refuses.
- **A page, a server or any transport**, in the packages: the demo is a
  page beside them, never published.

The release report of the run that gates this release lists, under "Known
limitations", what each decision record says a user will meet. What
changed since 0.1.0 follows, newest first.

**A list of options from a source is exported, as a value set the host
publishes** ([0028](docs/decisions/0028-a-list-of-options-from-a-source-is-r4s-answervalueset-under-the-hosts-base-and-the-answers-a-source-is-told-are-refused.md)).
A formancy select or list of ticks may take its options from a source
the deployment names, `optionsSource`, instead of the form; a form
holding one was refused whole. What changes for an integrator:

- **The item names a value set** by R4's `answerValueSet`,
  `<base>/ValueSet/<source>`, under the canonical base the host already
  names, and holds no options.
- **An answer is a coding of `<base>/CodeSystem/<source>`**, its code
  the value formancy holds, with no display, which formancy does not
  store; so is a default and a rule's literal.
- **The host publishes both**: a receiver resolves neither unless the
  host serves a ValueSet there that includes the code system's codes.
  Nothing here writes, publishes or checks them, and whether a code is a
  member is the source's to say.
- **A source told other answers (`optionsReads`) stays refused**, by
  name: SDC narrows a list by other answers only by an expression, which
  nothing here writes.
- **The validator gate accepts its warning on an answer**,
  `Terminology_TX_ValueSet_NotFound`, registered with its reason: the
  value set is the host's, and the gate runs offline.

**A time's or an instant's precision is exported, as the width its
values are written at**
([0027](docs/decisions/0027-a-times-or-an-instants-precision-is-the-width-its-values-are-written-at-and-a-time-with-a-fraction-is-refused.md)).
From spec version 6 a time or a date and time may declare `precision`,
how many digits follow its seconds, every value of it at that one width;
a form holding one was refused whole by name. What changes for an
integrator:

- **Values are written at the field's width.** A time to the second is
  `HH:MM:SS`, an instant's fraction is written digit for digit, a
  trailing zero kept, in its bounds, its default, a rule's literal and
  every answer, each held to formancy's own pattern for the width.
- **Another width is refused** as `grammar`, at the default, the rule or
  the answer: formancy's validator lets a default and a literal of
  another width through, and its engine refuses them.
- **A time to a fraction of a second is refused**, at its `precision`:
  R4's grammar admits one, and the HL7 validator refuses every time with
  a fraction (measured on 7.0.2). A date and time with one is exported.
- **The Questionnaire says nothing of the width**, as it says nothing of
  a field without a precision: R4's `regex` extension, deprecated, is
  read by the validator on a text answer alone.

The corpus's intake holds a time to the second and a date and time to
the millisecond, each with its bounds, default, rule and answer, and a
date and time to the second the urgent response answers, all of which
the HL7 validator accepts.

**An option chosen alone is exported, and an answer holding it beside
another is refused**
([0026](docs/decisions/0026-an-option-chosen-alone-is-r4s-optionexclusive-and-an-answer-holding-it-beside-another-is-refused.md)).
From spec version 5 an option of a list of ticks may be `exclusive` --
"None of these", "Prefer not to say" -- chosen alone or not at all, and
a form holding one was refused whole by name. The option now carries R4's
`questionnaire-optionExclusive`, which the HL7 validator reads when it
judges a response. What changes for an integrator:

- **A submission holding such an option beside another tick is refused**
  at the list, as `option` -- two options chosen alone included -- as
  formancy's engine refuses it; so is a default holding it. A host
  branching on the rule needs nothing new; the rule's message now names
  this case beside an option not offered and one chosen twice.
- **`exclusive: false` writes nothing**, what an option without the
  extension says already.

The corpus's intake ends its list of ticks with an option chosen alone,
which the routine response chooses by itself; the gate refuses a copy of
that response with a second topic ticked, for exactly
`QUESTIONNAIRE_QR_ITEM_EXCLUSIVE`. The demo's read-out knows an option's
extension.

**A field's default is exported, as what its item starts with**
([0025](docs/decisions/0025-a-fields-default-is-what-its-item-starts-with-written-as-the-answer-it-is.md)).
formancy's admin offers a default -- "the answer this field starts with
in a new form" -- on most fields from spec version 5, and a form holding
one was refused whole by name. It is now the item's `initial`, written by
the answers' export as the answer it is, of the item's type; on a choice,
whose item R4 allows no `initial` beside its options, each option the
default names is `initialSelected`. What changes for an integrator:

- **A default is refused where the same answer would be**: no option,
  past a bound, a day the calendar lacks. `@formancy/spec`'s validator
  passes such a default, and formancy's engine refuses the form; here it
  is refused at the default. One on a computed field is refused too.
- **A submission is never filled from a default.** A field it leaves
  unanswered has no answer in the response.
- **Where else formancy starts a field with it is not said.** formancy
  starts a new repeater row, and a field shown again after its hiding
  cleared it, with the default; R4's `initial` is for the first
  rendering, and the rest is the renderer's.

The corpus's intake holds a default of every value type an item starts
with -- a hidden text, a decimal, a whole number in a repeater, a tick
box, a date, a time, a date and time, a radio's option -- which the HL7
validator accepts, and the corpus's guard derives every one the package
writes. The demo's read-out knows `initial` and `initialSelected`.

**A field's example answer is exported, as R4's `entryFormat`**
([0024](docs/decisions/0024-a-fields-example-answer-is-r4s-entryformat-translated-and-never-an-answer.md)).
formancy's admin offers an example in the empty box, a field's
`placeholder`, on a text, a long text and a number from spec version 5,
and a form holding one was refused whole by name. It is now the
`entryFormat` extension of its item -- R4's words for "the placeholder
(or 'ghost') text" -- translated into each language asked for on the
extension's value, after the item's bounds. It is never an `initial`:
a box left empty under one has no answer in the response. What it
costs: R4's `entryFormat` also means instructions to guide the input,
so a reader cannot tell an example from a format to follow; and a
renderer that reads translations only on an item's text shows the
example in the default language.

The corpus's intake holds an example on a text, a long text and a
number, and the corpus's guard now derives every extension and item
control the package writes for a help text or an example. The demo's
read-out knows the extension.

**A field's help text is exported, as R4's help item**
([0023](docs/decisions/0023-a-fields-help-text-is-a-help-item-in-the-item-it-explains.md)).
formancy's admin offers help text, a field's `description`, on every
field from spec version 5, and a form holding one was refused whole by
name. It is now a `display` item in the item it explains, claiming R4's
item control `help`, its linkId the key and `.help`, translated into
each language asked for as a label is: a question's only nested item,
first in a group's, a page's or a repeater's. What it costs:

- **Where it is shown is not formancy's.** formancy draws help text
  under the question; a renderer that follows R4 shows it when a person
  asks for help.
- **A question item may now hold an item**, its help, which R4 allows
  and the validator accepts.
- **A static text with a help text is refused**, at its `description`:
  a display item holds no item in R4.

The answers to a form with help texts are the QuestionnaireResponse of
the form without them. The corpus's intake holds a help text on a
question, a group, a repeater and a page, which the HL7 validator
accepts, and the corpus's guard derives every item control the package
writes. The demo's read-out knows the item control, and reads a help
item where the resource nests it.

**A form of spec version 5, 6 or 7 is read, as formancy's admin writes
every form** ([0022](docs/decisions/0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md)). formancy 0.15.0's admin writes version 7,
which the packages refused whole at `form.specVersion`; 0.1.0 refuses
it still. 5 to 7 add no field type, and change nothing an earlier version
says, so a form of one holding only what version 4 has is the same
Questionnaire, byte for byte. What they add is decided property by
property, in one table typed against formancy's own types:

- **Refused by name**: the answers a source of options is told
  (`optionsReads`), which says what a person may answer, kept refused
  by 0028, above. A field's help text (`description`), example answer
  (`placeholder`), `default` and `precision`, and an option chosen
  alone (`exclusive`), were refused here too, until 0023 to 0027,
  above, mapped them.
- **Not carried**, as presentation in formancy's own words: an
  `autocomplete` purpose, a `shuffle` and an option's `keepPlace`, a
  number's `grouping` and `decimals`, as a widget is not.
- **Refused as before**: version 7's `suggest` and `offered` rules, at
  their kind, and its calls, `hasRole` among them, at a rule's `cel`.

The corpus's intake is a form of version 7 carrying everything not
carried, and its 52 entries are byte for byte what they were.

**The README says where a production licence is asked for, at its top.**
The one sentence that named info@formancy.ai sat under the licence's
table, far below what a reader who is deciding whether to buy reads first.
A box under the opening paragraph now names the address, and says that
evaluating, developing and testing are free, in a company too, and no
more. `scripts/licence-status.mjs` renders
it from `LICENSE.md`'s section 9, as it renders that sentence, so the two
cannot name different addresses: `licence-status.test.mjs` failed with
another address written into the box.

**The packages, the demo and the lint rules move to formancy 0.15.0**
([0020](docs/decisions/0020-formancy-0-15-0-throughout-and-forms-of-spec-versions-5-to-7-refused-whole-until-a-decision-maps-them.md)).
health-questionnaire reads forms through `@formancy/spec` 0.15.0, exactly,
where it read 0.6.0, health-ch's tests too; the demo draws its form with
`@formancy/core`, `@formancy/react` and `@formancy/themes` 0.15.0; and
the root pins `@formancy/code-style` 0.15.0, whose rules pass over every
file as before. 0.15.0, released on 18 December 2026, is formancy's
latest, and 0.6.0 was two months behind it. Nothing a package writes
changed: the corpus's 52 entries are byte for byte what 0.6.0 made. What
an integrator meets:

- **A form of spec version 5, 6 or 7 was refused whole** here, at
  `form.specVersion`, as 0.1.0 refuses it, until 0022, above, read it.
- **What formancy's engine does changed, and the export did not.** 0.15.0
  no longer computes a field while a visible rule hides it, removes a
  value set while hidden, leaves a skipped page out of its new
  `submission()`, and refuses a value of the wrong type; the packages
  check every answer themselves, so the comments and the package README
  say what each release does, and every refusal stands.
- **`@formancy/spec` twice where Report 0.3.0 is installed**, 0.15.0 and
  Report's 0.12.0, as before with 0.6.0; the guide installs
  `@formancy/spec@0.15.0`.

The demo draws in Italian every word 0.15.0's renderer draws in the
states a visitor reaches -- the counts of characters under a field with a
length and the sentences that say what is wrong, new with 0.15.0 -- since
formancy ships no Italian; its read-out leads to a file's and a
signature's field, which 0.15.0 draws with the engine's id; its case
refused on purpose is a form of version 8, which no release reads; and
its script is 922.39 kB, 263.19 kB gzipped, 123.28 kB more, most of it
formancy's spec, renderer and engine. Two of the README's pictures were
retaken: the form, with its counts, and the case refused on purpose.

**The demo's browser gate decides a select's text behind Blueprint's
drawn arrow** ([0021](docs/decisions/0021-the-demos-browser-gate-decides-a-selects-text-behind-its-drawn-arrow-by-formancy-ai-data-0178s-rule.md)).
Since formancy 0.14.0, Blueprint draws a select's arrow as two gradients,
which axe cannot see past, so on 0.15.0 the gate failed the form's
specialty in every state of every pass as a contrast nobody measured.
Formancy Data decided the same in its 0178, and its rule is ported:
`apps/demo/scripts/gate-gradient.mjs` sets the arrow aside where it lies
clear of the text and asks axe again, once a probe page has shown, in
each browser before the first pass, that the browser clips a select's
text to its content box. A text it measures under AA fails a check of its
own -- watched with the specialty's text at 2.5:1, which axe's own rules
let pass -- and one it cannot place fails as undecided, with its reason.
Nothing compares the copy with Data's.

**The corpus, and the guide's install line, move to Formancy Report
0.3.0**, the release that draws PDF/A-2b (formancy.ai-report 0057), which
H09 needs to attach a PDF/A-2b and prove it here. The referral letter,
drawn plain as before, is the same 18,938 bytes Report 0.1.0 drew, so its
register changed only in the releases it names, its layout did not move,
and nothing a package writes changed. A reader of the guide installs
Report 0.3.0's runtime and renderer, which bring `@formancy/spec` 0.12.0
under `@formancy/report-spec` where 0.1.0 brought 0.5.0; the README's
compatibility table follows health-corpus's manifest.

**health-document attaches a PDF/A-2b from Formancy Report 0.3.0, and the
validator gate proves it with veraPDF**
([0019](docs/decisions/0019-a-pdf-a-2b-is-attached-from-a-producer-the-validator-gate-proves-and-whose-own-metadata-says-so.md)).
The Swiss EPD and the German ePA ask for an unstructured document as
PDF/A, as the plan's section 14 reads them, and every PDF/A declaration was
refused, since no gate here proved a producer; H10 and H13 waited for it.
Now:

- `Pdf` takes a `producer`, the import specifier the host rendered
  through and its exact version, and `PROVED_PDF_PRODUCERS` names the
  producers proved: `'@formancy/report-render-pdf@0.3.0'`, Report's Node
  entry, for `PDF/A-2b`. `PROVED_PDF_PROFILES` is `['PDF', 'PDF/A-2b']`.
- A PDF declared `PDF/A-2b` is attached when that producer is named and
  the PDF's own XMP metadata says part 2, conformance B, read by a
  linear scan of its bytes. Without a producer it is refused as `absent`
  at `pdf.producer`; from another, Report's browser entry and other
  releases included, as `unproved` there; a PDF that does not say so of
  itself, such as a render made without `pdfa: '2b'`, as `mismatch` at
  `pdf.bytes`. Every other PDF/A level is refused as `unproved`, as
  before, and the words of `unproved` and `mismatch` say so. Nothing
  writes a profile or a producer into a resource.
- The validator gate runs veraPDF 1.30.3, registered by SHA-256 in
  `docs/release/verapdf.json` with a floor of 1.30.2 for five advisories,
  offline, with the PDF/A-2b flavour forced, on every PDF the corpus
  declares PDF/A-2b, decoded from its Bundles, each the registered letter
  and compliant, and on the plain letter, which must fail. Its licence,
  GPL-3.0-or-later or MPL-2.0, which the dependency policy refuses, is
  admitted for the gate alone. The release report fails a run that did not
  judge them, or whose veraPDF ran with another flavour, reported another
  profile or passed no rule of one, each as the gate measured it; G4 cites
  the gate and stays open in part. The gate's reading of veraPDF is
  written here, after formancy.ai-report's own was read.
- health-corpus renders the letter plain and as PDF/A-2b, both registered
  by their bytes in `docs/release/letter.json`, and the corpus holds the
  PDF/A-2b in the attachment and in a Binary. A test fails when the
  producers health-document admits are not health-corpus's Report.
- The demo attaches the PDF/A-2b letter, and its case refused on purpose
  is now a plain letter declared PDF/A-2b; the getting-started guide
  renders its letter with `pdfa: '2b'` and declares it so, and on 0.1.0,
  which has no `producer`, attaches it as `'PDF'`.

What it costs: one Report release per Health release, so a host upgrades
Report with Health; Report's Node entry and PDF/A-2b alone, so no PDF/A
from a browser render and no PDF/A-1b; and veraPDF proves the corpus's
letter, not a host's template, while the identification proves what the
bytes say of themselves, not that they conform.

**The demo at formancy.ai/health/ asks to be indexed** (0018). It said
`noindex`, in an `X-Robots-Tag` on every file it served and in its page,
so a search found the repository and never the one page that shows the
packages at work. Neither is sent now, and every other header is as it
was; the page names https://formancy.ai/health/, its Worker's route, as
its canonical address, held to the route by `scripts/demo.test.mjs`, and
its description says in a sentence what it shows. formancy.ai's sitemap
lists it, since that repository's 0241, as read on 11 December 2026;
nothing here checks that a search engine indexes it.

**The legal notice and the privacy review are answered, and are no longer drafts.** The operator
has no commercial register entry or VAT number, and the privacy review says what was read from the
live demonstration at `/health/` on 2026-11-04: no cookie, no browser storage, no analytics, and
nothing sent anywhere. formancy.ai's legal and privacy notices, which these point at, were finished
the same day (formancy.ai 0232).

**The lint and format rules are `@formancy/code-style` 0.12.0**, pinned
exactly as a root devDependency, instead of a copy (0017). formancy 0.12.0
published the package, and its module was byte-identical to the copy
`scripts/code-style/` held, so no rule changed; a rule is now changed in
formancy.ai's package once for all four repositories, where the copy could
drift from it with nothing to compare the two. A contributor installs it
with the other devDependencies. `scripts/upstream-deps.mjs` reads the root
manifest too, so a range or a link on the package fails `pnpm test:repo`.

**CI fails a change that breaks the lint rules or the format** (0017).
Style was held by habit, and a promise nobody awaits or an `any` from
`JSON.parse` by nobody: `verify` now runs `pnpm lint`, typescript-eslint's
type-aware recommended rules at error, JavaScript held to those that need
no types, and `pnpm format:check`, Prettier over every TypeScript and
JavaScript file. The rules and the style are one
module, `scripts/code-style/code-style.mjs`, the first copy of what
formancy.ai will publish as `@formancy/code-style` for all four
repositories, which this repository calls with its own paths and swaps
for the package once it is released. Every file was
formatted in one commit, which `.git-blame-ignore-revs` has blame skip,
and every finding fixed; none was a defect. A test alone is relaxed in
seven rules, `no-explicit-any` among them, because a test types the
untyped body it reads as `any`. `require-await` is off everywhere, because
an `async` function with no `await` is how a synchronous implementation of
an async contract (a test double, a Fastify handler, a test-support port)
keeps its throws as rejections, and the rule cannot tell that from an
`async` a refactor left behind; `no-floating-promises` and
`no-misused-promises` still catch a forgotten `await`. A rejection with a
forwarded `any` or `unknown` is allowed everywhere, as throwing one
already was; a string or object literal is still refused. Both decisions
came from formancy.ai-data's lint fixes, which made each line by line as
disable comments, and a review ruled that they belong in the shared rules. Prettier leaves code
embedded in a string as it is (`embeddedLanguageFormatting: 'off'`),
because formancy.ai's format reflowed Angular templates, whose whitespace
renders, and failed tests; the format commit is identical with it off. The
packages' API is what it was.

**The demo's footer links formancy.ai's legal notice and privacy notice
from `LINKS`, in the page's language.** #20 linked them as English
literals outside `src/links.ts`, the list of every address the page may
link to, so the browser gate's link check refused the page at every width
in Chromium, Firefox and WebKit, and main has failed it since. `LINKS` now
names both addresses; the footer words them in each of the page's four
languages and, in German, French and Italian, says the pages they open are
in English; and a case in the demo's suite refuses a footer that leaves
either out.

**The README shows the demo, in pictures a script takes and the gates
hold to the text they show** (0016). The README said what the demo does
and showed nothing of it, since a picture nothing checks shows a page that
may no longer exist. It now opens with the QuestionnaireResponse the demo
makes again from a changed answer, its JSON shown, and *Try it* shows the
form as it opens, a required answer cleared and refused, the inputs
refused on purpose and the Questionnaire read out: whole sections of
states the page reaches, taken by `node scripts/pictures.mjs` in Chromium
from the built page, on its synthetic referral alone, each caption quoting
only what those sections say. Formancy Report's pipeline, adapted: the
scenes in `scripts/pictures/scenes.json`, each section's accessibility
text in `docs/images/readme/captured.json`, and the README's two regions
rendered from both, which `pnpm test:repo` holds. CI's browser job walks
every scene again in its Chromium leg and fails when a section says
something else, and the release report fails a run whose check did not
walk a scene. What nothing checks is the pixels: a change of colour or
layout alone needs a look, and the pictures weigh 1,012,594 bytes, as taken
on 20 October 2026.

**The README says what Formancy Health does before anything else.** It
opened with a status that restated, package by package, what the packages
and the validator gate do, and its Try it, its package table and its
validator gate ran to paragraphs the decision records, the package READMEs
and the architecture already hold. It now opens with what the module is and
a list of what it does, each line with its decision record and each term
a newcomer meets -- SDC, CH Core, CH ORF, a GLN, an AHV number -- said in a
few words where it first appears, then what is planned and not in 0.1.0,
and a short dated status that links here; its documents list links the
glossary. The detail it dropped is in the decision records, 0.1.0's
section below, the package READMEs, the getting-started guide, the
architecture -- verification's §10.3 for what the validator gate's claim
does not cover -- `RELEASING.md` for how 0.1.0 was rehearsed and
published, and `CLAUDE.md`. The intended purpose, HL7's notice, the
licence table and both generated blocks are as they were, and every
heading another document links to is still there.
`CLAUDE.md`'s map of the packages put a referral's orders in CH Core's
profiles; it now says CH ORF's, which `profiles.ts` names.

**Why a PDF/A declaration is refused is said as 0008 says it: no gate here
proves a producer of PDF/A.** The README, release gate G4, which every
release report prints, the known limitations and the architecture said
instead that no Formancy Report release writes PDF/A, which stopped being
true on 19 October 2026 with Report 0.2.0, which draws the final render of
an e-invoice as a PDF/A-3b (formancy.ai-report 0031). Nothing refused changes:
health-corpus renders with Report 0.1.0, which writes none, and every
PDF/A declaration is refused as before.

**A release's SBOM check reads which version each published package is
given.** It held every copy of a runtime dependency's name to the one
version the suites loaded. Formancy Report's 0.2.0 rehearsal was refused
for that on a correct SBOM: the install held `@noble/hashes` twice,
report-spec's 2.4.0 and the 1.8.0 pdfkit brings (formancy.ai-report
0017). No published package here has a runtime dependency of its own, so
nothing was refused here; the first one added is now held where the
package that declares it is given it, in the SBOM's dependency graph, and
an SBOM that records no such dependency is refused. Upstream packages are
still held by name.

## 0.1.0 — 2026-10-19

**The first release, a developer preview.** It is for a vendor to evaluate
Formancy Health and build against it: a CH ORF referral from a formancy
form and a person's answers to it, and a document Bundle that carries a
PDF Formancy Report rendered. It is not yet for a production export of a
person's record: no lawyer has read the licence, the intended purpose or
the trademark position, and the release gates that ask for that reading
are open ([`docs/release/gates.json`](docs/release/gates.json)).

Published at 0.1.0: `@formancy/health-core`, `health-questionnaire`,
`health-document` and `health-ch`. They are under
the Formancy Health Source-Available Licence, which no lawyer has reviewed
yet ([0001](docs/decisions/0001-a-paid-module-in-its-own-repository.md)).
Besides one another they depend on one package, at an exact version:
formancy's `@formancy/spec`, 0.6.0, the release the README's table names
and the release report's Tested on shows. They take no peer, and run under
Node in every gate and nowhere else. `@formancy/health-corpus`, which
renders its PDF with Formancy Report's released packages, stays private.

Not in this release:
- **PDF/A, and the CH EPR's MHD document**, which waits for a Formancy
  Report release that writes PDF/A; until then health-document refuses
  every PDF/A declaration
  ([0008](docs/decisions/0008-a-document-is-a-bundle-of-what-it-refers-to-and-a-pdf-its-own-bytes-never-an-unproved-pdf-a.md)).
- **Extraction** from a QuestionnaireResponse.
- **Germany, the United Kingdom, Austria and Europe.**
- **File, signature, ranking, matrix and rich-text items**, each refused
  with the form
  ([0006](docs/decisions/0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md)),
  and **FHIRPath** anywhere.
- **Of CH ORF**, the Questionnaire inside the Bundle, and a PDF, the
  Composition's receivers and contacts and the rest
  [0009](docs/decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md)
  refuses.
- **A page, a server or any transport**, in the packages: the demo below
  is a page beside them, never published.

The release report of the run that gates this release lists, under "Known
limitations", what each decision record says a user will meet.

**formancy 0.6.0: the packages read forms through it, and the demo wears
formancy.ai's room** ([0015](docs/decisions/0015-the-demo-wears-formancy-ais-room-imported-from-formancy-0-6-0-and-the-packages-read-forms-through-the-same-release.md)).
formancy 0.6.0, released on 18 October 2026, publishes formancy.ai's
admin palette as `@formancy/themes/room.css`, which 0012 said the demo
would wear the day a release shipped it, and the maintainer asked why the
demo looked unlike Report's Studio beside it. The demo now imports the room
after the workbench, as its header asks, where it wore 0.5.0's light
workbench and Blueprint: the dark ground, glass panels, violet for what a
visitor acts on and teal for what the packages did, Archivo for its
headings, and still no colour of its own. The form stays in Blueprint, on
Blueprint's own white paper, as formancy.ai's admin previews a form. Its
browser gate now checks, in every pass and every browser, that each
variable `room.css` sets holds on the page, compared as colours; and axe's
contrast, decided in every state the journey reaches, held the dark page
in Chromium, Firefox and WebKit, the read-out, the refusals on purpose,
the downloads and the notices among it. Its suite now holds that the
page's script writes no style, since a copy of the room's values set from
a script would pass the gate's check of them, and that Blueprint's
variables are read only inside Blueprint's scope. The packages move with it:
health-questionnaire depends on `@formancy/spec` 0.6.0, exactly, since the
demo bundles it beside formancy's engine, which depends on 0.6.0, and two
copies of the form's spec in one page would read one form twice; the
demo's suite now fails when the page's dependencies bring two copies of a
formancy package, which no exact pin could see. So a
consumer meets `@formancy/spec` 0.6.0. Its spec version is 4, as 0.5.0's
was, and its validator decides as 0.5.0's did -- the corpus's 50
resources are the same bytes made with either, and the validator gate
judged them as its corpus expects. formancy 0.6.0's engine writes a
computed field only by its rule, enforces a repeater's bounds and clears
the fields of a group a rule hides; every behaviour of its engine the
mapping rests on was measured again on 0.6.0 and is as 0.5.0 had it.
Formancy Report 0.1.0 depends on `@formancy/spec` 0.5.0, exactly: so
health-corpus, private, keeps that copy beside the packages', and so does
an application that installs Report 0.1.0 beside Health 0.1.0, as the
getting-started guide's project does. Report only hashes its own
definitions with its copy and names none of its types, so nothing one
copy makes reaches the other, and the letter it renders is the registered
bytes. The release report, which lists the package at both versions,
now holds what a clean install resolved of a package the published
packages depend on to the versions the suites ran them against, so
Report's 0.5.0 excuses nothing a consumer meets, and what it resolved of
one they do not depend on to any version a suite loaded: it had said
that no suite ran the 0.6.0 every suite of the packages loads. In the
build of 19 October 2026 the page is 765.31 kB, 226.39 kB
gzipped, 8.1 kB more for 0.6.0, and asks for 31 faces, 437 kB, as it
starts, Archivo's three among them.

**A demo at https://formancy.ai/health/ shows the packages at work**
([0012](docs/decisions/0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)),
so that a vendor can try the export without installing anything.
`apps/demo`, private and never published, is a page in Swiss German,
French, Italian and English that fills a synthetic Swiss referral with
formancy's React renderer and shows what the packages make of it in the
visitor's browser -- the SDC Questionnaire, the QuestionnaireResponse,
the CH ORF document and the letter's document Bundles -- beside fixed
inputs each refused for one thing, every refusal as the package states
it, in English.
What it shows before anything is changed is the validator gate's corpus,
byte for byte, which every build checks; what a visitor changes is
validated by nothing, and the page says so. It says it sends what is
typed nowhere and keeps none of it, which its policy and its gate hold,
and nothing about cookies or tracking, which formancy.ai's zone decides
and nothing here reads. Of conformance it says what CI's validator gate
judges and that the sample is in its corpus, not that the gate passed on
the commit the page was built from, since Cloudflare deploys before CI
runs and `main` requires no check. It takes formancy's `@formancy/core`,
`@formancy/react` and `@formancy/themes` at exactly 0.6.0, beside the
`@formancy/spec` 0.6.0 the packages read, for the demo alone, and wears
formancy.ai's room as 0.6.0 ships it, imported and stating no colour of
its own (above). The README's table of what the packages are built and
judged against stays theirs. No HL7 mark names its
Worker, its routes or its title, which `scripts/trademark.test.mjs` now
reads as it reads the packages' names
([0003](docs/decisions/0003-the-product-name-carries-no-hl7-mark.md));
and the costs a visitor or an operator meets are the release report's
known limitations under an area of their own, `demo`.

**The validator corpus holds the demo's referral, and the letter's PDF is
registered by its bytes** ([0012](docs/decisions/0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)). The demo at formancy.ai/health/ starts
from a synthetic referral, `scripts/validator/demo-referral.mjs`, in Swiss
German, French, Italian and English, about and by the corpus's own
synthetic people, with no AHV number and no SNOMED CT code; the gate judges
the Questionnaire, the QuestionnaireResponse and the CH ORF document the
packages make of it, and accepted all three on 17 October 2026 with no
warning but the registered ones, so that what the page shows before
anything is changed is what the gate judged. `docs/release/letter.json`
registers the referral letter's PDF by its size and SHA-256, and the gate
now refuses to run on a render of other bytes, as the demo's build refuses
to ship one: the PDF is rendered by Report's renderer and the zlib of each
machine's Node, health-corpus's tests prove the same bytes only within one
process, and CI's validator job, under Node 22.23.3 on Linux, and a
desktop, under Node 24.21.0 on Windows, rendered the same 18,938 bytes,
measured the same day. `@formancy/health-corpus/documents` is the
documents without the letter's renderer, which the demo bundles; a guard
fails when, as built, it is not the module the index re-exports or reaches
anything but health-core and health-document.

**The demo is deployed to https://formancy.ai/health/, by a Worker of its
own** ([0012](docs/decisions/0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)), as formancy.ai-report 0018 serves Report's Studio at
`/report/`. Cloudflare's Workers Builds builds `main` on every push and
runs `node scripts/demo.mjs`, which stages the built demo under `/health/`
and deploys it with Wrangler 4.146.0, the version Report's deploy runs;
so the address is main's demo, which can be ahead of a release, and
nothing here checks what it serves. The deploy writes for every file the
headers `scripts/demo-headers.mjs` decides for https://formancy.ai/health/,
which `pnpm demo` and the gate are served with too, each written for its
own address: a policy that allows the page no connection and no form
action, so that what a visitor types is sent nowhere; scripts, styles and
faces from the build's own assets at that address and nowhere else, not
the whole origin, since a review measured that a script Cloudflare serves
under `/cdn-cgi/` of the same origin, admitted, could send what was typed
there; images from `data:` alone; Trusted Types, so that no string a
script hands to `innerHTML` becomes markup; `noindex`; and
`no-transform`, which asks Cloudflare to add no script of its own. So
`pnpm demo` is to be opened at http://localhost:4395, the address its
policy names. The deploy refuses a checkout with changes, a Worker
config that would serve the demo anywhere but that path or answer a
missing file with a page, a page that asks for a file by an absolute path,
and a build with a `_headers` of its own, which would be served as a file
and read as nothing.

**The demo has a browser gate, in a job of its own** ([0012](docs/decisions/0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)), as
formancy.ai-report's Studio has: `pnpm --filter @formancy/health-demo
test:browser` builds the page first, as `vite build` does, serves it
under `/health/` with the headers the deploy writes for formancy.ai,
written for its own address, and walks it in Chromium, at the build the
installed Playwright pins, at every width its stylesheets' breakpoints
give, from 320 pixels to a wide screen, each in one of its four
languages: no sideways scroll, axe's rules, contrast and target size in
every state, the keyboard's way in and through the form, the resources
the browser makes of the sample held to the validator gate's corpus byte
for byte, a change, a language switch, a refusal and the way back, every
download the bytes shown, and what the page asks of the network and the
browser. jsdom applies no stylesheet, sends no request and enforces no
policy, so each of these was until now a claim nobody had checked. Its
first run found one that did not hold: a browser asks for a face split by
`unicode-range` only when text in its range is first drawn, so text typed
in Greek, Cyrillic or Vietnamese, or a JSON opened, asked the server for
a face after the page had loaded, which tells it what kind of text was
entered. The page now asks for every face its stylesheets declare as it
starts -- 28 WOFF2 files, 356 kB in all, in the build of 18 October
2026, and 31, 437 kB, since the room's Archivo joined them (above) -- so
that once it has settled it asks
for nothing more, whatever is typed, and the gate fails if it does. The
release report gains a Browser section and the job it reads, and fails a
run on a check failed, a pass planned and not made, or a browser other
than the build Playwright pins; no release gate rests on it, since the
page bundles the packages as the workspace builds them, never the
tarballs, which a limitation of every report says. A review then found
the gate had measured another page than Cloudflare serves: Vite sets
`NODE_ENV` for the first config it resolves, and the gate resolved its
page's modules before it built, so it built and walked React's
development build. It builds first now, and checks, by React's own
report of itself, that the page runs React's production build; and it
checks that the banner is there once, that nothing typed reaches the
address, that the notices the foot links to are the file the build
wrote, and that the policy refuses an inline script and a `/cdn-cgi/`
script injected into the page as it is served.

**The demo carries the licences and notices of what it bundles**
([0012](docs/decisions/0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)),
since React's, formancy's and the faces' licences ask their texts to
travel with every copy and the bundle keeps none. Its build writes
`THIRD-PARTY-NOTICES.txt` beside the page, which the page's foot links:
every package the bundle holds, by name and version, with every licence
and notice file it ships, by `scripts/third-party-notices.mjs`,
formancy.ai-data 0046's plugin as Report's Studio carries it. Every
package it lists is held to the licence policy the published packages
are, so a package with no licence text, or under a licence that policy
refuses -- Formancy Report's own among them -- stops the build, naming it.

**The demo's words say no more than holds**
([0012](docs/decisions/0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)),
as a review read them: a change names the two resources it remakes,
where it said every resource shown had changed; the lead says the
profiles so far are Switzerland's; the conformance sentence names every
profile the response is judged against, and what an offline validator
does not check, as the README does. Its guards read "open source"
however a language spells it, and a statement about tracking in each
language's words, and hold each language's banner to its three
statements.

**The demo reads its Questionnaire out as the form it is**
([0013](docs/decisions/0013-the-demo-reads-its-questionnaire-out-from-the-bytes-it-shows-and-renders-no-questionnaire.md)),
since a reader saw the form drawn and, beside it, a Questionnaire that
showed only a button for its JSON and a download, and asked whether the
Questionnaire was a form at all. Above its JSON the page now reads it out
item by item, in its order and nesting: each item's text in the page's
language -- the resource's own, marked with its language and said to be,
where the resource has no translation into the page's -- its linkId, its
type, whether it is required or repeats, its options, and the conditions
that show it, in words. It reads the bytes it shows, by health-core's
`readJson`, and never the form, so it says what the resource says; a
Questionnaire it cannot read whole it does not read out at all, and that
includes one with a member or an extension health-questionnaire does not
write, since an item read out with what changes it passed over -- answers
from a value set, an expression that shows it -- would be a form the
resource does not say. A condition names an option by its code system and
code, as R4 matches it. What it does not read, a read-only or a hidden
item's flag among it, the page says is in the JSON alone. Each item
leads by a button to the field the form drew for it, scrolled to the
middle of the window, since a field's own focus left its label above the
window, in WebKit at every width; only where formancy's renderer draws a
control of the id its engine mints that takes the keyboard -- not the
radio group, whose options take ids of the renderer's own -- and it says
so where the form does not show the field. The form's step says that the
form becomes the Questionnaire, its keys the items' linkIds, and the
Questionnaire's that its title, unlike its items, is in one language; the
read-out says it is no FHIR renderer and validates nothing, and that
Formancy Health draws no Questionnaire. The browser gate holds the
read-out to the corpus's Questionnaire in every pass, and each way to its
field, with the field and its label in the window. The page's chunk grows
to 757.21 kB, 224.00 kB gzipped, in the build of 18 October 2026.

**The demo's browser gate runs in Chromium, Firefox and WebKit, and fails
on a console error the page causes**
([0014](docs/decisions/0014-the-demos-browser-gate-runs-in-chromium-firefox-and-webkit-and-each-fact-the-browsers-disagree-on-is-named-and-held.md)),
since WebKit logged two errors on the live page that the gate, in
Chromium alone, could not see: "Refused to apply a stylesheet because its
hash, its nonce, or 'unsafe-inline' does not appear in the style-src
directive". They are WebKit 27.2's own: under a policy that admits no
inline style it refuses a style attribute of its own,
`text-overflow:inherit`, on every `<select>`, the page's language bar's
and the form's, and reports it as the page's -- a page of one select and
no script does the same, WebKit 26.6 did not, and Chromium and Firefox
never. The page draws the same without it, and the policy is loosened
for none of it: no hash, no `'unsafe-hashes'`. The gate now runs every
check in each of the three, a leg of CI's `browser` job each, WebKit on
Linux alone; fails on every report of the page's policy and every console
error, the whole journey long, but those a row of the table names, as
often as it names them, and, in the pass that refuses the web fonts, the
errors that name a file the gate itself refused; and names what the
browsers disagree on in `scripts/browsers.mjs`'s table, each row held by
a check of one name in every browser: WebKit's own refusal at a select,
one report of each, so that a style the page sets on a select and takes
off again is the page's in WebKit too; WebKit forgetting that
the faces the page loaded and does not draw with are loaded; and, where a
face's woff2 does not arrive, WebKit asking for its woff only once text
in its range is drawn, which tells the server what kind of text was
typed -- a cost the page does not fix yet, said in the README and the
risks. The select's row is held on a page of one select, whose reports
are read once a task queued after its load has run, by which every
browser had given them in every run measured, and not after a fixed wait
that a slower machine could outrun. The release report reads each leg
under its browser's key, compares the browsers' checks by pass, in their
order, and by name, fails a row no check held, and prints the table.

**The demo's download links are never pointed at bytes they no longer
hold.** A link whose bytes changed -- the letter's Bundle, when the PDF
moves into a Binary -- showed the new file's name over the old bytes'
address for a moment, an address revoked as the new one was made, and
Chromium cancelled a download pressed then, as CI's browser gate did on
18 October 2026. The link now goes when its bytes change and comes back
with their own address; `download.test.tsx` holds that no link's address
changes in place.

**The README says what 0.1.0 is, what is not in it, and what it is for**
([0011](docs/decisions/0011-a-release-report-is-derived-from-the-run-that-gated-it.md)):
its Status says, on 17 October 2026, that 0.1.0 is ready to tag and not
released, what has not run on GitHub yet and what is the maintainer's; a
section says what 0.1.0 publishes and the gates it is held to, a list what
is not in it, and a section its intended purpose -- a converter of what a
vendor's application holds into FHIR resources, and an assembler of
documents of them, for software vendors -- with CLAUDE.md's sentence that
it is not an EHR, a FHIR server or a terminology service and not intended
as a medical device, word for word; and the getting-started guide is the
first thing it sends a developer to. A vendor deciding whether to build a
health product on this one reads first what it is for and what is missing,
and until now the README said only what was built; the purpose a device is
judged by is what its maker says it is for, so a README that worded it
otherwise than the rule every change is held to would be a second purpose
nobody compared. `scripts/readme.test.mjs`, in `pnpm test:repo`, fails when
the README's Intended purpose section stops holding CLAUDE.md's sentence,
read from CLAUDE.md, and when a relative link of the README, or the
heading it names, no longer lands, and failed on the README's link to a
section of RELEASING.md before that section was written. RELEASING.md now
says what the maintainer sets before the first release, as read with
`gh api` on 17 October 2026: the `npm` environment's policy is set, and
neither `NPM_TOKEN` nor `CODECOV_TOKEN` is. The README's opening names one
audience, the vendors whose software hospitals and practices run, as its
intended purpose does, since a device's purpose is what its maker says of
it anywhere; and it says that keeping a document's identifier unique
across documents is the host's.

**Every run of the gates ends in a release report, and a release attaches
it signed** ([0011](docs/decisions/0011-a-release-report-is-derived-from-the-run-that-gated-it.md),
[`docs/release/`](docs/release/README.md)), as Formancy Report's does
(formancy.ai-report 0014): until now nothing said what a release was tested
on or which gates it had passed, and the install and validator gates wrote
results nobody read. Each job of the gates collects what it found and
uploads it; a last job, `report`, builds the report of that run -- what it
was tested on, from the published manifests, what is installed and the
README's compatibility tuple, beside what each job ran; each package's
results, held to every test file the checkout holds for it; the install
gate; the validator gate's verdict, read again from its rows and held to the
validator and the packages `docs/release/` pins; each tarball's built files
against every job's `dist/`; the release gates; and the known limitations --
and fails the run on any problem it lists. The registers' cases `verify`
skips, by design, are accounted for one by one by the validator job's pass
of the same case, and a skip nothing accounts for fails the run, as a
failure does. Two registers arrive with it: `docs/release/gates.json`, the
plan's gates G1 to G7, 0.1.0's dependency-licence guard, trademark guard and
rehearsal, and the legal review, each with its evidence or the reason it is
open -- G1 among the open ones, in part, since no gate bundles a package's
tarball for a browser and that no upstream file is copied is review's, so no
report prints it passed -- and `docs/release/limitations.json`, what each decision record's
costs mean to a user, integrator or operator, held to the records by hash,
so an edited record fails `pnpm test:repo` until it is read again and
stamped. A release's `check` job now refuses a report that is not that
run's, green and whole, and a tarball that is not the one the report says
the install gate ran, and pins the report beside the tarballs; `publish`
signs the report beside the SBOM and attaches both; the release body is the
changelog section and the report's summary, built by the report job, which
replaces the body `check` built. The validator gate's results now say when
its run started and ended, which the report holds them to, and record
what the run used, measured as it ran -- the offline options from the
command line it spawned, the JAR's SHA-256, the packages laid out in the
validator's cache -- where they were copied from the registers the report
then compared them with, so the comparison could not fail. The report
holds the install gate to the projects `scripts/install-hosts.mjs` plans,
not to the gate's own `passed`, so a gate that dropped the guide's
project fails the run; judges each resource again from its row's counts,
not only from the gate's verdict; reads the install gate's record and the
validator's files only from the job that leaves them; and, on a machine,
refuses guards that ran before the gate they read. Each was a hole
review found in the report's first build the same day. By 17 October
2026 the report had not run on GitHub: the first pull request run is the
first that shows the artefacts arrive as it reads them.

**A getting-started guide, whose code the install gate compiles and runs**
([`docs/getting-started.md`](docs/getting-started.md),
[0011](docs/decisions/0011-a-release-report-is-derived-from-the-run-that-gated-it.md)),
as Formancy Report's is (formancy.ai-report 0015): there was no guide, and
the package READMEs' examples are fragments nothing compiles. It takes a
Node application from an empty npm project to a Questionnaire of a formancy
form, a QuestionnaireResponse of a submission, a document Bundle carrying a
PDF Formancy Report rendered, and a CH ORF document, from synthetic data,
showing what each refuses. Every block of code names its host in its fence,
and `pnpm test:e2e:install` writes the blocks into a project of their own --
the tarballs, beside what the guide's section 1 installs: `@formancy/spec`
and Report's runtime and renderer, each at the release a manifest here
declares -- type-checks them with `skipLibCheck` off, runs the program and
fails unless it prints exactly what the guide shows. The consumer's
project keeps the tarballs alone, so that a package's import of what it
never declared still fails there, and the release report's Tested on
shows a consumer's clean install from that project, the guide's apart; both projects
are now checked with exact optional properties and checked indices too.
`scripts/getting-started.test.mjs`, in `pnpm test:repo`, fails when a block
escapes the gate, when the program imports what section 1 does not install,
when section 1 installs other than the gate or at another version, or saves
it as a range -- npm's default, under which a reader's next install takes
another `@formancy/spec` beside health-questionnaire's -- and when
a link or an anchor no longer lands; it reads Markdown through
`scripts/markdown.mjs`, the architecture's guard's reading, which now finds
a fence in a quote or a list as GitHub does. The install gate takes longer:
on one machine, npm's cache warm, about 11 s before and 24 to 39 s after,
once 114 s and later that day 207 s, the registry's waits varying.

**The SBOM describes what a consumer installs** (0011, as
formancy.ai-report 0017): `release.yml`'s `check` job no longer installs the
workspace. It installs the tarballs it pinned with npm, in a project outside
the checkout, no lifecycle script run, and cdxgen reads that install; the
SBOM is then held to the release report -- every published package at the
release's version, `@formancy/spec` and every other upstream package a
consumer's install brings at the version the suites loaded -- before it is
pinned and signed, and to npm's lockfile of the install it was read from,
so that it names nothing that install does not hold, a tool among it, and
leaves out nothing it holds: the report says what an SBOM must name and not
what it must not, and the defect behind Report's 0017 was a tool named.
cdxgen's reading of the workspace, run on this checkout,
named none of the four packages a release publishes, named vitest and two
TypeScripts as required and Formancy Report's packages, which only the
private health-corpus uses, and left out ajv, which every consumer installs
with `@formancy/spec`; the new step, run by hand on the install gate's
tarballs, names the four packages, `@formancy/spec` and its closure, and
nothing else. It had not run on a runner by 17 October 2026: the first
rehearsal is its first.

**The architecture is documented, as arc42 in formancy.ai's files**
([`docs/README.md`](docs/README.md), [0010](docs/decisions/0010-the-architecture-is-documented-in-arc42s-sections-held-to-the-repository-by-a-guard.md)): introduction and goals, constraints,
context, solution strategy, building blocks, the runtime and deployment
views, cross-cutting concepts, quality requirements, verification, risks
and debt, and a glossary, about this product. arc42's own section on
decisions is the records in `docs/decisions/`, MADR-shaped ADRs, as in
formancy.ai, whose verification section arc42 does not have. Each statement
of design is linked to the record behind it, each claim a test or gate
holds is linked to it, and the rest is said to be review's. The
rightsholder asked that every change be
documented, and the architecture had no document beyond the decision
records, which say why one thing is as it is and not how the pieces fit.
`scripts/architecture.test.mjs`, in `pnpm test:repo`, keeps it from going
stale in silence: it fails when a section or the entry is missing, when a
workspace package is not named in the building blocks, when a decision
record is linked from no section -- so a new package or record is placed in
the architecture by the pull request that brings it -- when a relative
link, or the heading it points at, no longer exists, and when a path
written there as code names no file git would commit, so that a test, a
module or a script renamed fails until the sentence naming it is changed.
CLAUDE.md names the architecture among the documents a change keeps true.
The sections describe `main` as of H07, the CH ORF document of
[0009](docs/decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md)
included: rebased onto it, the guard failed until health-ch was in the
building blocks and 0009 linked from a section, as it is meant to.

**A referral by form is a CH ORF document, in CH Core's and CH ORF's
profiles** ([0009](docs/decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md)):
`@formancy/health-ch`, new. `toChOrfDocument(context)` writes a CH ORF
3.0.2 document Bundle of what the host says of a referral -- its patient,
its author as a PractitionerRole of a Practitioner at an Organization,
its orders as ServiceRequests, and the answers health-questionnaire wrote
of the form -- each resource claiming its CH ORF or CH Core 6.0.0
profile with the guide's version, and the Bundle claiming
`ch-orf-document` unversioned, because CH ORF's Submit Bundle says the
Bundle "shall include" that value and a receiver matching it would not
find it with a version after it. The Questionnaire is named by its
versioned canonical and not carried, as the plan's acceptance has it: the
host publishes it, and a response that names it without a version is
refused. That leaves two of CH ORF's SHALLs unmet -- its Submit Bundle's
"one Questionnaire resource" and its document's "Other resources that
these referenced resources refer to shall also be included" -- which the
profile, `entry:Questionnaire` 0..1, does not hold, so a receiver that
follows the prose resolves the canonical itself. The answers must claim CH ORF's response profile, which the
host passes to `toQuestionnaireResponse` as `profiles`, because the
validator holds a response to CH ORF only when it claims it -- measured,
answers whose subject was the Practitioner were accepted unclaimed -- and
they must be the patient's, written down and given by entries of the
document, and hold nothing `toQuestionnaireResponse` does not write -- a
`basedOn`, an `encounter`, a `partOf`, which CH ORF types and nothing
here would check. The answers are copied once by health-core, and the
copy is what is checked and carried, so that a host's object that reads
one way and copies another cannot pass as one response and arrive as
another. A member of the context it does not name -- an address, a
telecom, a second category -- is refused rather than left out, and so is
a hole in a list of it. Nothing is sent: CH ORF's Submit Bundle is the
host's to make.

**A GLN and an AHV number are held to their systems and check digits
here**, because every one of CH Core's checks of them is a warning, which
the validator raises and nothing else refuses: `gln()` takes thirteen
digits and GS1's check digit, a GLN that does not start 76 included, and
`ahvn13()` 756, nine digits and GS1's check digit, without points -- the
printed form is refused, not read. Each writes its own system, and a
host's own identifier under one of CH Core's seven Swiss systems, in
any case -- `URN:OID:2.51.1.3` is the GLN's system to a receiver that
normalises it, as RFC 8141 lets it -- is refused, so that an identifier
checked here by name cannot pass unchecked under its system. A refusal
of one never names a digit.

**A document's Composition has a narrative, and a document and its
Composition claim the profiles a host names**, because CH ORF requires
`Composition.text` and the Bundle's claim: health-document writes a
`generated` narrative of the Composition's title and its sections'
titles, escaped by health-core, refusing a title XML cannot carry, and
`DocumentContext.profile` and `CompositionContext.profile`. Every
document's bytes change, H06's included. 0008 decided no narrative; 0009
narrows it to every resource but the Composition. The narrative is
headings: it meets CH ORF's 1..1 and not R4's definition, a narrative
"clinically safe" for a human to read alone, which 0009 records.

**health-document and health-questionnaire refuse a member of their
context they do not name, and a hole in a list**, where they left the
member out without a word or walked past the hole into a gap: a
Composition's confidentiality, a coding's version, a section's mode, an
entry's search, a reference's display, a PDF's file name, a response
context's encounter or basedOn, each refused as `unmapped` at the
object that holds it, its name not repeated; a hole in the authors, the
categories, the sections or the entries refused at its index, where one
among the entries threw a TypeError. A context that is no object is
refused as `absent`, where health-questionnaire threw. A host that
passed one of these and had it dropped is refused now (0006, 0007 and
0008 narrowed by 0009).

**A QuestionnaireResponse claims the profiles a host names beside SDC's**:
`ResponseContext.profiles` in health-questionnaire, written once each in
the one place a response's meta is written (0007 narrowed).

**health-core reads a host's context for every package, and escapes a
narrative's text**: `valueAt`, `needed`, `optional`, `text` and `codeOf`
move from health-document, which reads its context with them as
health-ch does, and `known`, `objectAt` and `readItems` are new, the one
place an object is read for its members and a list at every index;
`xhtmlText` escapes `&`, `<` and `>` and refuses what XML 1.0 cannot
carry, and `text` now refuses the same characters -- a control character
but the tab and the line breaks, a surrogate alone, U+FFFE, U+FFFF -- as
a string's `grammar`, because a family name with a bell in it was
written into a Patient while the same title was refused in a narrative.
R4 says only that a string "SHOULD not" hold the control characters. Four rules are new -- `identifier`, `check-digit`,
`profile`, `unversioned` -- and `reference` covers a type the guide does
not allow, as well as R4.

**The validator gate judges CH ORF documents, and loads seven more
packages**: CH ORF 3.0.2, CH Core 6.0.0, SDC 3.0.0, which CH ORF is built
on, HL7 Terminology 7.0.1 and 6.3.0, IHE's formatCode 1.4.0 and CH Term
**3.3.0**, not the plan's 3.4.0, because CH Core declares `3.3.x` and the
validator cannot load it with 3.4.0 alone. IHE's package says CC-BY-4.0,
which the dependency policy refuses; the register admits it for that
package at that version alone, because there is no CH Core without it,
the gate only downloads it, and no package of this product carries it.
The corpus's CH ORF document is accepted with no error and no warning but
dom-6 and `gln-startswith76`, registered because the corpus's GLNs are
under GS1's prefix 952, kept for examples; eleven documents broken from
it are refused for their reasons, among them a GLN's and an AHV number's
wrong check digits, whose warnings are not registered.

**LOINC's notice stands in NOTICE, LOINC's name beside its code, and a
guard holds the code systems the packages write**, because health-ch
writes the repository's first code of a third party's terminology, LOINC
93037-0, which CH ORF fixes. LOINC's licence asks a program that carries
LOINC content to carry the code's display name with it, so 93037-0 is
written with its long common name, "Portable medical order form", in the
source and in the Bundle, as CH ORF's own StructureMap writes it.
`scripts/terminology.test.mjs` fails on a code system that is not HL7's
own or a host's under a domain reserved for examples, a LOINC code not
recorded, without its recorded name or without the notice, and any
SNOMED CT code, which none is.

**No file holds an AHV number that passes its check, and a guard holds
it**, because health-ch's tests, its README and the install fixture
held the AHV number printed as an example in many places, whose check
digit is valid -- as four older tests of health-core and
health-questionnaire did -- while their texts said no valid AHV number
was written. Each is now a number whose check digit is wrong. `scripts/synthetic-identifiers.test.mjs` fails on a valid AHV
number in any file, however its digits are separated, and on a GLN of
the validator's corpus that is under another prefix than GS1's 952 for
examples.

**A PDF is attached to a document Bundle by its own bytes, and a PDF/A
declaration is refused** ([0008](docs/decisions/0008-a-document-is-a-bundle-of-what-it-refers-to-and-a-pdf-its-own-bytes-never-an-unproved-pdf-a.md)):
`@formancy/health-document`, new. `toDocumentReference(pdf, context)`
writes an R4 DocumentReference of a PDF whose `application/pdf`
attachment carries the bytes as base64, or names a Binary that holds
them, with their size and their SHA-1 -- computed here, since a hash a
host gave and nothing checked would be a claim nobody made, and the HL7
validator recomputes both from the data. The host declares what the PDF
is: a plain PDF is attached when its first line is a PDF header and its
last `%%EOF`, which is all that can be read without a parser; every PDF/A
level is refused as unproved, because nothing here proves that a
producer makes PDF/A until veraPDF arrives on a Report release that
writes it, and a receiver archives a document as PDF/A on its sender's
word. `toDocumentBundle(context)` writes a document of the host's
resources: its identifier and timestamp the host's, the timestamp as
`meta.lastUpdated` too, which documents.html calls the document date and
makes mandatory, the Composition first, then only what it refers to;
every reference is resolved before output, and a dangling one, an entry
the Composition does not reach and two entries of one name each refuse
it whole, every refusal at once, because a document "SHALL include only"
what it refers to and a receiver cannot show one whose reference names
nothing. That is stricter than R4 in two ways a host meets: a reference
from an entry -- a DocumentReference's author by `Practitioner/<id>` --
must resolve inside the document too, where R4 lets it point outside;
and a DocumentReference's status, type, subject, date and title, and a
Composition's subject and sections, are required where R4 makes them
optional, since none is made up here. Every DocumentReference's
attachment in a document is held to its bytes: a size, a hash or a media
type that its data or the Binary it names does not have refuses the
document as `mismatch`, because a host can pair a DocumentReference with
another PDF's Binary and the HL7 validator does not look inside a Binary
an attachment names; it costs about 0.1 s a megabyte, measured. The
PDF's bytes are copied when checked by calling nothing they bring, so a
Node Buffer reused after it was handed over changes nothing attached.

**health-core writes bytes, and holds every package's refusals**:
`toBase64Binary`, `base64Binary` and `fromBase64Binary` write, check and
read R4's base64Binary in RFC 4648's one canonical spelling -- R4's own
regex leaves `/` out -- because a PDF's bytes and their hash are
base64Binary and the next package to write one should not write it
again. `Refusals`, `member` and `item`, health-questionnaire's collector
and path writers, move to health-core, so every package names where in
one form; health-questionnaire writes what it wrote. Eight rules are
new: `not-bytes`, `not-pdf`, `unproved`, `absent`, `dangling`,
`unreferenced`, `duplicate-entry`, `mismatch`. `base64Binary` and
`fromBase64Binary` read the text once, character by character, because
a regex of repeated quanta ran out of stack on the base64 of a 4 MB PDF
and threw a RangeError instead of answering.

**`@formancy/health-corpus`, private and never published, takes
`@formancy/report-spec`, `@formancy/report-runtime` and
`@formancy/report-render-pdf` at exactly 0.1.0**, Formancy Report's first
release, to render a synthetic referral letter's PDF with Report's own
renderer, so that the acceptance -- Report's bytes attached and read back
unchanged -- is shown on Report's output and not on a hand-made PDF. No
published package depends on Report. The validator gate now judges three
documents of that PDF and nine broken ones, and its corpus guard fails
when a resource type the packages write stands in no resource it accepts.
The validator's runner and synthetic forms stay in `scripts/validator/`:
moving them would need dependencies health-corpus does not have.

**A formancy submission is exported as a QuestionnaireResponse, or refused
whole**
([0007](docs/decisions/0007-a-formancy-submission-is-a-questionnaireresponse-of-the-same-mapping-refused-whole-where-an-answer-cannot-be-one.md)):
`toQuestionnaireResponse(form, answers, context)` in
`@formancy/health-questionnaire`, walked from the Questionnaire
`toQuestionnaire` writes of the same form and context, so that the two
cannot disagree on an item, a type, an option or a condition. The answers
are formancy's submission, the value its engine holds; the response names
the Questionnaire's url and version, and takes its status, its time and
its subject, author and source from the host, by name. A number answer is
written as the shortest text that reads back as the double formancy holds,
because formancy stores a JSON number and the text a person typed is gone
before any export sees it; an integer item's answer is refused when it is
not whole -- formancy's step admits 2.0000001 -- or past 32 bits, never
rounded or wrapped. No answer is formancy's own, absent, null, blank or an
empty list, and is not written; a value on a page a skip rule walks past,
which formancy keeps, is left out, since R4 gives a disabled item no
answer; a value on an item a visible rule hides, which formancy's engine
clears when the rule hides it, is refused, because one there was set while
the item was hidden, which no form a person fills does, or the two readings
of the rule disagree. A value of another
type than the field's, which formancy's engine accepts in a field with no
bound, an option not offered, a value past a bound, a name the form does
not have, a required item a completed response leaves unanswered, and a
subject given as an address, each refuse the whole export, every refusal
at once, quoting no answer. The SDC response profile is claimed only with
a subject and a versioned Questionnaire, where it validates.

**A `!=` in a Questionnaire is written with its unanswered case**, and is
refused under `&&`, as is a skip rule of `||` or of a list holding a
value; the Questionnaires of forms with a `!=` change. Because the HL7
validator, judging the first responses, reads R4's `!=` as "an answer that
differs" and disables an item whose question is unanswered, where formancy
shows it: an answer a person gave there was refused
(`Questionnaire_QR_Item_NotEnabled2`). With the unanswered case beside it,
the validator's reading and R5's agree with formancy's (0007 supersedes
0006 in this).

**A computed field a visible rule can hide is refused in a
Questionnaire**, and so is a rule comparing with a text of nothing but
whitespace; forms with either, which 0006 exported, are refused. Because
formancy computes the field while the rule hides it and keeps the value,
which R4 gives a disabled item no answer for, so that every response to
such a form would be refused; and because formancy holds a text of spaces
and shows what a rule comparing with it enables, where the response,
reading formancy's own "no answer", writes none (0007, found in review).

**A repeater's `minItems` is no longer `questionnaire-minOccurs`**: one,
on a required repeater, is what `required` says already, and one above is
refused. Because the validator counts a repeating group's minimum against
the answers of each row, which a group never has, so that no response to
such a Questionnaire validated (0007).

**health-core compares numbers and holds references**: `compareNumbers(a,
b)`, exact and by value, for reading an enableWhen against an answer;
`reference(value, path, types?)`, a reference by name, `Type/id` or a
`urn:uuid:`, never an address; and the rules `answer-type`, `option`,
`bound`, `unknown`, `disabled`, `required` and `reference`, so that a host
branches on the answers' refusals as on every other.

**A formancy form is exported as an SDC Questionnaire, or refused whole**
([0006](docs/decisions/0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md)):
`@formancy/health-questionnaire` and its `toQuestionnaire(form, context)`,
the first package that writes a resource. One item per field, its key as
the linkId, since formancy's key is the answer's identity, unique across
the form and changed only by a declared rename; the url from the host's
canonical base and the form's id; the version formancy published, with
the `integer` version algorithm SDC's sdc-2 asks for, since formancy
numbers its versions and semver would claim meanings they lack; texts in
the form's default language with R4's translation extension for each
language the host asks for. Because a Questionnaire that admits what the
form refuses, or shows one German question to a reader who asked for
French, would be wrong without saying so, the whole export is refused,
with every reason at once, for a field type version 1 does not map
(signature, ranking, matrix, richtext, file), a constraint SDC cannot
state (a pattern, a format, a mask, a step other than one, a sourced
option list, a required checkbox), a rule beyond a simple comparison, and
a text missing in a language asked for. A visibility rule is `enableWhen`
only where both say the same on an untouched form; a computed field is
read-only, never a calculated item; no FHIRPath is written.

**The first upstream dependency: `@formancy/spec`, exact** -- 0.5.0
when it arrived, 0.6.0 in this release (above)
([0002](docs/decisions/0002-depend-on-upstream-never-copy-it.md)) -- for
health-questionnaire alone: a form means what formancy's own types and
validator say, so it is read through them and never re-implemented. It
brings `ajv` and `@noble/hashes`, MIT both, which the dependency-licence
guard now walks and admits.

**health-core's `Refusal` refuses mappings too**: the rules `version`,
`invalid`, `unmapped` and `missing`, and the `language` a text is missing
in, so that a host branches on one class across every package rather than
on a second diagnostic type with the same rule and path.

**A language is a BCP 47 tag in its canonical case**: health-core's
`language(value, path)`, refusing as `language-tag`, and every language
the Questionnaire names -- the form's default locale, and each a host asks
for -- is held by it. formancy names a catalogue with any text, and as
`Questionnaire.language` the HL7 validator refuses `Deutsch`, `de_CH` and
even `de-ch` with errors, while a translation's language it does not check
offline at all; held only as a FHIR code, each was exported as if it
conformed. Whether a subtag is registered is still not checked: `zz` has
the form, is exported, and the validator refuses it.

**A rule's decimal literal of more than fifteen significant digits is
refused**, because CEL compares an answer with the double nearest it and
R4 with its digits: `weight == 0.30000000000000001` shows its field for
0.3 in formancy, and would hide it in a Questionnaire.

**The validator gate judges package output.** Its corpus holds the
Questionnaires health-questionnaire makes of synthetic forms, between them
every field type, rule, enableWhen operator and answer type it maps --
`scripts/validator/corpus.test.mjs` derives that set from the package and
fails when a form lacks one -- and
four of its Questionnaires each broken for one thing 0006 leaves out, so
the gate shows why. Two warnings are registered, each with its reason:
`TERMINOLOGY_TX_WARNING`, since offline the validator cannot validate
`Questionnaire.language` in full, and SDC's sdc-3, which prefers semver. A registered warning is
accepted wherever the corpus raises it, which 0006 counts as a cost.

**The United Kingdom is among the formats it targets, after Germany and
before Austria**: UK Core and, for England, the NHS Booking and Referral
Standard (BaRS), on the same FHIR R4 4.0.1 as CH Core. After Germany
because a BaRS referral is a message rather than a document and no
released UK Core profiles a Questionnaire; before Austria because BaRS is
a national standard in service. Like Austria's and Europe's, it is built
only when a customer pays for it, and nothing for it is built yet.

**Formancy Health is source-available, on Formancy Data's and Formancy
Report's terms, and the licence is in force before a lawyer has read it**
([0001](docs/decisions/0001-a-paid-module-in-its-own-repository.md)).
Free to read, fork, evaluate, develop and test, including in companies and
without an expiry; a paid licence to run in production; a separate agreement
to redistribute. Customer data, the health records the module is given and
the FHIR resources it generates remain the customer's. `LICENSE.md`
Version 1 is in force from 16 October 2026 and says at the top that no
lawyer has reviewed it. Its terms are Formancy Data's Version 1.1 and
Formancy Report's Version 1, so a Report + Health bundle is one kind of
agreement rather than a compatibility review between licence families. The
whole export is this product, the mapping of a form to the HL7 Structured
Data Capture guide included: a generic core of it in Apache-2.0 formancy was
considered and not taken, so formancy itself exports nothing to FHIR, and
its promise that a self-hoster never hits a paywall is untouched.

**The product is Formancy Health, and no name of it carries an HL7 mark**
([0003](docs/decisions/0003-the-product-name-carries-no-hl7-mark.md)).
It was Formancy FHIR, in `formancy.ai-fhir`, until 16 October 2026, before
the first commit. HL7 forbids its marks in a product's name without its
written consent, grants that consent product by product, and says a name
holding FHIR could never be a registered trademark; the maintainer chose a
name that needs no consent rather than apply for one. The repository, the
`@formancy/health-*` packages, the licence and the README's heading say
Formancy Health. FHIR is named only for the standard the module implements,
and `NOTICE` and the README carry HL7's notice for use without
permission, word for word.

**The repository has Formancy Report's pipeline**
([0002](docs/decisions/0002-depend-on-upstream-never-copy-it.md)), as
Report's first pull request brought it and with what Report has fixed in it
since. It brings:

- **Contributions under a CLA**, checked on every pull request against the
  hash of the text signed.
- **Workflows.** `gates.yml` with a `verify` job, a `test` job per package and
  an `install` job, called by `ci.yml` and by a `release.yml` that publishes
  only the tarballs the install gate ran, pinned by hash, with provenance and
  a signed SBOM. CodeQL and dependency review run in `security.yml`.
- **Guards**, each watched failing first. In `verify`, the licence field and
  files of every package, by `scripts/verify-licenses.mjs`. Under
  `pnpm test:repo`, exact upstream versions, a generated `codecov.yml`, the
  README's licence sentence generated from `LICENSE.md`, the 600-line source
  budget, the test matrix against the workspace, and the workflows' shape.
  And one Report has no need of:
  `scripts/trademark.test.mjs`, which fails when `NOTICE` or the README
  loses HL7's notice, when a tracked file claims a licence from HL7 for its
  marks, and when a package's name, the licence's title or the README's
  first heading holds an HL7 mark.
- **The licences of what a published package needs in production**, read
  in `verify` by `scripts/dependency-licences.mjs` and refused unless
  permissive (formancy.ai-report 0006).

Left out until there is something for them to prove: the HL7 FHIR
validator's gate, Report's release report and its registers, and the
getting-started guide's gate. Left out for good, by 0002: a copy of
formancy.ai's admin colour stylesheet and the palette guard that would hold
it, which Data and Report keep. Version 1 has no page, so there is no
browser gate, no README picture and no demo either.

**`@formancy/health-core` names the FHIR version it emits.**
`FHIR_VERSION` is `'4.0.1'`, R4, independent of every package version. It
is the package that proves the pipeline: build, packaging checks, the
licence in the tarball and the install gate all run on it. Nothing exports
a resource yet.

**`@formancy/health-core` writes and reads FHIR JSON exactly, and holds
R4's primitives to their types**
([0004](docs/decisions/0004-fhir-json-is-written-and-read-exactly-with-primitives-of-its-own.md)).
FHIR says a decimal's precision is part of its value -- 0.010 is not 0.01
-- and a JavaScript number keeps neither a trailing zero nor more than
about seventeen digits. So a number is its text: `decimal()`, `integer()`,
`positiveInt()` and `unsignedInt()` take a string or a bigint, check it
against R4's grammar and, for the integers, their 32-bit range, and refuse
a JavaScript number. `date()`, `dateTime()`, `instant()`, `time()`, `id()`,
`code()`, `uri()` and `uuid()` check the rest; a date and time without its
zone is refused, not guessed, and a day the calendar lacks is refused.
`writeJson()` writes a number's digits unquoted, the names in the order
given, the same bytes for the same input; `readJson()` is a parser of the
package's own, because `JSON.parse` reads every number into a double and
keeps the last of two properties of one name without a word. Both refuse
breaks of FHIR JSON's rules -- an empty value, a null outside an array, a
name given twice, a JavaScript number -- with a `Refusal` that names the path
and the rule and never quotes the value, which may be a person's. The
types are the package's own: `@types/fhir` and `@medplum/fhirtypes` both
type a decimal as a JavaScript number. And a new guard,
`scripts/exact-and-reproducible.test.mjs`, fails when a package's source
converts a value through a number or reads a clock or a random source,
which would make the same input give other bytes or an identity nobody
supplied.

**FHIR resources are judged by the HL7 FHIR validator, offline, against
pinned guide packages**
([0005](docs/decisions/0005-a-fhir-resource-is-proved-by-the-hl7-validator-against-pinned-guide-packages.md)).
A new `validator` job in the gates runs `scripts/validator.mjs`: validator
**7.0.2**, the newest release on 17 October 2026, fetched from its GitHub
release and refused unless its SHA-256 is the one
`docs/release/validator.json` pins, on Java 17, its floor; and FHIR R4
4.0.1 with Structured Data Capture **4.0.0**, together with every package
the validator loads with them, each fetched from packages.fhir.org by exact
version and refused unless its SHA-256 is the one
`docs/release/ig-packages.json` registers. That list was read from the
validator's own load, not from a guide's page: it includes R5 terminology
the validator loads for itself and a ballot SDC 4.0.0 declares. Run by
default, the validator downloads packages, asks a registry for the newest
version of two of them on every run and checks codes on tx.fhir.org, so
its verdict would depend on the day; here it runs with no terminology
server and no HTTP at all, and the same commit gets the same verdict. What
that costs is said where it is measured: codes from LOINC, SNOMED CT or
UCUM, and language tags, are not checked offline, and the validator's
warning that says so refuses a resource until it is registered with a
reason; a code system nothing knows draws only information, online and
offline, which the gate accepts. An error fails the job, and so does any warning
`scripts/validator/warnings.json` does not name. The corpus is written by
health-core's `writeJson`, and the resources broken on purpose in it
are each refused for exactly what they break: a missing required
element, two cardinalities, a code outside a required binding, a decimal
written as a string, an unknown profile and an unchecked external code. No
package builds a resource yet, so the corpus is built by hand, and the gate
shows the pipeline judges health-core's output, not that an export
conforms. Its first run found a rule the first Questionnaire will need:
SDC's sdc-2, a version only with its version algorithm.

**The README says what the packages are built and judged against**, in a
table `scripts/compatibility.mjs` derives from health-core's
`FHIR_VERSION`, the two registers, the workspace's manifests and the
toolchain, and `scripts/compatibility.test.mjs` fails when it is stale --
the plan's compatibility tuple, recorded where a test holds it.

**The dependency-licence guard says that FHIRPath is refused today**, and a
case holds it: `fhirpath` 5.2.1 and the `@lhncbc/ucum-lhc` 7.1.10 it brings
each declare a licence of their own that no allowed identifier names, so a
package that took FHIRPath for an `enableWhenExpression` or for template
extraction fails `verify` until the maintainer admits a version by a
reviewed exception.
