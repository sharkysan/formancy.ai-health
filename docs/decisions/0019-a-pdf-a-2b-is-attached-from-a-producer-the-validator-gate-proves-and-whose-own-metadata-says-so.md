# 0019 — Attach a PDF/A-2b only from a producer the validator gate proves with veraPDF, and only when the PDF's own metadata says part 2, conformance B

- **Status:** accepted
- **Date:** 2026-12-12
- **Deciders:** Daniel Bacher
- **Verified by:** the tests of `@formancy/health-document` and
  `@formancy/health-core`, run by their `test:coverage` jobs in CI; the
  validator gate and its job; guards in `pnpm test:repo`; the release
  report; and the install gate. Each was watched failing on
  12 December 2026, on Windows 11 with an Intel i9-10900K, Node 24.21.0
  and Zulu 17.0.4, with its fault planted once and the file put back:
  - **`packages/health-document/src/pdf.test.ts`** -- the declaration,
    case by case, on bytes built in the test: a PDF/A-2b from Report
    0.3.0's Node renderer, its identification as PDFKit writes it,
    attached; no producer refused as `absent` at
    `pdf.producer`; Report's browser entry, another release, a space, a
    capital, `pdfmake` and a number refused as `unproved` there, with the
    bytes left unread; every other PDF/A level `unproved` at
    `pdf.profile`; and the identification, held as the bytes say it --
    the plain render, part 3, conformance A, a lower-case `b`, a space in
    the element, a part alone, a conformance alone, the attribute form,
    a second part that disagrees and an element left open, each refused
    as `mismatch` at `pdf.bytes`, quoting nothing of the bytes, in linear
    time over 10 MB of openings that never close. With the
    identification's check taken out, thirteen cases failed; with the
    producer's, nine.
  - **`packages/health-core/src/refusal.test.ts`** -- the words of
    `unproved`, which name a producer and no longer say only a plain PDF
    is attached, and of `mismatch`, which names the PDF/A part and
    conformance the bytes declare.
  - **`scripts/validator/pdfa.test.mjs`** -- the judge of veraPDF's run:
    a run that crashed, printed what is not JSON, skipped a file, could
    not parse one or ran out of memory; a release other than the
    register's; a PDF declared PDF/A-2b that is not the registered
    letter's bytes, judged as another flavour, not compliant, or compliant
    with no rule passed; and a control that complies or is not the plain
    letter, each refused. The last but one failed with its check taken
    out; the others were written before the judge and failed until it
    was. And
    the guard *the producers health-document admits are the ones this
    gate proves*, which failed with Report's browser entry added to the
    producers, with health-corpus's Report manifest moved to 0.2.0, and
    with the gate's flavours emptied.
  - **The validator gate**, `node scripts/validator.mjs` in the
    `validator` job. Run locally, it failed with the control's bytes made
    the PDF/A-2b letter's -- veraPDF exited 0, the control was not the
    plain letter and complied -- and with the plain letter's documents
    declared PDF/A-2b, each named as not the PDF/A-2b letter and not
    compliant, failing 6.2.4.3-2 and 6.6.2.1-1.
  - **`scripts/validator/registers.test.mjs`** -- `docs/release/verapdf.json`
    whole, its licence admitted for org.verapdf.apps:cli 1.30.3 alone and
    refused for another entry or release (it failed with the admission
    taken out), and, in the validator job, the JAR run being the
    register's bytes.
  - **`scripts/validator/corpus.test.mjs`** -- a document of each
    placement, the attachment and a Binary, for every profile
    health-document proves a producer of. It failed with the Binary's
    document taken out of the corpus.
  - **`scripts/release-report/report.test.mjs`** -- a run fails when its
    validator gate recorded no veraPDF run, ran another veraPDF, ran it
    without the dead proxies, left a resource declared PDF/A without a
    PDF judged from it, forced another flavour on veraPDF's command line,
    had veraPDF report judging a file against another profile, found one
    not compliant or passed no rule of it, or had no control or one that
    complied. Each is what the gate measured, never a value it computed
    from the declaration. With the whole check not called, every case
    failed; with the flavour's, the profile's or the rules' check alone
    taken out, its case failed. `scripts/release-report/gates.test.mjs`
    holds G4's evidence.
  - Beside them, health-corpus's `pdf.test.ts` and `documents.test.ts`
    hold the letter Report renders with `pdfa: '2b'`, declared PDF/A-2b
    and attached in the attachment and in a Binary; they were written
    with it, and not watched failing apart from it.
  - **The install gate**, `pnpm test:e2e:install`: its consumer,
    `scripts/install-fixture/consume.ts`, attaches a PDF/A-2b from
    `PROVED_PDF_PRODUCERS` and refuses one without a producer, the plain
    PDF declared PDF/A-2b, and a PDF/A-1b, each by health-core's Refusal,
    on the packed tarballs; it failed with health-document's producers
    emptied. The guide's program, which the same gate runs, renders the
    letter as PDF/A-2b and attaches it.

  Nothing here proves that a PDF/A-2b of a host's own template conforms,
  that the identification found is the one the catalog's `/Metadata`
  names, or that a receiver archives what it is sent: veraPDF judges the
  corpus's letter, and the rest is said below.

## Context

[0008](0008-a-document-is-a-bundle-of-what-it-refers-to-and-a-pdf-its-own-bytes-never-an-unproved-pdf-a.md)
refused every PDF/A declaration as `unproved`, since no gate here proved
that a producer writes one, and said that what H09 brings is "veraPDF, in
a gate, not in a package". The plan names PDF/A the main technical risk
(plan, section 14): the Swiss EPD asks for PDF/A-1 or -2, and the German
ePA for PDF/A, by one vendor's account PDF/A-1b. H10, the CH EPR MHD
document, and H13, the ePA document, wait for it.

Formancy Report 0.3.0, released on 23 November 2026, renders PDF/A-2b
when `renderPdf` is given `pdfa: '2b'`, and no other level: any other
value is a `RangeError`
([formancy.ai-report 0057](https://github.com/sharkysan/formancy.ai-report/blob/main/docs/decisions/0057-a-report-that-is-no-e-invoice-is-drawn-as-a-pdf-a-2b-where-the-host-asks-for-one.md)).
Report proves it with veraPDF on its own starters, in its own CI. That
proves Report's starters, not the letter this repository's corpus renders,
and not the bytes health-document carries in a Bundle.

Measured on 12 December 2026, on Windows 11 with an Intel i9-10900K,
Node 24.21.0 and Zulu 17.0.4, with health-corpus on Report 0.3.0:

- **The letter.** The plain render is 18,938 bytes, the same bytes
  Report 0.1.0 drew. The PDF/A-2b render is 23,183 bytes. Each is the
  same in two processes.
- **What the PDF/A-2b says of itself.** One `<pdfaid:part>2</pdfaid:part>`
  and one `<pdfaid:conformance>B</pdfaid:conformance>`, in the element
  form, in a metadata stream with no filter, as PDFKit 0.19.1 writes it
  (`metadataRef.compress = false`). The plain render has no identification
  and no `/Metadata`. Both name `pdfmake` as their Producer, pdfmake
  0.3.11's default: neither Report nor a version.
- **veraPDF 1.30.3**, the command-line JAR Maven Central serves, 16,057,132
  bytes, its SHA-256 the one Maven Central's `.sha256` gives and
  formancy.ai-report's register holds; its classes are Java 8's; its
  licence, read from its POM and its parent's, GPL-3.0-or-later or
  MPL-2.0. Run with `--flavour 2b --format json` on both renders, it found
  the PDF/A-2b compliant, 144 rules passed and none failed, and the plain
  render not, failing 6.2.4.3-2 and 6.6.2.1-1, in 2.47 to 2.65 seconds for
  the two. GitHub's advisory database, read the same day, gives five
  advisories of 29 July 2026 against veraPDF 1.30.1 and before,
  CVE-2026-54078 to CVE-2026-54082, each fixed in 1.30.2.
- **Offline.** veraPDF has no option that turns its network off: the
  103 lines of 1.30.3's `--help` name none, its one address the wiki of
  validation profiles it links in a report. With
  the HTTP and HTTPS proxies pointed at port 9 of 127.0.0.1, where
  nothing listens, and the system's proxies ignored, three runs over the
  gate's three files gave the verdicts, the exit code and the empty error
  stream that three runs without those options gave, in 2.58 to 2.81
  seconds against 2.65 to 2.90. The options reach Java's own HTTP and
  HTTPS clients; a raw socket, SOCKS, FTP or a host Java's
  `http.nonProxyHosts` exempts they do not.

## Decision

**A PDF/A-2b is attached only from a producer the gate proves, and only
when it says so itself.** `@formancy/health-document`'s `Pdf` gains
`producer`, the import specifier the host rendered through and that
package's exact version, compared exactly. `PROVED_PDF_PRODUCERS` holds,
for each PDF/A profile proved, the producers proved:
`{ 'PDF/A-2b': ['@formancy/report-render-pdf@0.3.0'] }`, Report's Node
entry alone. It and `PROVED_PDF_PROFILES`, now `['PDF', 'PDF/A-2b']`, are
derived from one table of the package's, which also holds the part and
conformance each profile's bytes must declare, so the list and the
identification cannot drift apart. In order:

| Declared | Refused |
| --- | --- |
| no profile | `absent` at `pdf.profile` |
| a name that is no profile | `unmapped` at `pdf.profile` |
| a PDF/A level no producer is proved for, every one but 2b | `unproved` at `pdf.profile` |
| PDF/A-2b with no producer | `absent` at `pdf.producer` |
| PDF/A-2b from a producer not in the list, or not a string | `unproved` at `pdf.producer` |
| PDF/A-2b, the bytes a PDF, whose identification is not part 2, conformance B | `mismatch` at `pdf.bytes` |

The identification is a linear scan of the copy the package already
takes, one pass for each element, with no regular expression and no
decoding: every `<pdfaid:part>` must read exactly `2` and every
`<pdfaid:conformance>` exactly `B`, closed at once, and one of each at
least. The attribute form is not read: no proved producer writes it, and
a producer that does is admitted by the change that proves it. The
refusals are said at once, as before, but for the one the next paragraph
gives, and none quotes the bytes. The
resource written is the same for every profile: `application/pdf`, the
size, the SHA-1, the bytes in the attachment or a Binary. Nothing writes
a profile or a producer into a resource.

Two calls of mine. A plain PDF's `producer` is not read: it decides
nothing there, and TypeScript holds it to a string. And the bytes are not
read for an identification when the producer is refused, since the
declaration fails anyway: a host that named no producer and rendered
without `pdfa: '2b'` learns of the second only once it has named the
first.

**veraPDF judges the corpus's PDF/A in the validator gate.**
`scripts/validator/pdfa.mjs` is its runner, its reader and its judge, and
`scripts/validator.mjs` runs it in the `validator` job after the FHIR
verdict, on the same Java, from the same cache, fetched by the same
hash-checked download: veraPDF 1.30.3, registered in
`docs/release/verapdf.json` with its size, hash, Java, licence and a floor
of 1.30.2 naming the five advisories. It runs with its HTTP and HTTPS
proxies dead and `--flavour 2b` forced, never detected, so a PDF/A of another part is
judged as the 2b it was declared. It judges the bytes decoded, by
health-core's base64Binary, from every Bundle the corpus declares PDF/A,
in the attachment and in a Binary, not the render; each must be the
registered PDF/A-2b letter's bytes and compliant, a rule passed and none
failed. The
plain letter is judged beside them as PDF/A-2b and must fail, or the gate
fails: a veraPDF that passes everything proves nothing. A run that
crashed, wrote what is not its report, skipped or could not parse a file,
fails the gate, naming veraPDF. The results file gains a `pdfa` section
-- the release run, the hash measured, the options, the flavour read from
the command line, and for each file the profile veraPDF reported judging
it against, its verdict, the rules it passed and those it failed, the
time -- and the release report reads it and fails a run that did not
judge every PDF the corpus declares PDF/A-2b, judged it otherwise, or ran
another veraPDF. The runner, its reading of veraPDF's report and its
judgement are written here: formancy.ai-report's own veraPDF gate,
`scripts/e-invoice/verapdf.mjs` and `java.mjs` (formancy.ai-report 0031,
0057), was read first, and the Java options are the same system
properties its `java.mjs` sets, measured again here.

**The corpus renders the letter twice.** health-corpus renders it plain
and as PDF/A-2b, `docs/release/letter.json` registers both by size and
SHA-256, and the corpus holds two more documents, the PDF/A-2b letter
declared so with health-corpus's own Report as producer, in the attachment
and in a Binary. A test holds the producers health-document admits to
`@formancy/report-render-pdf` at health-corpus's exact version, and every
profile admitted to one the gate judges; another holds a document of each
placement in the corpus for every profile admitted.

**veraPDF's licence is admitted for the gate alone.** GPL-3.0-or-later or
MPL-2.0 is a licence the dependency policy refuses. The JAR is fetched in
CI and run on the corpus; no package carries it, and nothing of it reaches
a host. It is admitted for org.verapdf.apps:cli 1.30.3, by this record, as
[0009](0009-a-ch-orf-document-is-the-hosts-referral-in-ch-core-and-ch-orf-the-questionnaire-by-canonical-and-swiss-identifiers-checked-here.md)
admitted IHE's CC-BY-4.0 package and formancy.ai-report 0031 admitted
veraPDF there; another release is refused until its licence is read
again.

**The demo attaches the PDF/A-2b.** Its letter is the PDF/A-2b render,
declared so with Report's producer. Its on-purpose case is now the fault
the identification catches: the plain letter declared PDF/A-2b by the
same producer, refused as `mismatch` at `pdf.bytes`.

## Consequences

What this buys: a host that renders with Report 0.3.0's Node entry and
`pdfa: '2b'` can attach that PDF declared PDF/A-2b, the step H10 and H13
need; the declaration is backed by veraPDF's verdict on the same renderer's
bytes as health-document carries them; and the realistic mistake, a
render made without `pdfa: '2b'` and declared PDF/A-2b anyway, is refused
rather than sent to an archive as one.

What it costs:

- **Report 0.3.0's Node entry, and PDF/A-2b, alone.** A host rendering in
  a browser cannot declare PDF/A-2b: Report holds its browser entry's
  objects equal to its Node entry's, but nothing here has judged the
  browser's bytes. Nor can a host declare PDF/A-1b, which the ePA may
  ask for by one vendor's account: Report does not draw it.
- **One Report version per Health version.** The guard holds the list to
  health-corpus's one Report version, so a Health release that moves the
  corpus to a new Report stops admitting a PDF/A-2b from the one a host
  runs; the host upgrades Report with Health, and the CHANGELOG says so
  each time. A Report release a host wants waits for a Health release.
  Keeping old versions admitted would mean rendering and judging the
  letter with each, several Reports installed side by side; no customer
  has asked for that.
- **The scan proves identification, not conformance.** It reads what the
  bytes say of themselves, anywhere in them: not that the identification
  found is the one the catalog's `/Metadata` names, and not that the PDF
  conforms. A forged identification passes, and the claim is the host's.
  It costs little: on the 23,183-byte letter, attaching it declared
  PDF/A-2b took 2.31 ms against 2.02 ms declared plain, and on a
  synthetic 10 MiB PDF identified at its end 1,326 ms against 1,302 ms,
  the SHA-1 and the base64 taking the rest (median of twenty, built
  package, on the machine above).
- **veraPDF judges the corpus's letter, not a template.** That Report
  draws this letter as PDF/A-2b shows the renderer can; it does not show
  that a host's template, its fonts, images or colours, conforms, as
  formancy.ai-report 0057 says of its own starters. A host that needs
  that runs a validator on its own output.
- **A licence the policy refuses runs in CI.** The admission is for one
  release and the gate alone; reading the licence again is part of every
  move of the register.
- **The validator job grows by veraPDF's run**: 2.5 to 2.9 seconds over
  its three files locally, measured above, and 1.7 seconds in this
  record's CI run 49006071568, on GitHub's ubuntu26 image 20261129.15.1
  with Temurin 17.0.21, where the FHIR validator took 21.2 seconds and
  the PDF/A-2b letter rendered to the bytes registered on Windows.
- **The demo's page grows.** It carries the PDF/A-2b letter, and the plain
  one for its case: measured with Vite 8.3.4, the page's chunk went from
  767.11 kB to 799.11 kB, 30.9 kB of it the PDF/A-2b's base64, and its
  warning limit from 770 to 804 kB.
- **A new refusal for every host that declared PDF/A.** None could attach
  one before, so none is broken; a host that names a producer for a plain
  PDF is not refused for it.

What it forecloses: a PDF/A declaration on the host's word alone, and a
producer admitted by a version range. Neither comes back without a
record.

## Alternatives considered

- **The host's word** -- `PDF/A-2b` among the profiles, no producer.
  Rejected: a plain PDF, or any word processor's export, declared
  PDF/A-2b would be attached as one, which 0008 forecloses.
- **The producer alone**, checked against the list. Rejected: a Report
  0.3.0 render made without `pdfa: '2b'` and declared PDF/A-2b passes,
  and the mistake reaches an archive as a PDF/A claim. The identification
  catches it.
- **A PDF parser in the package**, to read the catalog's `/Metadata`
  rather than scan the bytes. Rejected: parsing untrusted PDFs is a
  library's attack surface this package does not need (0008), and a
  parser would still prove identification, not conformance, which only a
  validator shows.
- **veraPDF in a package**, or run by a host. Rejected: a Java runtime in
  a library, under a licence the policy refuses, for a verdict the gate
  can give once on the renderer's bytes.
- **The producer read from the bytes.** Rejected: the bytes name
  `pdfmake`, neither Report nor a version.
- **Report's browser entry admitted beside its Node entry.** Not taken:
  its streams come from another deflate, and nothing here judged its
  bytes. A gate that renders in a browser and judges the result admits it
  by one entry in the table.
- **A version range for the producer.** Rejected: a claim about releases
  nothing here rendered or judged.
- **veraPDF detecting the flavour.** Rejected: it would judge a PDF/A-3b
  as a PDF/A-3b and pass it, where the declaration said 2b.
- **A job of its own for veraPDF.** Rejected: the `validator` job already
  builds the corpus, holds the Java and uploads its results, and the PDFs
  are part of what the packages write; a new job would need its setup,
  collect step and reader for one tool.
- **The control held to its two failed rules.** Not taken: the gate holds
  it to failing, not to veraPDF's rule numbering, which a release may
  change; the report shows the rules it failed.

## Older records

None is superseded; each is extended, its Status line naming this record,
and each was read again and stamped
(`node scripts/release-report/limitations.mjs --stamp NNNN`):

- [0005](0005-a-fhir-resource-is-proved-by-the-hl7-validator-against-pinned-guide-packages.md)'s
  gate runs veraPDF on the PDFs its corpus declares PDF/A, from a register
  of its own, and admits veraPDF's licence for that register alone.
- [0008](0008-a-document-is-a-bundle-of-what-it-refers-to-and-a-pdf-its-own-bytes-never-an-unproved-pdf-a.md)'s
  refusal of every PDF/A is narrowed: a PDF/A-2b from a proved producer,
  identifying itself so, is attached, and `PROVED_PDF_PROFILES` is no
  longer `['PDF']`. Every other PDF/A is refused as before, and a plain
  PDF is checked as before.
- [0011](0011-a-release-report-is-derived-from-the-run-that-gated-it.md)'s
  report reads veraPDF's run from the validator gate's results and fails
  a run that did not judge every PDF the corpus declares PDF/A.
- [0012](0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)'s
  page attaches the PDF/A-2b letter, and its case of an unproved PDF/A
  declaration is now a plain letter declared PDF/A-2b.
