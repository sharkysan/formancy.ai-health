# 0039 — Let a visitor open a form of their own in the demo, read in the page alone, bounded, judged by the packages and kept nowhere

- **Status:** accepted; the parts of a form bounded beside its letters and its fields, and what is said beside a form kept when it is opened again, compared with the version before it, by [0040](0040-the-demo-compares-two-versions-of-a-form-as-the-questionnaires-made-of-them.md); its fields said to be observations by the visitor, and the response then of a made-up patient, by [0048](0048-a-visitor-says-which-fields-of-their-own-form-are-observations-at-the-field-and-the-package-judges-it-before-the-dialog-closes.md)
- **Date:** 2026-12-24
- **Deciders:** Daniel Bacher
- **Verified by:** the demo's suite and its browser gate, which CI runs on
  every pull request:
  - **`apps/demo/src/own.test.ts`** -- a text is read as a form, or is said
    to be too long, no JSON or no form; what the page says of a form at
    first; a response in progress while a required answer is missing and
    complete once none is, naming nobody and claiming no profile; a file
    named by the form's id, or by none that is no name for a file; and a
    form broken in any way read for what of it can be read, and refused
    by the package without a throw.
  - **`own-journey.test.tsx`**, with axe -- a form pasted, chosen as a file
    and let go on the page; what is no form said to be none, the page behind
    as it was; a form refused at its field, and one formancy's engine does
    not run said not to be drawn; what is said beside it changed, refused
    and led back to, the answers kept; and the form still there after an
    example.
  - **`apps/demo/scripts/gate-own.mjs`**, in every pass -- the dialog keeps
    the keyboard and gives it back; a form chosen as a file becomes the
    Questionnaire the package makes of it in Node, byte for byte; one let go
    on the page is opened and not gone to; and, since the checks of the
    page's requests, storage, address and policy come after it, none of that
    asks for anything or keeps anything.

  Watched failing on 24 December 2026: 20 faults planted in the page one
  at a time, each file put back and its SHA-256 compared -- either bound
  taken away, any object taken for a form, the default language asked
  for as a translation, an id with a slash in a file's name, every
  refusal of an answer taken for a missing one, the missing ones not
  counted, two rows of one name, the visitor's details placed at the
  referral's, the engine's throw let through, the form forgotten for an
  example, a CH ORF document offered, dragged text taken for a file, the
  page left covered after a file is let go, an old complaint shown
  again, the search blind to accents and case, the missing language
  unnamed, the keyboard left where the dialog was, and the way back to
  the details gone. One survived, the renderer's own failure kept for
  the next form, and was given a case. A review with fresh eyes, before
  it was merged, found nine defects neither the suite nor the gate had
  asked about, and CI's gate a tenth: a key with a space in it, or a
  title in several languages, stopped the whole page, since formancy's
  engine starts over a form its validator refuses and throws later; a
  search kept from one form hid the fields of the next; a form's
  defaults were not applied, so answers were counted as missing that no
  application would miss; the bound on letters did not bound the time; a
  file still being read took the place of what its reader had gone on
  to; the way back from a dialog could lead nowhere; a name with a
  bracket in it could hang the page; and a dialog opened again at once
  was closed by what the browser said of the one before. Each has a case
  now, and each mending, taken back, fails its case.

  **Not mechanically enforced:** that the words of a refusal help whoever
  reads them, and how the window looks while a file is held over it.

## Context

[0038](0038-the-demo-is-a-workbench-one-verdict-a-list-of-fields-and-the-result-at-the-field-chosen.md)
made the demo a page to work in, for a developer at a software vendor. What
that developer has is a form of their own, and the first question is whether
it becomes a Questionnaire, and if not, where it does not and why. The page
opened the corpus's referral and five ways of breaking it, and nothing else:
to ask the question of their own form, a developer had to install the
packages and write the call.

[0012](0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)
had the page read nothing a visitor brings but what they type into one form.
A file is another matter: it may be anything, and as large as anything.

## Decision

- **A form is opened three ways:** a file chosen, its JSON pasted, or a file
  let go anywhere on the page. It is read by the page's script in the
  browser. The policy is 0012's, unchanged: no connection, so there is
  nowhere to send it.
- **It is kept nowhere.** Not in storage, not in the address. The dialog says
  so before it is opened, and the page that reloading loses it.
- **It is untrusted, and bounded.** A text longer than 250,000 letters,
  deeper than 200 brackets, of more than 1,000 fields, of more than
  10,000 objects and lists, or of more than 20,000 texts, each counted in
  every language it has, is not opened. What
  is JSON and holds a `model` is taken for a form; everything else wrong with
  it is the packages' to say.
  The page's own reading of a form for its list takes nothing for given: a
  field that is no object, has no key, or has another's, still has a row.
  formancy's engine is started only over a form its validator does not
  refuse: over another it starts, and throws later.
- **What a Questionnaire needs and a form does not say is the visitor's to
  say:** the base of its canonical, its version, its status and its further
  languages, as the call would hand them over. At first the page says a
  draft with no version, under a name of the domain reserved for examples,
  in every language the form has texts in, so that a translation that is
  missing is found without asking.
- **The first answers are formancy's own:** the defaults the form states and
  what its rules compute, as an application that opens it has them.
- **Two results, not four:** the Questionnaire and the response. A CH ORF
  document needs a patient, an author and an order, and the page's synthetic
  ones are not this form's; the letter is another document altogether.
- **The response names nobody and claims no profile.** While required
  answers are missing it is `in-progress`, and the verdict counts them; once
  none is missing it is `completed`. A form just opened has no answers, and
  shown as refused for each it requires, it would look broken.
- **The form stays in the choice beside the examples** for as long as the
  page is open, with the answers it was left with.

## Consequences

**What this buys.** A developer sees in a minute, with nothing installed,
whether their form can be exported, and each place where it cannot, with the
field, the reason and the line of the form's JSON. What they see is what the
packages will do in their application, since it is those packages, and the
gate holds the bytes to what they write in Node.

**What it costs.**

- **A visitor can now load a real form, and a careless one a real
  patient's answers with it.** The page says that these do not belong in it,
  where the form is opened and over the form itself, and has nowhere to send
  or keep them. It cannot tell one from the other.
- **Nothing here is validated.** The validator gate judges the corpus. The
  page says so beside every form of a visitor's own.
- **A form formancy refuses, or its engine does not run, is not drawn,** even
  where all but one field of it could be. One whose
  rules read the clock runs on the page's fixed day, 17 October 2026, since
  the page reads no clock (0012).
- **A list whose options come from a named source cannot be answered:**
  nothing here answers for the source, and formancy says so in its place.
- **The largest form is a guess at what somebody has.** Within the
  bounds the page stands still for up to three seconds: a thousand plain
  fields open in 1.2, a thousand of a type formancy does not know in
  2.8, since its validator goes through every field for each, and one
  field of 7,000 options in 2.7; measured on 24 December 2026 in
  Chromium 160.0.8195.19 on Windows 11. A form past the bounds has to be
  exported where the packages are installed.
- **In Italian, formancy's own words for what the demo's form does not draw
  are English,** since formancy 0.15.0 ships none (0020).

**What it forecloses.** A form kept between visits, a link that opens one,
and a form fetched from an address: each needs a place to keep it or a
connection, and the page has neither.

## Alternatives considered

- **Keep the last form in the browser's storage.** Rejected: 0012 and the
  page itself say that nothing is kept, and a form on a shared machine is
  somebody's.
- **A share link with the form in its address.** Rejected: an address is
  logged and pasted into chats.
- **Ask for the details before opening.** Rejected: four questions stand
  before the first answer, and three of them have an honest first value.
- **Judge what is made with a validator in the page.** Rejected: HL7's
  validator is Java, another one would be another judgement than CI's
  ([0005](0005-a-fhir-resource-is-proved-by-the-hl7-validator-against-pinned-guide-packages.md)).
- **Offer the CH ORF document with the synthetic referral around a visitor's
  form.** Rejected: it would be a document about a patient who never answered
  this form.
- **Take a Questionnaire as well.** Not now: nothing here reads one into a
  form.

## Older records

- [0012](0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)
  still decides the page, its policy and that nothing typed is sent or kept;
  that now holds of what is opened too.
- [0038](0038-the-demo-is-a-workbench-one-verdict-a-list-of-fields-and-the-result-at-the-field-chosen.md)
  still decides the page's shape. Its list gains a search where a form is
  long, and its results are two where the form is a visitor's own.
