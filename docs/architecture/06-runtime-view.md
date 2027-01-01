# 6. Runtime view

What a host calls comes first: synchronous calls in its own process, which
read no clock, no random source and no network. Then how what they write is
judged, and how it is released.

## 6.1 A form becomes a Questionnaire

```
host ── toQuestionnaire(form, { base, version, status, languages })
   │
   ├─ the context first: a base, a version, a status, each language a BCP 47 tag
   │  in its canonical case                each wrong ──▶ refused, at its path
   ├─ a spec version the mapping reads?   no ──▶ refused at form.specVersion, the form's
   │                                             only refusal: nothing is known of what
   │                                             such a form means
   ├─ no deeper than a hundred objects    no ──▶ `depth`, at the form, which formancy
   │  and lists?                                 has not read then
   ├─ formancy's own validateSchema       each error ──▶ `invalid`, at its path
   ├─ the context refused?                yes ──▶ no field mapped: options are named
   │                                             under the url the host's base makes
   ▼
mapForm, each field in the model's order
   ├─ one item, its linkId the field's key, its type from one table
   ├─ its rules: visible → enableWhen, where it is a simple comparison of a
   │  top-level field before it, on no page a skip rule passes; skip → its page's
   │  enableWhen, negated; computed → readOnly; any other → refused
   └─ its texts: the default language's, and a translation for each language
      asked for; a text missing in one → `missing`, with that language
   │
   ├─ any refusal ──▶ { ok: false, refusals }: every one found, the context's first,
   │                  each a rule and a path
   ▼
{ ok: true, questionnaire } ── host: writeJson(questionnaire) ──▶ the same bytes for the same form and context
```

[`questionnaire.ts`](../../packages/health-questionnaire/src/questionnaire.ts)
is the order; its test holds the context's refusals beside a version's, and
no field mapped under a refused context.

The Questionnaire's url is the host's base, `/Questionnaire/` and the
form's id, a name that is never fetched; its version is the number formancy
published, with the `integer` version algorithm SDC's sdc-2 asks for beside
one; it claims the SDC Questionnaire profile at its version
([0006](../decisions/0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md)).
A linkId is the field's key because formancy's key is the answer's identity
there, changed only by a declared rename
([formancy.ai 0011](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0011-declared-renames.md)).

## 6.2 A submission becomes a QuestionnaireResponse

```
host ── toQuestionnaireResponse(form, answers, { questionnaire, status, authored, subject, … })
   │
   ├─ the context first, each wrong element refused at its path, a member it does
   │  not name as `unmapped`; the Questionnaire's own refused leaves the form
   │  unmapped, as in 6.1
   ├─ mapForm(form), the same mapping as 6.1 ── refused? ──▶ the context's refusals and
   │                                                         the mapping's
   ▼
walk the Questionnaire's items in their order, reading each field's value by its data path
   │
   ├─ no answer, as formancy's `unanswered` reads it  ──▶ nothing written
   ├─ enabled? read as the validator reads enableWhen, over the answers before it
   │     ├─ on a page a skip rule passes  ──▶ left out: formancy keeps it, and shows it to nobody
   │     └─ hidden by a visible rule      ──▶ refused, `disabled`: formancy clears it there,
   │                                          so a value means two readings disagree
   ├─ the value as its item's answer[x]: a number exactly the double formancy holds,
   │  an option as the Questionnaire's coding, a group's and a row's answers nested
   │     └─ another type, an option not offered, past a bound ──▶ refused
   ├─ a name the form does not have ──▶ `unknown`, at the object that holds it, unnamed
   └─ completed or amended: every enabled required item answered, or `required`
   │
   ▼
{ ok: true, questionnaireResponse }: to the Questionnaire's url|version; the SDC
response profile claimed only with a subject and a versioned Questionnaire; the
host's profiles after it, each once, and alone where SDC's is not
```

Missing, null and suppressed stay distinct: absent and null are no answer;
a skipped page's value is left out; a hidden item's value is refused
([0007](../decisions/0007-a-formancy-submission-is-a-questionnaireresponse-of-the-same-mapping-refused-whole-where-an-answer-cannot-be-one.md)).

### The answers that are observations

```
host ── toObservations(form, answers, the same context, { reference: the response's name })
   │      context.questionnaire.observations: a field's key ─▶ its code, category, unit;
   │      a group's ─▶ its code, category and components, fields inside it by key
   │
   ├─ the definitions: a coding or more, R4's category, UCUM's unit    each wrong ──▶ refused, at its path
   ├─ held to the form: no such field, a group without components, a component
   │                    outside its group, a repeater's field ──▶ `unmapped`
   │                    a number without its unit ──▶ `absent`; a default ──▶ `unmapped`, at the default
   ├─ the response, read as above                 refused ──▶ refused, for the same reasons
   ├─ not completed, or authored on no day ──▶ `unmapped`; no subject ──▶ `absent`; written by a device ──▶ `reference`
   ▼
{ ok: true, observations }: one for each answer of a named field, and one for a named
group of which a person answered a component, in the response's order, with its linkId; the subject, the author and the time the response's
```

The Questionnaire says the same of each item, so a receiver can do it too
([0043](../decisions/0043-the-answers-a-host-says-are-observations-are-taken-out-of-a-completed-response-each-by-its-code-and-in-its-unit.md),
[0046](../decisions/0046-a-group-the-host-names-with-its-components-is-one-observation.md)).

## 6.3 A PDF becomes a document

```
host ── toDocumentReference({ bytes, profile, producer? }, { status, type, subject, date, title, binary? })
   │
   ├─ the PDF and the context read for the members they name   one more ──▶ `unmapped`
   ├─ profile: 'PDF', or 'PDF/A-2b' ── another PDF/A level ──▶ `unproved`; any other name ──▶ `unmapped`
   ├─ for PDF/A-2b, producer: one PROVED_PDF_PRODUCERS names   none ──▶ `absent`; another ──▶ `unproved`
   ├─ bytes: a Uint8Array, copied once; first line a PDF header, last line %%EOF
   ├─ for PDF/A-2b, the copy says <pdfaid:part>2 and <pdfaid:conformance>B,
   │  every one, one at least, read by a linear scan              else `mismatch`
   ├─ size and SHA-1 computed from the copy
   ▼
DocumentReference: application/pdf, the bytes as base64 in the attachment,
or in a Binary the attachment names by urn:uuid

host ── toDocumentBundle({ profile?, identifier, timestamp, composition, entries })
   │
   ├─ every object read for the members it names     one more ──▶ `unmapped`, unnamed
   ├─ every list read at each index                  a hole ──▶ `absent`, at its index
   ├─ each entry's resource written and read back by health-core: a copy
   ├─ every reference resolved to an entry's urn:uuid    else `dangling`, or `reference`
   ├─ every entry reached from the Composition           else `unreferenced`
   ├─ every name given once                               else `duplicate-entry`
   ├─ every attachment's size, hash and media type its bytes',
   │  and its data those of the Binary it names           else `mismatch`
   ▼
Bundle of type document: the host's identifier and timestamp, the timestamp as
meta.lastUpdated too, the Composition first, then the host's entries in its order;
the profiles the host names claimed by the Bundle and the Composition; and the
Composition's narrative, generated, of its title and its sections' titles as
headings, each escaped by xhtmlText
```

Every refusal of both comes at once, at a path from `pdf` or `context`
([0008](../decisions/0008-a-document-is-a-bundle-of-what-it-refers-to-and-a-pdf-its-own-bytes-never-an-unproved-pdf-a.md)).
The DocumentReference is the same for every profile: nothing writes a
profile or a producer into it, and the bytes are not read for an
identification when the producer is refused
([0019](../decisions/0019-a-pdf-a-2b-is-attached-from-a-producer-the-validator-gate-proves-and-whose-own-metadata-says-so.md)).
Holding each attachment to its bytes reads and hashes them again; what that
costs, measured, is in the record. The narrative, the claims and the
refusal of a member no context names are [0009](../decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md)'s.

## 6.4 A referral becomes a CH ORF document

```
host ── toQuestionnaireResponse(form, answers, { …, profiles: [PROFILES.questionnaireResponse] })  (6.2)
host ── toChOrfDocument({ identifier, timestamp, composition, patient, author, serviceRequests, response })
   │
   ├─ health-ch's own reading, every refusal at once:
   │    every object for the members it names           one more ──▶ `unmapped`, unnamed
   │    the Composition's name, and the one category CH ORF requires
   │    the patient, and the author's role, practitioner and organisation, as CH Core
   │    profiles them: a GLN's or an AHV number's form   ──▶ `identifier`
   │                   its check digit                   ──▶ `check-digit`, no digit named
   │                   a host's number under a Swiss system ──▶ `identifier`
   │                   gender unknown, a name without its parts ──▶ refused
   │    each order: the placer's number, R4's status and intent; a hole ──▶ at its index
   │    the answers, copied once by health-core and held as copied:
   │       CH ORF's claim                                else `profile`
   │       the patient its subject; its author and source entries of the document,
   │       of the types CH ORF allows                    else `reference`, `dangling`
   │       the Questionnaire by url|version              else `unversioned`
   │       a member toQuestionnaireResponse does not write ──▶ `unmapped`, unnamed
   ├─ any refusal ──▶ { ok: false, refusals }: health-document is not asked
   ├─ then every entry's name given once                 else `duplicate-entry`
   ▼
health-document's toDocumentBundle (6.3), of the host's Composition values and what
health-ch wrote, claiming CH ORF's document profile, unversioned
   │
   ├─ a refusal of the host's value ──▶ { ok: false, refusals }, at the host's path
   ├─ a refusal of anything health-ch wrote ──▶ thrown, as a bug
   ▼
{ ok: true, bundle }: the Composition, its section coded LOINC 93037-0 with its name;
then the patient, the answers, the orders, the role, the practitioner, the organisation
```

[`document.ts`](../../packages/health-ch/src/document.ts) is the order,
and the order is a cost [0009](../decisions/0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md) states. health-document is asked only of a
context health-ch accepts, so a context wrong in health-ch's way and in the
Composition's is refused for the first, and for the second on the next
attempt; and a name given to two entries is looked for only once every part
was read. health-document stays the one place that decides what a
Composition's values must be: health-ch checking them too was rejected as
a second place, which would drift from the first.

The Questionnaire is not in the Bundle. The response names it by its
versioned canonical, which the host publishes; CH ORF's profile allows the
Bundle without it, and its prose asks for it, which 0009 quotes and names
as a cost. Nothing is sent: CH ORF's Submit Bundle is the host's to
make.

## 6.5 The validator gate judges what the packages wrote

```
pnpm build                                  the corpus is written by the packages as built
node scripts/validator.mjs --java <java>
   │
   ├─ 1. the registers checked                       a wrong one ──▶ nothing runs
   ├─ 2. the Java: as new as the pin asks            older ──▶ nothing runs
   ├─ 3. the JAR, veraPDF's JAR and every package fetched into .fhir-cache/,
   │     each refused unless its SHA-256 is the registered one;
   │     the validator's package cache holds those and no others
   ├─ 4. the corpus made: Questionnaires and responses of the synthetic forms,
   │     documents of the referral letter Report renders, plain and as PDF/A-2b,
   │     each declared so, the CH ORF document of a
   │     synthetic referral, resources built by hand,
   │     and resources broken on purpose, then checked   a wrong one ──▶ the validator
   │     and each written by writeJson                               is not run
   ├─ 5. the validator run once, offline: -tx n/a -txCache n/a -no-http-access,
   │     -locale en-US -jurisdiction uv
   ├─ 6. judged: an error, or a warning warnings.json does not name for it, fails;
   │     a broken resource accepted, or refused for something else, fails;
   │     a package loaded and not registered, or registered and not loaded, fails
   ├─ 7. veraPDF run once, its HTTP and HTTPS proxies a dead port,
   │     --flavour 2b --format json, over each PDF decoded from a Bundle
   │     the corpus declares PDF/A-2b and over the plain letter, the control
   ├─ 8. judged: a declared PDF not the registered letter's bytes, judged
   │     against another profile, failing a rule or passing none, fails;
   │     a control that complies, a run that crashed, skipped a file or
   │     wrote no report, fails
   ▼
test-results/validator.json, with a pdfa section, and the corpus, the outcomes,
the console and veraPDF's report beside it
```

[`scripts/validator.mjs`](../../scripts/validator.mjs) is the runner and
[`scripts/validator/pdfa.mjs`](../../scripts/validator/pdfa.mjs) runs and
judges veraPDF;
[0005](../decisions/0005-a-fhir-resource-is-proved-by-the-hl7-validator-against-pinned-guide-packages.md)
and [0019](../decisions/0019-a-pdf-a-2b-is-attached-from-a-producer-the-validator-gate-proves-and-whose-own-metadata-says-so.md)
say why each step is there.

## 6.6 A release

```
push of a v* tag
   │
   ├─ tag      the tag and the manifests' one version agree
   ├─ npm-identity   beside the gates: npm takes this run's identity for every
   │           published package, or the run is red with each it refuses
   ├─ gates    exactly the jobs CI runs (gates.yml), with no secret; each collects
   │           what it found, and the report job builds the release report and
   │           the release body from all of it, failing the run on its problems
   ├─ check    no workspace installed · the report, this run's, green and whole;
   │           the install job's tarballs, at the version, carrying their
   │           licence, byte for byte the ones the report says the install gate
   │           ran; the body, short enough for GitHub -- all pinned by SHA-256
   ├─ sbom     those tarballs installed by npm outside the checkout, no script
   │           run, and cdxgen over that install: one file, and no job takes
   │           this one's word for it
   ├─ check-sbom   on a runner cdxgen never had: the report and the tarballs as
   │           pinned; the SBOM held to the report's packages and versions, and
   │           to a lockfile npm writes there of the same tarballs, and pinned
   ▼
sign             the SBOM and the report, keyless, each signature pinned
   │
publish          npm, with provenance: the one job whose identity npm takes, and
   │             nothing in it but GitHub's own actions and one script
github-release   the body, the SBOM, the report and their signatures: the one
                 job that may write to the repository
                 each of the three first refuses a file check or check-sbom did
                 not pin, or pinned otherwise, and a report that is not this run's
```

[`.github/workflows/release.yml`](../../.github/workflows/release.yml), and
[`RELEASING.md`](../../RELEASING.md) for the steps a person takes. The report
is [0011](../decisions/0011-a-release-report-is-derived-from-the-run-that-gated-it.md)'s:
every run of the gates ends in one, a pull request's included; so is the
SBOM's making, from what a consumer installs rather than from the
workspace, and [0037](../decisions/0037-the-sbom-is-judged-in-another-job-than-the-one-that-makes-it.md)
gives the making and the judging a job each. A dispatch rehearses everything but `npm-identity`
([0035](../decisions/0035-a-release-publishes-to-npm-by-its-own-identity-and-stores-no-token.md))
and those three ([0036](../decisions/0036-signing-npm-and-the-github-release-are-a-job-each.md)),
which were one job, `publish`, until 0.3.0.
0.1.0 went this way on 19 October 2026, on one commit: a rehearsal, green
in every job it runs, then the tag's run, green in every job, `publish`
among them; and 0.2.0 on 21 December 2026, on one commit too, its tag's
run publishing on its fifth attempt, after npm had refused the token and
then asked the next two set for a one-time password
([RELEASING.md](../../RELEASING.md#secrets)). 0.3.0 went this way on 26
December 2026, on one commit, by npm's trust and the three jobs, its tag's run green
in every job at its first attempt. What a release
reads that only the maintainer can set is RELEASING.md's
[Before the first release](../../RELEASING.md#before-the-first-release).

## 6.7 The demo's browser gate walks the page

```
pnpm --filter @formancy/health-demo test:browser      after the packages are built
   │
   ├─ 1. vite build, first, so the page is React's production build, as deployed
   ├─ 2. the plan: the widths every stylesheet the page wears gives, from 320 px
   │     to a wide screen, each in one of the page's languages      (gate-page.mjs)
   │     and the corpus made in Node by the packages as built
   ├─ 3. vite preview under /health/, with scripts/demo-headers.mjs's headers
   │     for the address it serves at
   ├─ 4. each browser FORMANCY_BROWSERS chooses, Chromium, Firefox and WebKit
   │     unset (WebKit on Linux alone), headless, at the build the installed
   │     Playwright pins, launched by its name, one after the other
   ├─ 5. in it, a pass per width, in a context of its own: settled, then the
   │     head, the skip link, the journey with layout and axe at each state
   │                                                            (gate-journey.mjs)
   │     and what the page asked for and kept, and its policy and console,
   │     but what the browsers' table says the browser does of its own
   │                                           (gate-privacy.mjs, gate-facts.mjs)
   │     against what is planted: a markup sink, a fetch, and the page served
   │     again with an inline script and a /cdn-cgi/ script in its HTML; and
   │     the table's rows, each by its check: a page of one select
   ▼
apps/demo/test-results/browser-<browser>.json, one per browser, written
however the run ends
```

[`browser-test.mjs`](../../apps/demo/scripts/browser-test.mjs) is the
runner, as formancy.ai-report's Studio's is; CI runs it once per browser,
a leg of the `browser` job each, and the release report reads each leg's
file under its browser's key ([0012](../decisions/0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md), [0014](../decisions/0014-the-demos-browser-gate-runs-in-chromium-firefox-and-webkit-and-each-fact-the-browsers-disagree-on-is-named-and-held.md)).

## 6.8 A visit to the demo

```
a visitor opens formancy.ai/health/
   │
   ├─ 1. static files only -- index.html, one script, one stylesheet, the faces --
   │     each with scripts/demo-headers.mjs's headers for formancy.ai/health/;
   │     every face asked for at once; THIRD-PARTY-NOTICES.txt, if its link is followed
   ├─ 2. the build's modules: the corpus's sample, the letter's bytes, the facts
   ├─ 3. formancy's engine from the sample's answers, its capabilities constants
   ├─ 4. made of what is open: the Questionnaire and the response; of the referral
   │     the CH ORF document and the letter's Bundle; of the measurements an
   │     Observation for each answered; each by the package named beside it, and
   │     one verdict over them                              (exports.ts, results.ts)
   │     the Questionnaire read out of its own bytes, in the page's language, a
   │     row for each item                                   (read-out.ts, rows.ts)
   ├─ 5. a row chosen ─▶ the lines of its item in the result beside the list, or
   │     over it where the window has no room beside; of the Observations, the one
   │     its answer is in, or that there is none                       (observed.ts)
   ├─ 6. an answer changed ─▶ engine.subscribe ─▶ the response, and the CH ORF
   │     document or the Observations, made again from engine.value(), and the lines that are new
   │     marked beside the form; or refused, the verdict saying so and leading
   │     to the place
   ├─ 7. an example broken on purpose opened ─▶ the same page over it, saying
   │     what it shows: why it is refused and what to do, the package's own
   │     words folded under that (why.ts, technical.tsx); where the form is
   │     refused, the list is of the form's own fields, and says so
   ├─ 8. a form of the visitor's own opened ─▶ its text read here, bounded in
   │     letters, depth and parts before it is parsed, and
   │     steps 4 to 7 over it, for the Questionnaire and the response alone;
   │     what is said beside it, theirs to change       (own.ts, open-form.tsx)
   ├─ 9. two versions compared ─▶ their Questionnaires read, item by item; a form
   │     opened again, with the last other of its id  (compare.ts, comparing.ts)
   ├─ 10. a language chosen ─▶ a new engine, from the answers the old one held,
   │     and the Questionnaire read out again in that language
   ├─ 11. an item's way pressed ─▶ the control the engine names for its key
   │     scrolled to the middle of the window, and the keyboard on it;
   │     nothing written in the address
   ├─ 12. the bytes shown taken along: from memory, as a Blob's object URL, or
   │     on the clipboard when a person asks; and the program that makes the
   │     Questionnaire, and of the measurements the Observations of the example's
   │     answers, with the form it reads                        (program.ts)
   ▼
closed or reloaded: the answers and the form are gone, and neither was sent
```

Every resource is made by
[`exports.ts`](../../apps/demo/src/exports.ts), which the build runs on
the sample too, holding what it makes to the corpus's entries before the
page is written ([§5](05-building-blocks.md#formancyhealth-demo-private-the-demo)).
One verdict stands over everything, and the result beside the list or the
form, at the lines of the field chosen
([0038](../decisions/0038-the-demo-is-a-workbench-one-verdict-a-list-of-fields-and-the-result-at-the-field-chosen.md),
which supersedes
[0032](../decisions/0032-what-the-answers-make-stands-beside-the-form-and-what-no-answer-changes-under-both.md)).
The read-out reads those bytes and never the form, so it says what the
resource says
([0013](../decisions/0013-the-demo-reads-its-questionnaire-out-from-the-bytes-it-shows-and-renders-no-questionnaire.md)).
Nothing in it stores anything, writes what is typed into the address or
asks the network for anything after the page has settled: the policy
allows no connection, and the browser gate watches each of these. That
nothing in the page's own source reads a clock or a random source is a
search's, not a gate's
([0012](../decisions/0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)).

## 6.9 The README's pictures are taken, and checked

```
node scripts/pictures.mjs [--check]                   after pnpm build
   │
   ├─ 1. scripts/pictures/scenes.json: each scene, its caption, what it quotes
   ├─ 2. apps/demo/scripts/pictures.mjs, in Chromium alone (PICTURES_BROWSER):
   │     the built page served from dist under /health/ with
   │     scripts/demo-headers.mjs's headers, on an origin nothing resolves,
   │     1440 px wide, en-US, past every breakpoint gate-page.mjs reads;
   │     with --check, every font file refused
   ├─ 3. one act per scene, in order, by role and name: a field chosen as the
   │     page opens; the question changed; the question cleared; an example
   │     broken on purpose; the sample again, compared with the draft before it,
   │     and with the letter's document
   ├─ 4. at each, the accessibility text of the page's work read, whole
   │       capture: whole sections clipped, refused if anything else is
   │       drawn in the clip, shot until it settles, encoded as WebP; each
   │       caption held to the new text before anything is written
   │       --check: the text compared with captured.json, each caption
   │       held to it, each picture to its bytes
   ▼
capture: docs/images/readme/<scene>.webp and captured.json, then README.md's
two regions written by scripts/pictures/readme.mjs
--check: apps/demo/test-results/pictures.json, written however it ends
```

CI runs `--check` in the browser job's Chromium leg, after the gate, and
the release report holds what it walked to every scene `scenes.json` gives
the demo; `pnpm test:repo` holds the README's regions, the pictures' bytes
and every caption to the record without a browser
([0016](../decisions/0016-the-readmes-pictures-of-the-demo-are-taken-by-a-script-and-held-to-the-text-they-show.md)).
