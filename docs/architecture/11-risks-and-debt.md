# 11. Risks and technical debt

Written so that a reader can tell what is known and accepted from what is
merely not done yet.

## 11.1 Where the accepted costs are written

Each record's **What it costs** paragraph says what it costs; the
limitations register, [`limitations.json`](../release/limitations.json),
says in one sentence each what of it a host, an integrator or an operator
of a release meets, held to the records by hash, and every release report
prints it after the limitations its own run shows
([0011](../decisions/0011-a-release-report-is-derived-from-the-run-that-gated-it.md),
as [formancy.ai-report 0014](https://github.com/sharkysan/formancy.ai-report/blob/main/docs/decisions/0014-a-release-report-is-derived-from-the-run-that-gated-it.md)).
A record edited, its Status line included, fails `pnpm test:repo` until it
is read again and stamped; whether a line is a fair summary of its record
is review's. This section names the larger costs without restating them.

## 11.2 The larger accepted risks

| Risk | Why it is accepted | Record |
|---|---|---|
| **The licence is in force before a lawyer has read it** | It states the terms carefully and says at the top that nobody reviewed it; a customer's production agreement governs, and the first paid release waits for the review | [0001](../decisions/0001-a-paid-module-in-its-own-repository.md) |
| **The intended purpose is worded before a lawyer has read it** | The plan asks for it in the README before 0.1.0, and for a lawyer's reading before the paid release; the README holds CLAUDE.md's sentence word for word, so the two cannot part unnoticed, and says no lawyer has read it. Under the MDR and the MepV a purpose is all a maker says of a product, and the guard holds one paragraph of it | [0011](../decisions/0011-a-release-report-is-derived-from-the-run-that-gated-it.md) |
| **The trademark position is the maintainer's reading of HL7's pages** | Its conditions could not all be read, and whether the marks are protected in Switzerland was not checked; a trademark lawyer's review is owed before the first paid release | [0003](../decisions/0003-the-product-name-carries-no-hl7-mark.md) |
| **Codes outside the registered packages are not checked** | Offline is what makes a verdict the same on every machine and sends nobody's record to a public server. Once a terminology's warning is registered, every such code passes, a made-up one too | [0005](../decisions/0005-a-fhir-resource-is-proved-by-the-hl7-validator-against-pinned-guide-packages.md) |
| **The validator's formats are not a contract, and a ballot is pinned** | Message ids, the `Package Summary` line and the outcome's extensions are what the gate reads; a release that changes one fails the gate loudly. SDC declares a ballot of the R4 extensions, so the register holds it | [0005](../decisions/0005-a-fhir-resource-is-proved-by-the-hl7-validator-against-pinned-guide-packages.md) |
| **A list from a source names a value set nothing here publishes, and its answers' membership is unchecked** | The source is the deployment's, its members known at run time (formancy.ai 0077): the host publishes the value set the Questionnaire names, or a receiver cannot resolve it, and an answer is written as formancy stored it, with no display. The gate, offline, cannot check a code against the host's value set, and its warning that says so is registered | [0028](../decisions/0028-a-list-of-options-from-a-source-is-r4s-answervalueset-under-the-hosts-base-and-the-answers-a-source-is-told-are-refused.md) |
| **Forms and submissions formancy accepts are refused here** | A pattern, a mask, a step other than one, a rule beyond a simple comparison; a value formancy's engine stored of another type. Exporting them would say less than the form, which nothing downstream could see | [0006](../decisions/0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md), [0007](../decisions/0007-a-formancy-submission-is-a-questionnaireresponse-of-the-same-mapping-refused-whole-where-an-answer-cannot-be-one.md) |
| **A form formancy's admin makes with a time to a fraction of a second or a source told answers is refused whole** | formancy 0.15.0's admin writes spec version 7 into every form; the packages read it, and refuse by name what 5 to 7 add that says what a person reads or answers, until a decision maps each | [0006](../decisions/0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md), [0020](../decisions/0020-formancy-0-15-0-throughout-and-forms-of-spec-versions-5-to-7-refused-whole-until-a-decision-maps-them.md), [0022](../decisions/0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md); help text mapped by [0023](../decisions/0023-a-fields-help-text-is-a-help-item-in-the-item-it-explains.md), an example by [0024](../decisions/0024-a-fields-example-answer-is-r4s-entryformat-translated-and-never-an-answer.md), a default by [0025](../decisions/0025-a-fields-default-is-what-its-item-starts-with-written-as-the-answer-it-is.md), an option chosen alone by [0026](../decisions/0026-an-option-chosen-alone-is-r4s-optionexclusive-and-an-answer-holding-it-beside-another-is-refused.md), a precision by [0027](../decisions/0027-a-times-or-an-instants-precision-is-the-width-its-values-are-written-at-and-a-time-with-a-fraction-is-refused.md), a source by [0028](../decisions/0028-a-list-of-options-from-a-source-is-r4s-answervalueset-under-the-hosts-base-and-the-answers-a-source-is-told-are-refused.md), which keeps refusing a source told answers |
| **formancy's meaning is read twice** | The form through its validator and not its engine, so a form the engine would refuse can be exported; and its `unanswered` restated here, so nothing fails when formancy's next release changes it. The next adoption of `@formancy/*` must read both again, as 0.15.0's was read, and its engine measured, on 20 December 2026 | [0006](../decisions/0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md), [0007](../decisions/0007-a-formancy-submission-is-a-questionnaireresponse-of-the-same-mapping-refused-whole-where-an-answer-cannot-be-one.md), [0020](../decisions/0020-formancy-0-15-0-throughout-and-forms-of-spec-versions-5-to-7-refused-whole-until-a-decision-maps-them.md) |
| **The exactness of an answer is the double's** | formancy stores a number answer as a JSON number; the response is exactly what formancy stored, and not what a person typed | [0007](../decisions/0007-a-formancy-submission-is-a-questionnaireresponse-of-the-same-mapping-refused-whole-where-an-answer-cannot-be-one.md) |
| **A plain PDF is not proved to be one** | The first and last lines tell a PDF from an error page or a cut download, and nothing more; parsing untrusted PDFs is attack surface the package does not need | [0008](../decisions/0008-a-document-is-a-bundle-of-what-it-refers-to-and-a-pdf-its-own-bytes-never-an-unproved-pdf-a.md) |
| **One PDF/A, from one producer, identified and not parsed** | PDF/A-2b from Report 0.3.0's Node renderer alone, the one producer and level veraPDF judges here, so no PDF/A-1b, which the ePA may ask for, and none from a browser render; each Health release admits the Report its corpus renders with, so a host upgrades both together. The identification is read anywhere in the bytes, not from the catalog's `/Metadata`, and a forged one passes; veraPDF proves the corpus's letter, not a template. The PDF/A claim is the host's, a recipient checks the bytes, and whoever promises PDF/A to a customer runs veraPDF on that producer; the packages open no PDF parser on the bytes unless a decision says otherwise | [0019](../decisions/0019-a-pdf-a-2b-is-attached-from-a-producer-the-validator-gate-proves-and-whose-own-metadata-says-so.md) |
| **A licence the policy refuses runs in the gate** | veraPDF, under GPL-3.0-or-later or MPL-2.0, downloaded and run in CI on the corpus and carried by no package; another release is refused until its licence is read again | [0019](../decisions/0019-a-pdf-a-2b-is-attached-from-a-producer-the-validator-gate-proves-and-whose-own-metadata-says-so.md) |
| **Code a platform would have provided is maintained here** | A parser and a writer of FHIR JSON, the resource types, SHA-1 and base64. SHA-1 is held to FIPS's examples and Node's digests, and base64 to RFC 4648's vectors and Node's decoding; the parser and the writer to their own tests and the exactness corpus; the resource types to tsc and, where tsc cannot see, to the validator gate alone | [0004](../decisions/0004-fhir-json-is-written-and-read-exactly-with-primitives-of-its-own.md), [0008](../decisions/0008-a-document-is-a-bundle-of-what-it-refers-to-and-a-pdf-its-own-bytes-never-an-unproved-pdf-a.md) |
| **The Questionnaire is not in a CH ORF document, against two of CH ORF's SHALLs** | Its profile allows the Bundle without it; the response names it by its versioned canonical, which the host publishes, and a receiver that follows the prose resolves it there. Carrying it is possible later | [0009](../decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md) |
| **A narrative of titles, short of R4's definition of one** | CH ORF requires a Composition's narrative, and one made of a person's values would be a second rendering nothing checks against them; a host's XHTML would need a reader of R4's markup. A viewer that shows only the narrative shows a title and a section's | [0009](../decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md) |
| **A CC-BY-4.0 package in the gate** | There is no CH Core without IHE's formatCode package; the gate downloads it and no package carries it. A new version of it, or another CC-BY package, is a decision again | [0009](../decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md) |
| **No AHV number the gate should accept, and no valid one in any file** | One that passes its check may be a person's, and none is reserved for tests, so that a valid number is held to its system rests on health-ch's tests | [0009](../decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md) |
| **`gln-startswith76` is accepted by its id everywhere** | As every registered warning is; the corpus's GLNs are under GS1's prefix for examples, and a GLN under a Swiss prefix in the corpus would never be refused for it | [0009](../decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md) |
| **Hosts the generic packages took are refused where they were not** | health-questionnaire and health-document now refuse a member of their context they do not name, a context that is no object, and a hole in a list: a host whose value was dropped is now told | [0009](../decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md) |
| **Much of CH ORF is not offered** | Receivers, contacts, a PDF, addresses, telecoms and the rest 0009 lists are refused, not left out, so a host that has one cannot send it yet | [0009](../decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md) |
| **A host's text is held stricter than R4** | health-core's `text` refuses characters R4 says only that a string SHOULD not hold, which no XML form of a resource carries; a receiver may take a name health-ch refuses | [0009](../decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md) |
| **CH Term at the release CH Core's range answers** | The validator cannot load CH Core otherwise; a receiver with a newer CH Term may judge a host's codes otherwise | [0009](../decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md) |
| **One maintainer, and no required status check** | Stated in [`GOVERNANCE.md`](../../GOVERNANCE.md): a red check is stopped by a maintainer reading it, not by the ruleset | -- |
| **The verify job skips the registers' cases that read the validator's downloads** | `verify` has neither the downloads nor a Java; the validator job runs the file again after the gate, and the release report accounts for each skip by that job's pass of the same test, by name, failing the run on any skip it cannot account for | [0005](../decisions/0005-a-fhir-resource-is-proved-by-the-hl7-validator-against-pinned-guide-packages.md), [0011](../decisions/0011-a-release-report-is-derived-from-the-run-that-gated-it.md) |
| **The publish job had never run over versions npm already holds, by 26 December 2026** | 0.1.0's, 0.2.0's and 0.3.0's runs published every package and created the release, 0.2.0's on its fifth attempt, npm having stopped each of the three before it at the first package; a `publish` that stopped partway is recovered by running it again, which skips what npm holds with the same bytes, and that path is held by the workflows test's shape and `publish.test.mjs`'s decisions alone. Run before the registry answers for a version just published -- each release's took minutes -- `publish.mjs` reads the 404 as a version npm does not hold and calls `npm publish` for it again, with an answer not seen by that day, so [`RELEASING.md`](../../RELEASING.md#if-a-step-after-npm-fails) waits for `npm view` to answer first | [0011](../decisions/0011-a-release-report-is-derived-from-the-run-that-gated-it.md) |
| **npm's trust in the release is set by hand, and unread** | Each published package is set on npm to trust `release.yml` in the `npm` environment, and npm drops a trust no release has used within two days; 0.3.0 used it on 26 December 2026. Nothing here can read it before a tag's run does, in `npm-identity`, which names every package npm refuses before anything is signed; a trust that allows staging alone may pass there and be refused at the publish. formancy.ai's first release after setting its own, four days later, was refused for every package. ([RELEASING.md](../../RELEASING.md#npms-trust)) | [0035](../decisions/0035-a-release-publishes-to-npm-by-its-own-identity-and-stores-no-token.md) |
| **No rehearsal reaches what signs and publishes** | The exchange of the workflow's identity with npm, signing with cosign 3, and `sign`, `publish` and `github-release` as three jobs run on a tag alone, and had run once by 26 December 2026, for 0.3.0. A change to one is first run by the next release. A failure in `sign` stops before npm; one in `github-release` leaves the packages on npm and is run again by itself. `sign` can sign anything as this workflow, and runs an action pinned to a commit to do it ([RELEASING.md](../../RELEASING.md#if-a-step-after-npm-fails)) | [0036](../decisions/0036-signing-npm-and-the-github-release-are-a-job-each.md) |
| **The guide's program is run, not judged** | The install gate compiles and runs it against the packed packages and holds its output to the guide's; that its resources conform is no gate's claim -- the validator judges the corpus, made by the same packages of other synthetic input | [0011](../decisions/0011-a-release-report-is-derived-from-the-run-that-gated-it.md) |
| **The guide's project and the SBOM resolve on the day** | The guide's Report packages and what they bring, and the SBOM's closure beyond the report's packages, are what npm resolved during the run, unlocked, as the tools are; the report and the SBOM check hold the packages they name to the versions the suites loaded, and the SBOM to npm's lockfile of the same tarballs asked for a second time, which says what was resolved that day and not on another. What the SBOM says of a package beyond its name, its version and what it depends on, a licence among it, is cdxgen's word, and held to nothing | [0011](../decisions/0011-a-release-report-is-derived-from-the-run-that-gated-it.md), [0037](../decisions/0037-the-sbom-is-judged-in-another-job-than-the-one-that-makes-it.md) |
| **The demo is main's, deployed before CI has run on it** | Cloudflare deploys every push to `main`, and no check is required to merge, so a pull request merged red is served; the alternative, a deploy from CI, would put a zone token in GitHub. Nothing checks what the address serves, which `RELEASING.md` checks by hand | [0012](../decisions/0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md) |
| **The demo's letter is rendered on Cloudflare's machine** | Its Node, 22.23.2 by Cloudflare's documentation on 18 October 2026, was never measured rendering it; the letter's bytes were, under 22.23.3 and 24.21.0. A Node that renders other bytes stops the build, and the last deployment keeps serving | [0012](../decisions/0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md) |
| **The demo says nothing of cookies or tracking, and nothing checks the zone** | By the maintainer's decision: the page says only what it does with what is typed, which its policy and gate hold. What Cloudflare sets or measures on formancy.ai's zone no gate sees; a script it injected, inline or under `/cdn-cgi/`, the policy refuses to run | [0012](../decisions/0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md) |
| **The demo's room is held to `@formancy/themes/room.css`, not to formancy.ai's admin** | The browser gate holds every variable the installed stylesheet sets; whether the admin still wears it is formancy's test's, and nothing here reads the admin's own stylesheet, nor takes a picture to compare the page with the Studio beside it | [0015](../decisions/0015-the-demo-wears-formancy-ais-room-imported-from-formancy-0-6-0-and-the-packages-read-forms-through-the-same-release.md) |
| **The README's pictures are held to their text, not their pixels** | A picture is whole sections of a state, and its caption is held to what they say, so a reworded sentence fails the browser job; a change of colour or layout alone, a theme release among them, passes every check, and the check only notices that the stylesheets moved. Taken in Chromium on one machine's look, which `docs/images/readme/captured.json` records, at one width and in English; a Playwright, Chromium or face release retakes them all; a megabyte of WebP in the repository, which every retake adds to | [0016](../decisions/0016-the-readmes-pictures-of-the-demo-are-taken-by-a-script-and-held-to-the-text-they-show.md) |
| **The demo's gate holds a copy of Formancy Data's rule for a select's drawn arrow** | `gate-gradient.mjs` is formancy.ai-data's module, ported, since it is in no package to depend on; nothing compares the two, so a change to Data's rule is ported by whoever reads its record, and the arrow itself is measured by nothing | [0021](../decisions/0021-the-demos-browser-gate-decides-a-selects-text-behind-its-drawn-arrow-by-formancy-ai-data-0178s-rule.md) |
| **Two copies of `@formancy/spec` where Report 0.3.0 is installed** | Report 0.3.0 depends on 0.12.0 exactly and the packages on 0.17.0, so health-corpus holds both, and an application that installs Report beside the packages does; Report only hashes its own definitions with its copy. The packages reading forms through the release Report reads would remove it | [0015](../decisions/0015-the-demo-wears-formancy-ais-room-imported-from-formancy-0-6-0-and-the-packages-read-forms-through-the-same-release.md), [0020](../decisions/0020-formancy-0-15-0-throughout-and-forms-of-spec-versions-5-to-7-refused-whole-until-a-decision-maps-them.md) |
| **The demo's read-out has no way to a radio group or to tick boxes**, nor to a ranking or a matrix | formancy's React renderer, 0.15.0's as 0.5.0's and 0.6.0's, draws a radio group's and tick boxes' options with ids of its own making and no element of the id its engine mints, and a ranking's and a matrix's fieldset with that id and no focus, so the page offers no way rather than guess; a renderer release that changes which do fails `engine.test.ts`, and the way follows, as it did for a file and a signature with 0.15.0. The demo's form has only the radio group | [0013](../decisions/0013-the-demo-reads-its-questionnaire-out-from-the-bytes-it-shows-and-renders-no-questionnaire.md), [0020](../decisions/0020-formancy-0-15-0-throughout-and-forms-of-spec-versions-5-to-7-refused-whole-until-a-decision-maps-them.md) |
| **The demo's list looks the same for the form's own fields as for the Questionnaire's items** | Where the package refuses the form there is no resource to read, and a refusal has to stand at the field it is about: one sentence over the list says whose fields they are, and their types are formancy's words | [0038](../decisions/0038-the-demo-is-a-workbench-one-verdict-a-list-of-fields-and-the-result-at-the-field-chosen.md) |
| **The demo says what a refusal means, and what to do about it, in words of its own** | Over the package's own, which stand folded, in four languages, for the rules its form and its examples can reach; another rule is said to be the package's refusal, and the reader is sent to the package's words. Nothing compares the two statements but a reader, and no native reader has read the French and the Italian | [0038](../decisions/0038-the-demo-is-a-workbench-one-verdict-a-list-of-fields-and-the-result-at-the-field-chosen.md), [0050](../decisions/0050-an-example-says-what-it-shows-and-a-refusal-what-is-wrong-and-what-to-do-with-the-packages-own-words-folded-under-it.md) |
| **The demo's comparison does not say what a change breaks** | It says what differs between two Questionnaires, item by linkId: that an item removed leaves its answers without a question, or that one renamed is the same question, is the reader's to know | [0040](../decisions/0040-the-demo-compares-two-versions-of-a-form-as-the-questionnaires-made-of-them.md) |
| **The demo takes any code for an observation** | Whether LOINC or UCUM has it, and whether it fits the question, nothing on the page knows, as nothing in the packages does; the dialog says so | [0048](../decisions/0048-a-visitor-says-which-fields-of-their-own-form-are-observations-at-the-field-and-the-package-judges-it-before-the-dialog-closes.md) |
| **The program the demo shows names no release** | The page is built from `main`, and the packages on npm may be behind it: installed from there, the program may make something else than the page shows, once the two differ | [0041](../decisions/0041-the-demo-shows-the-program-that-makes-the-questionnaire-beside-it-and-a-test-runs-it.md) |
| **A visitor can bring a real patient's data into the demo** | Typed into the form, or in a file opened in it: the page says it does not belong there, and sends and keeps nothing; the browser's own services and extensions are beyond it. It cannot tell a form from a form with a person in it | [0012](../decisions/0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md), [0039](../decisions/0039-the-demo-opens-a-form-of-the-visitors-own-read-in-the-page-and-kept-nowhere.md) |

## 11.3 Known debt

- **The licence does not say a customer's regulatory duty.** Plan 15.2
  asks both the licence and the README to say that a customer's product
  computing a clinical result from its own forms carries the regulatory
  duty that brings; the README says it, and `LICENSE.md`, Version 1 in
  force, does not. Changing the licence is the maintainer's, and the
  legal gate's reason names it
  ([0011](../decisions/0011-a-release-report-is-derived-from-the-run-that-gated-it.md)).
- **The guide's reading has no Markdown parser.** It refuses an HTML
  comment and a line indented as code, which it cannot tell from a list's
  paragraph, and reads a fence in a list item to its closing fence
  ([`scripts/markdown.mjs`](../../scripts/markdown.mjs)); the guide is
  written around both.
- **Open release gates**: the gates [`gates.json`](../release/gates.json)
  keeps open, some partly evidenced, each for the reason it gives, which
  every report prints with the evidence each has
  ([0011](../decisions/0011-a-release-report-is-derived-from-the-run-that-gated-it.md)).
- **The validator's runner, corpus and registers live in `scripts/` and
  `docs/release/`**, where 0005 and 0006 expected health-corpus to hold them;
  the move is not clean, and 0008 says why it is not made.
- **The lint and format rules were a copy**, resolved on 31 October 2026:
  this repository pins formancy.ai's `@formancy/code-style` exactly as a
  root devDependency, which [`eslint.config.mjs`](../../eslint.config.mjs)
  and [`prettier.config.mjs`](../../prettier.config.mjs) call with this
  repository's paths, the copy and its test are deleted, and
  [`upstream-deps.mjs`](../../scripts/upstream-deps.mjs) holds the root
  manifest
  ([0017](../decisions/0017-every-typescript-and-javascript-file-is-linted-by-the-recommended-type-aware-rules-and-formatted-by-prettier.md)).
- **Actions taken by tag, not by commit**: `security.yml`'s, CodeQL's among
  them, and GitHub's own, of its `actions` organisation, in `gates.yml` and
  `release.yml`, but for the validator job's `setup-java`.
  [`workflows.test.mjs`](../../scripts/workflows.test.mjs) holds the
  third-party pins of `gates.yml` and `release.yml` alone, since no release
  runs `security.yml` ([`CLAUDE.md`](../../CLAUDE.md#checks-before-pushing)).
- **Settings nothing in the repository can read**: that a merged branch is
  deleted by the merge, `main`'s ruleset, the `npm` environment's policy of
  `v*` tags alone, which keeps npm's trust from any other ref, and the one
  secret a run reads, both of them set on 19 October 2026.
  [`.github/REPO-METADATA.md`](../../.github/REPO-METADATA.md) records
  them, [`RELEASING.md`](../../RELEASING.md#before-the-first-release) says
  what was read with `gh api` that day, and review holds them.
- **What keeps a hosted reviewer out is a GitHub setting** that nothing
  here reads. CodeRabbit was installed here and reviewed only when asked; on
  22 December 2026 the repository was taken out of its GitHub App, and the
  settings that kept it to comments went with it. Put back, it would run on
  its defaults, which write into a pull request's description and offer
  commits to its branch
  ([0029](../decisions/0029-coderabbit-reviews-a-pull-request-and-decides-nothing.md)).
- **Held by review alone**: that nothing calls the product open source; that
  no prose uses FHIR as a brand; that the README's intended purpose is what
  the packages do, and that no page claims a clinical purpose; that the
  README's Status, which is one day's, is still true; that no fixture holds a real person's data;
  that no test mocks the validator; that no item computes a clinical result;
  that an AHV number a test computes in memory, and a GLN written outside
  the corpus, are nobody's.
- **Two passes for two kinds of fault.** health-document is asked only of a
  context health-ch accepts, so a context wrong in both ways is refused for
  each on a different attempt, and a name given to two entries is looked
  for only once every part was read
  ([§6.4](06-runtime-view.md#64-a-referral-becomes-a-ch-orf-document),
  [0009](../decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md)).
- **Not judged by the gate for a Swiss host**: the codes it sends at a
  Composition's type and category, and an AHV number it should accept
  ([§10.3](10-verification.md#103-what-a-conformance-claim-covers)).
- **Not checked in FHIR JSON yet**: a lone surrogate, a string past R4's
  1 MB, a null in an array that lines nothing up, and a uri beyond its
  permissive regex
  ([0004](../decisions/0004-fhir-json-is-written-and-read-exactly-with-primitives-of-its-own.md)).
- **The demo's browser gate runs Chromium, Firefox and WebKit**, WebKit as
  its Linux port, not Safari, and no screen reader; a browser added to
  [`scripts/browsers.mjs`](../../scripts/browsers.mjs) is a leg of the
  `browser` job, a download of the `install` job's, whose page runs in it
  too ([0044](../decisions/0044-the-packed-packages-run-in-the-browsers-and-make-there-the-bytes-they-make-under-node.md)),
  and one the report then expects results in of both. In WebKit
  27.2 as Playwright 1.64.1 built it, the page's console logs an error for
  each select, WebKit refusing a style of its own under the page's policy,
  which is not loosened for it; as Playwright 1.66.0 builds it, which is
  what the gate runs, it logs none; and in WebKit, where a face's woff2 file does not arrive, text
  later typed in that face's range asks for its woff, which says what
  kind of text was typed. Each is a row of the browsers' table, held by
  its check; the second is not fixed: `@fontsource` declares woff2 then
  woff, and faces of the page's own, woff2 alone, or a second load of
  each face that failed, would be a change of their own ([0014](../decisions/0014-the-demos-browser-gate-runs-in-chromium-firefox-and-webkit-and-each-fact-the-browsers-disagree-on-is-named-and-held.md)).
  Nothing it measures is what formancy.ai serves,
  which [`RELEASING.md`](../../RELEASING.md#the-demo-on-formancyai) checks
  by hand after a deploy ([0012](../decisions/0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)).
- **WebKit's leg installs its system libraries through apt**, from the
  runner's mirror, under a step timeout of ten minutes that the comment
  in [`gates.yml`](../../.github/workflows/gates.yml) measures. The
  download grows as the runner image ages, from 114 MB on a new image to
  220 MB on 12 December 2026, and on 11 December a mirror serving 461 kB/s
  failed `main`'s run, under the five minutes the step had then, with
  nothing of the change at fault; a re-run passed. A slow enough mirror
  fails the leg again, and a re-run is the remedy: nothing here caches
  the packages or pins the image's age.
- **The demo's notices miss what Vite folds as text**: a package
  stylesheet a stylesheet @imports, a file under the inline limit, a
  constant copied into its user
  ([formancy.ai-data 0046](https://github.com/sharkysan/formancy.ai-data/blob/main/docs/decisions/0046-a-built-app-carries-the-licence-and-notice-texts-of-everything-it-bundles.md)).
  The page held none on 18 October 2026, and
  [`third-party-notices.test.mjs`](../../scripts/third-party-notices.test.mjs)
  fails the day Vite starts reporting one
  ([0012](../decisions/0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)).
- **What the demo's zone does at the edge** -- a cookie Cloudflare sets,
  a measurement it makes -- no gate sees; a script it injected, the
  page's policy refuses, which the gate watches on one it injects itself
  ([0012](../decisions/0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)).
- **The demo's own source is held by its suite, not by the repository's
  guards that read the packages**: the exactness guard's clock and random
  rule, and the identifiers guard over its build, which no commit holds. A
  search of `apps/demo/src` found no clock, random source or storage on
  18 October 2026, and the build is made from a corpus that holds no valid
  AHV number ([0012](../decisions/0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)).
- **No time budget for the gate**: each run of the `validator` job writes
  its own time, and nothing reads the time or fails on it; the job's
  timeout is the only bound ([§9.3](09-quality-requirements.md#93-budgets)).
  With the Swiss guides loaded, the runs 0009 measured on one machine
  spread widely, unexplained, and no CI runner has been measured with them
  ([0009](../decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md)).

## 11.4 Open, and planned

What the README lists as [not in 0.3.0](../../README.md#not-in-030):
a PDF/A other than Report 0.3.0's PDF/A-2b
([0019](../decisions/0019-a-pdf-a-2b-is-attached-from-a-producer-the-validator-gate-proves-and-whose-own-metadata-says-so.md)), and the MHD provide Bundle and
CH EPR, which wait for H10; of forms of spec version 5 to 7, what no
decision maps yet;
of extraction from a QuestionnaireResponse, all but Observations of one value
([0043](../decisions/0043-the-answers-a-host-says-are-observations-are-taken-out-of-a-completed-response-each-by-its-code-and-in-its-unit.md))
or of a group's components ([0046](../decisions/0046-a-group-the-host-names-with-its-components-is-one-observation.md)); Germany's, the United Kingdom's,
Austria's and HL7 Europe's profiles; file, signature, ranking, matrix and
rich-text items; FHIRPath; of CH ORF the Questionnaire inside the Bundle, a
PDF and the Composition's receivers, contacts and other extensions. Each
comes, when it does, with the record that decides it -- a guide's version,
what a package may import. A package not named in [§5](05-building-blocks.md), or a record linked from no section, fails
[`scripts/architecture.test.mjs`](../../scripts/architecture.test.mjs)
([0010](../decisions/0010-the-architecture-is-documented-in-arc42s-sections-held-to-the-repository-by-a-guard.md));
that the record is linked from the section it changes is review's.

Open for the demo ([0012](../decisions/0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)): formancy.ai's room, with the first formancy
release whose exports name it; the French and Italian words, for a native
reader; the name Cloudflare's dashboard gave the Worker, which must be the
config's; a link from Formancy Report's healthcare pages, which is
Report's change to make; whether formancy.ai/health/ owes a legal notice
or a privacy statement, for visitors in Switzerland, Germany, France and
Italy whose address Cloudflare sees, which is the lawyer's question and
the rightsholder's to decide, the page linking neither and formancy.ai
having neither page on 18 October 2026; and whether `main` should
require the gates' checks and a pull request, which would keep a red
gate from being served, since Cloudflare deploys every push.

Open for the demo since it asks to be indexed
([0018](../decisions/0018-the-demo-asks-to-be-indexed-and-names-formancy-ai-health-as-its-address.md)):
pages of Health's own, as Formancy Report has, which the record did not
take and does not foreclose. formancy.ai's sitemap, open here when the
record was taken, has listed https://formancy.ai/health/ since that
repository's 0241, as read on 11 December 2026; nothing here checks that
it still does. A search engine reads the page in one language, English unless
its renderer asks for another, and one that runs no script reads only its
title and its English description: the page's other languages have no
address of their own.

Open, and the maintainer's to ask ([0009](../decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md)):

- **Numbers to test with.** Whether the ZAS names AHV numbers for software
  vendors to test with. Until it does, the corpus holds none the gate
  should accept. The ordinance's text, AHVV Art. 133, was not read for
  0009.
- **SNOMED CT.** Whether a SNOMED CT constant in this repository needs an
  affiliate licence is eHealth Suisse's question, to be asked before H10,
  as the plan has it. Until it is answered, no package writes one and the
  corpus holds none.
