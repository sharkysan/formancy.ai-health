# 0038 — Make the demo a workbench a vendor's developer works in: one verdict over everything, a list of the form's fields, and the result beside it at the lines of the field chosen

- **Status:** accepted; its list searched where it is long, and two results where the form is the visitor's own, by [0039](0039-the-demo-opens-a-form-of-the-visitors-own-read-in-the-page-and-kept-nowhere.md); two versions of a form compared as a third view of its list, by [0040](0040-the-demo-compares-two-versions-of-a-form-as-the-questionnaires-made-of-them.md); the program that makes the Questionnaire beside the results, by [0041](0041-the-demo-shows-the-program-that-makes-the-questionnaire-beside-it-and-a-test-runs-it.md); an example saying what it shows, and a refusal what is wrong and what to do, with the package's own words folded under it, by [0050](0050-an-example-says-what-it-shows-and-a-refusal-what-is-wrong-and-what-to-do-with-the-packages-own-words-folded-under-it.md)
- **Date:** 2026-12-24
- **Deciders:** Daniel Bacher
- **Verified by:** the demo's suite and its browser gate, which CI runs on
  every pull request:
  - **`apps/demo/src/journey.test.tsx`**, with axe -- the page as it opens
    says that everything is made and shows each result as its corpus
    entry, byte for byte; every item stands in the list in the form's
    order and the page's language, and says what it asks when chosen; an
    answer changed marks the lines it brought, and the sample comes back
    byte for byte; a refusal is said once, by the verdict, which leads to
    the field in the form and to the row in the list; each example broken
    on purpose opens at its refusal, its row chosen; and in a window too
    narrow for both, a row brings the result up over a page that takes no
    keyboard, and Escape goes back to the row.
  - **`field-list.test.tsx`**, **`json-view.test.tsx`**,
    **`failure.test.tsx`**, **`item-facts.test.tsx`**,
    **`rows.test.ts`**, **`lines.test.ts`**, **`changed.test.ts`**,
    **`examples.test.ts`** and **`narrow.test.ts`** -- the parts on what
    the demo's form does not reach: fields in groups, a field with no
    text, a refusal of the whole form, a rule the page has no words for, a
    package that throws, a clipboard that refuses, and the one width at
    which the script and the stylesheet both say that the result covers
    the page.
  - **`apps/demo/scripts/gate-journey.mjs`**, in every pass -- the arrows
    through the list, each row's lines in the JSON and the first of them
    in view; each way to a field, the field and its label in the window
    with nothing over them; every stop of the form in the window with
    nothing over it; what a change brought marked, in view and counted;
    the verdict in the window from the form's first field to its last
    control; the way from it to the answer refused; the result over the
    page keeping the keyboard until it is closed; and each example refused
    for its rule at its row; a field gone to after a change bringing its
    own lines into view; the bytes shown on the clipboard, read back in
    Chromium, which lets the gate; and, in a window 256 pixels tall, the
    JSON and what takes it along each brought whole into view.

  Watched failing on 24 December 2026: 21 faults planted in the page one
  at a time, each file put back and its SHA-256 compared -- every row a
  stop for Tab, the arrows pressing the rows they pass, one reason said
  twice at a row, a rule named like a member every object has, a column
  of conditions over the form's own fields, a row that opens nothing on
  a phone, the keyboard left nowhere on closing, the verdict leading to
  another result than the one refused, Escape unheard, the page's foot
  taking the keyboard under the result, a mended answer compared with a
  refusal, a change hidden in a fold, a clipboard's refusal unsaid, a
  failure said as made, a result not made left empty, the script's width
  another than the stylesheet's, the letter wrongly declared given the
  right bytes, the items in another order, and the new lines counted
  from the wrong end. Two survived, a rule for a field in a group placed
  at the group and a path taken for another whose name begins alike, and
  were given a case each. In the browser gate, in Chromium, the JSON
  left where it was and the list left to the keyboard under the result
  failed 32 checks.
  The browser gate failed on the page as it was first built: a download's
  name past the window's edge at 320 pixels, a radio button under the
  verdict at 641, a field at the window's very edge, and, in Firefox, a
  stop for Tab on the list's frame before its first row. Each was mended
  in the page. A review with fresh eyes, before the page was merged,
  found what neither the suite nor the gate had asked: after an answer
  was changed, the JSON stayed at the change whatever field was chosen;
  Escape was heard only from inside the result; in a short window the
  JSON and the controls under it were out of reach; the gate took the
  clipboard's refusal for its success; and six smaller ones. Each has a
  case now, watched failing before it was mended.

  **Not mechanically enforced:** that the page is pleasant to work in, its
  spacing, and that its words are the shortest that are true. A person's
  look holds those.

## Context

The demo of [0012](0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)
was built to be read once, from top to bottom: an introduction, the form,
five resources each with its explanation, five refusals, and what the page
says of itself. [0032](0032-what-the-answers-make-stands-beside-the-form-and-what-no-answer-changes-under-both.md)
put what an answer changes beside the form, and the page was still 4,475
pixels tall at 1440 by 900.

The maintainer asked for a page somebody would like to use every day, and
said for whom and what for: a developer at a software vendor, who checks a
form of their own, sees what an answer does, takes the result along, and
compares two versions of a form. For each of these the old page asked for
scrolling and searching. Which lines of a Questionnaire of some thousand
lines belong to a field was nobody's to say but the reader's. A refusal
named a path, and the reader went to look for it.

The tools such a developer has open beside it -- a compiler's error list,
an API client, a JSON viewer, and formancy's own admin -- share one shape:
a list on the left, the thing chosen on the right, and one line that says
whether everything is all right.

## Decision

- **One verdict, at the head of the page, always in view:** that everything
  is made, or which result is not and how many places are refused, with the
  way to the next of them. It is the one status that says an outcome, so a
  screen reader hears each once; the others say only what a control has
  just done, that the bytes are copied and which field it went on to.
  Beside the verdict stands whose answers these are.
- **A list of the fields,** a row each: the item's text, linkId, type,
  whether it is required, and when it is shown. It is what 0013's read-out
  says, read from the same bytes and never from the form. **Where the
  package refuses the form there is no Questionnaire to read, and the list
  shows the form's own fields** and says so: a refusal has to stand
  somewhere, and the field it is about is the place.
- **The result beside the list, at the field chosen.** Four results --
  Questionnaire, answers, CH ORF document, letter -- one shown at a time.
  The JSON is laid out with a number at each line, the chosen field's lines
  drawn apart and brought into view, the lines the last change brought
  marked and counted, and a text's translations and a PDF's base64 folded
  into one line until they are asked for. What a person did last decides
  what is in view: a change shows what it brought, and a field chosen after
  it that field. What is copied and downloaded is the bytes, folded or not.
- **The form is the list's other view.** The field the keyboard is in is the
  field chosen, so the result follows what a person fills in.
- **A refusal is said twice, in one place:** what it means, in the page's
  language, and the package's own rule and message, in English, unchanged.
- **The examples broken on purpose are opened, not listed.** Each goes
  through the same page as the referral, so what a visitor learns there is
  what their own form would show.
- **As tall as the window, and as dense as a tool:** fourteen pixels of
  text, rows of thirty-two, each part scrolling in its frame. What the page
  says of itself -- HL7's and LOINC's notices, what the product is not, the
  licence -- stands under the work, on the same page and word for word.
- **Below 56rem the result covers the list** while it is looked at. The page
  under it takes no keyboard; Escape, from wherever the keyboard is, or its
  close control goes back, and the keyboard returns to the row. In a window
  too short for what stands over the JSON, the whole result goes by.
- **The colours are the room's** ([0015](0015-the-demo-wears-formancy-ais-room-imported-from-formancy-0-6-0-and-the-packages-read-forms-through-the-same-release.md)),
  its headings in the family's text face, as formancy's dense tools set
  theirs; violet for what a person acts on and has chosen, teal for what
  the packages did.
- **Nothing is stored,** as 0012 decided: not the example chosen, not the
  language, not the view.

## Consequences

**What this buys.** Measured on 24 December 2026 in Chromium
160.0.8195.19 on Windows 11. At 1440 by 900 pixels in English the page
is 1,660 pixels tall in place of 4,475, all of its work in the window,
and the first field of the form stands at 229, the answer it makes
beside it. At 390 by 844 in German the first field stands at 492 pixels,
where it stood at 849. No line of the JSON has to be searched for: a
field's come up when its row is chosen.

**What it costs.**

- **One result is seen at a time.** The old page showed them all, at the
  price of its length. Whoever wants the Questionnaire and the response at
  once has two windows.
- **What the product is and is not stands below the window's edge** when
  the page opens on a laptop, where the introduction stood before. Two
  sentences of it -- what Formancy Health does, and that the data is
  synthetic and sent nowhere -- stand under the list, and the second over
  the form.
- **The list of a refused form is not the resource,** though it looks the
  same. One sentence over it says so, and its types are formancy's words.
- **A refusal's meaning in the page's words is a second statement** of what
  the package says, and only for the rules the examples and the form can
  reach; any other rule is said to be the package's refusal and no more.
  Its French and Italian no native reader has read.
- **The page's own script grew by about 26 kB** minified, as
  `apps/demo/vite.config.ts` measures it, with no new dependency.

**What it forecloses.** A resource shown with no field of the form it
belongs to; an outcome said anywhere but in the verdict; and an example
drawn by code that a visitor's own form would not go through.

## Alternatives considered

- **The old page, shorter.** Rejected: folding its explanations away leaves
  the reader searching a thousand lines for a field, which is the work.
- **Form, list and result in three columns.** Rejected: at 1440 pixels none
  is wide enough, the JSON least of all, and the form and the list are two
  views of the same fields.
- **The list read from the form always.** Rejected: 0013's reason stands.
  The page exists to show what the package made, and a list of the form
  would show what went in.
- **A dialog for the result on a phone.** Rejected: it is the page's other
  half and not an interruption of it, and a dialog would be a third place
  it could stand. What a dialog does for the keyboard, `inert` does here.
- **An editor from a library for the JSON.** Rejected: hundreds of kB for
  what is only read, and an editor's styles are written by its script,
  which the page's policy refuses (0012).
- **Keys of one letter for the page.** Rejected: WCAG 2.2 SC 2.1.4, and a
  form is typed into.
- **The light look formancy's other tools are getting.** Not yet: its
  colours come with a release of `@formancy/themes`, and the page wears
  what is released (0002).

## Older records

- [0032](0032-what-the-answers-make-stands-beside-the-form-and-what-no-answer-changes-under-both.md)
  is superseded. What it was for stands -- what an answer makes is seen
  beside the form, from its first field to its last -- and the rest of its
  layout does not: there is no longer anything under both but what the page
  says of itself.
- [0013](0013-the-demo-reads-its-questionnaire-out-from-the-bytes-it-shows-and-renders-no-questionnaire.md)
  still decides how the Questionnaire is read out, and that none is drawn.
  Its read-out is the list, and stands beside the JSON and not above it;
  and where there is no Questionnaire, or one the page cannot read, the
  form's own fields stand in its place, said to be.
- [0012](0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)
  still decides the page, its data, its policy and what it says; its inputs
  refused on purpose are opened one at a time.
- [0016](0016-the-readmes-pictures-of-the-demo-are-taken-by-a-script-and-held-to-the-text-they-show.md)
  still decides how the README's pictures are taken; each is now of the
  page's work whole, in five states.
