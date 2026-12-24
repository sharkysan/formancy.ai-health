# 0020 — Move the packages, the demo and the lint rules to formancy 0.15.0 throughout, at exact versions, and refuse a form of spec version 5, 6 or 7, which that release reads, whole at its version until a decision maps what they add

- **Status:** accepted; its refusal of a form of spec version 5, 6 or 7 whole superseded, the form read and what each version adds refused by name or not carried, by [0022](0022-a-form-of-spec-version-5-to-7-is-read-refusing-by-name-what-they-add-that-a-person-reads-or-answers-and-carrying-no-presentation.md); formancy at 0.17.0, which reads the same seven spec versions, by [0042](0042-formancy-0-17-0-throughout-and-the-demo-stands-in-the-light-room.md)
- **Date:** 2026-12-20
- **Deciders:** Daniel Bacher
- **Verified by:** every package's suite, the demo's suite and its browser
  gate, `pnpm test:repo` and the pictures' check, on 20 December 2026.
  Each case below was watched failing first, its fault planted once and
  the file put back, its SHA-256 compared before and after:
  - **`packages/health-questionnaire/src/questionnaire.test.ts`**, in the
    `test` job -- every spec version the `@formancy/spec` it reads reads
    is mapped or refused by name, the four `SPEC_VERSIONS_MAPPED` holds and
    the three this record refuses, and a form of each of 5, 6 and 7 is
    refused at `form.specVersion` and nothing else of it is read. The
    first failed with `'7'` dropped from the refused ("expected [ '1',
    '2', '3', '4', '5', '6' ] to deeply equal [ '1', '2', '3', '4', '5',
    '6', '7' ]"); the second with `'5'` added to the mapped, when the form
    was read past its version and refused at `form.model.fields[0].type`
    instead.
  - **`apps/demo/src/engine.test.ts`**, in the `test` job -- the field
    types formancy's React renderer draws as a control of the id its
    engine mints that takes the keyboard, measured on the DOM it draws, are
    those `DRAWN` names, a file and a signature among them since 0.15.0.
    Failed on both before `DRAWN` named them.
  - **`apps/demo/src/journey.test.tsx`**, in the same suite -- in Italian,
    which formancy ships no words for, the page draws none of the English
    words formancy's renderer would fall back on, in each state a visitor
    reaches: as it opens, a required answer cleared and submitted, and a
    text past its length and a date before its earliest submitted; and in
    English the same states draw each of those words, so the Italian case
    cannot pass on a state that draws none. Failed with six English words
    on the Italian page before `src/words/it.ts` gave them; and the
    refusal's status is the only status that speaks, among the silent
    ones 0.15.0's renderer keeps in the form, which failed on the
    renderer's own regions before it read only those that say something.
  - **The browser gate**, `apps/demo/scripts/browser-test.mjs`, with the
    same rule for the refusal's status in `gate-journey.mjs`, which failed
    in its first run on 0.15.0 when Playwright's strict mode found the
    renderer's regions beside the page's. With
    [0021](0021-the-demos-browser-gate-decides-a-selects-text-behind-its-drawn-arrow-by-formancy-ai-data-0178s-rule.md)'s
    rule, it held every check, 666 in its 8 passes, in Chromium
    156.0.8078.4 and Firefox 157.0 on Windows 11 under Node 24.21.0;
    WebKit is CI's.
  - **The corpus, byte for byte.** The 52 entries the validator gate
    judges, 17 accepted and 35 broken on purpose, made by the packages as
    built on `main` with formancy 0.6.0 and on this change with 0.15.0,
    had the same SHA-256 each. The validator gate is CI's.
  - **`scripts/compatibility.test.mjs`**, **`scripts/getting-started.test.mjs`**
    and **`scripts/pictures/readme.test.mjs`**, in `pnpm test:repo` --
    the README's table and the guide's install line name `@formancy/spec`
    0.15.0, and the README's pictures are the ones retaken; each failed
    until it did. `node scripts/pictures.mjs --check` found the form's
    picture saying renderer 0.6.0 and drawing no count, and the refusal
    on purpose saying version 5, and the two retaken pictures were looked
    at.
  - **`apps/demo/src/upstream.test.ts`**, in the demo's suite -- one copy
    of each formancy package among what the page's dependencies bring, as
    [0015](0015-the-demo-wears-formancy-ais-room-imported-from-formancy-0-6-0-and-the-packages-read-forms-through-the-same-release.md)
    decided; it passed unchanged.

  **Not mechanically enforced, and said:** what formancy 0.15.0's engine
  does with the behaviours the mapping rests on, measured below by
  scripts run once on 20 December 2026 against 0.6.0 and 0.15.0 and kept
  nowhere, as 0015 measured 0.6.0's: health-questionnaire depends on no
  engine, and no test here runs one against the mapping.

## Context

- **formancy 0.15.0**, released on 18 December 2026, on npm with
  provenance and a signed SBOM, is formancy's latest. Its
  `@formancy/spec` reads spec versions 1 to 7
  and its admin writes 7 into every form it makes; its field types are
  0.6.0's twenty, and a form's title is still a plain string.
  health-questionnaire maps versions 1 to 4, which is every version
  0.6.0 read; 5 to 7 add properties and rules no decision here has
  mapped.
- **What 0.15.0's engine changed**, measured against 0.6.0 on 20 December
  2026, both with `@marcbachmann/cel-js` 8.0.0:
  - a computed field whose input changes while a visible rule hides it,
    or its group, is no longer filled; 0.6.0 filled it;
  - a value set while a visible rule hides its field is removed; 0.6.0
    kept it;
  - a page a skip rule walks past keeps what was typed in `value()`, as
    before, and 0.15.0's new `submission()` leaves it out;
  - `42` in a text field, `'abc'` and `''` in a number field, `'yes'` in a
    checkbox and `7` in a hidden field, which 0.6.0 validated, are refused
    as `type`; a value under a static text is no longer held.

  What it still does: a repeater is topped up to its minimum with empty
  rows, which a required one counts, and a hidden one is not; `2.0000001`
  and `3e9` validate on a step of one, and `2026-02-30` in a date field;
  CEL's comparisons -- `w == 0.30000000000000001` for 0.3, `w == '  '`,
  an unanswered field against a literal, a comparison that errors showing
  its target -- and a skip rule that errors skipping nothing are 0.6.0's;
  a value handed in for a computed field is replaced by its rule's, a
  repeater past its `maxItems` and a required answer left empty are
  refused, a group a visible rule hides loses its values, and
  `engineRefusal` still refuses a field keyed `if`. None of it changes
  what health-questionnaire writes, which checks every answer itself
  ([0007](0007-a-formancy-submission-is-a-questionnaireresponse-of-the-same-mapping-refused-whole-where-an-answer-cannot-be-one.md));
  its comments and README said 0.6.0's behaviour as the engine's, and say
  each release's now.
- **What 0.15.0's React renderer draws** that 0.6.0's did not: a count of
  characters under a field with a length, said in sentences of a plural
  form each; regions with `role="status"`, kept silent until they speak;
  errors in sentences, where 0.6.0 drew a code such as `required`; and a
  file's and a signature's control with the id its engine mints, which
  takes the keyboard. It ships German, French and English words, and no
  Italian, as 0.5.0 and 0.6.0 shipped none.
- **Blueprint draws a select's arrow** as two gradients since 0.14.0,
  which axe cannot see past: what that did to the demo's browser gate is
  0021's.
- **Formancy Report 0.3.0** still depends on `@formancy/spec` 0.12.0
  exactly, through `@formancy/report-spec`, to hash its own definitions.
- pnpm installs nothing released less than a day ago. 0.15.0 had waited
  its day by the time this was taken; 0.6.0 had been excused by name
  (0015).

## Decision

- **formancy 0.15.0 throughout, exact.** health-questionnaire depends on
  `@formancy/spec` 0.15.0, health-ch's tests on it, the demo on
  `@formancy/core`, `@formancy/react`, `@formancy/spec` and
  `@formancy/themes` 0.15.0, and the root on `@formancy/code-style`
  0.15.0; `pnpm-workspace.yaml` excuses no release from the minimum
  release age. The page still bundles one `@formancy/spec`.
- **Spec versions 5 to 7 refused whole, at `form.specVersion`**, as any
  version the mapping does not read is
  ([0006](0006-a-formancy-form-is-an-sdc-questionnaire-refused-whole-where-it-cannot-be-one.md)),
  until a decision maps what each adds. `questionnaire.test.ts` names
  each version the spec reads as mapped or refused, so the next release
  that reads another fails the suite until somebody says which it is.
- **The mapping does not move.** A computed field under a visible rule
  stays refused, though 0.15.0 no longer computes one while it is
  hidden, which a decision can now map; a skip rule's page, a value under
  a static text and every check of an answer stay as 0006 and 0007 decided.
- **The demo draws in Italian every word 0.15.0's renderer draws** in the
  states a visitor reaches -- the submit word and the required hint as
  before, and now the counts and the errors of those states -- in
  `src/words/it.ts`. Its read-out leads to a file's and a signature's
  field, which the demo's form has none of; its refusal's status is the
  only one that speaks; its case refused on purpose is a form of version
  8, which no formancy release reads; and its warning limit is 927 kB.

## Consequences

**What it buys.**
- The packages read forms through formancy's latest release, and the
  demo draws its form with it.
- A form of version 5, 6 or 7 is refused at its version and named so,
  rather than read by a mapping that was decided for 4; and the next
  version a release reads is a decision before it is a form.
- Nothing a package writes changed: the corpus is byte for byte what it
  was.

**What it costs.**
- **A form formancy's admin makes today is refused whole.** It writes
  version 7 into every form, so Health exports only a form written for
  version 4 or before, until the next decision maps 5 to 7. 0.1.0
  refuses such a form the same way, since it maps the same four, and
  this is where it is said.
- **The page's weight**, in the build of 20 December 2026 (Vite 8.3.4):
  one chunk of 922.39 kB minified, 263.19 kB gzipped, 123.28 kB and
  31.95 kB gzipped more than `main`'s 799.11 kB that day, read from both
  builds' source maps -- `@formancy/spec` 269.5 kB, 74.6 kB more, and
  formancy's renderer, engine and expressions 155.2 kB, 47.2 kB more;
  the Italian words 0.5 kB. The stylesheet is 96.80 kB, 13.60 kB
  gzipped, and the notices file 83.53 kB. `apps/demo/vite.config.ts`
  states the same, and its warning limit moves to 927 kB.
- **More Italian of the page's own.** The counts and errors are
  translations of formancy's English that no native reader has read,
  as the page's other Italian is
  ([0012](0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md));
  a word 0.15.0's renderer draws in a state the journey does not reach --
  a minimum, a pattern, a bound -- falls back to English in Italian.
- **Two copies of `@formancy/spec` where Report 0.3.0 is installed**,
  0.15.0 beside Report's 0.12.0, as 0015 said of 0.6.0; Report names
  none of the spec's types, so nothing passes between them.
- **The engine's behaviour is measured once, by hand.** A release that
  changes what the mapping rests on is found by whoever reads its
  changelog and measures it again, as this one was.
- **Measured after 0.1.0.** `main` holds no release; the next one runs
  every gate on it.

**What it forecloses.** A form of spec version 5 to 7 read as if it were
4, and a release taken by the packages and not the demo, or the other
way round.

## Alternatives considered

- **Mapping 5 to 7 in the same change.** Rejected: each version adds
  properties and rules whose mapping is a decision of its own, with its
  own refusals and corpus forms; this change moves a version and writes
  nothing new, which its byte-identical corpus shows, and a reviewer can
  read it as that.
- **Reading 5 to 7 as 4**, their new properties set aside. Rejected: what
  a form says that the Questionnaire does not would be dropped silently,
  which this repository never does.
- **Staying on 0.6.0** until 5 to 7 are mapped. Rejected: the packages
  and the page would hold a release two months behind formancy's admin,
  whose forms would be refused all the same, and the mapping's decision
  would then also be the version's.
- **Each of formancy's words left in English in Italian.** Rejected: the
  page draws every word in its language, as 0012 decided, and the suite
  holds it in the states a visitor reaches.

## Older records

None is superseded. Each was read again and stamped
(`node scripts/release-report/limitations.mjs --stamp NNNN`), its Status
line naming this record.

- [0012](0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)
  still decides the page; its renderer, engine and spec are 0.15.0's, its
  Italian words those 0.15.0 draws, and its weight this record's.
- [0013](0013-the-demo-reads-its-questionnaire-out-from-the-bytes-it-shows-and-renders-no-questionnaire.md)
  still decides the read-out; "a renderer release that changes which do
  fails `engine.test.ts`, and the way follows" happened as it said: a
  file's and a signature's way lead to their field, and its line in
  `docs/release/limitations.json` names no file or signature.
- [0015](0015-the-demo-wears-formancy-ais-room-imported-from-formancy-0-6-0-and-the-packages-read-forms-through-the-same-release.md)
  still decides the room and the one copy of the spec in the page; its
  release is 0.15.0 throughout, and its exclusions from the release age
  are gone.
