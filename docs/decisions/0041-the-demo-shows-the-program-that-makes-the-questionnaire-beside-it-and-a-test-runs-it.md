# 0041 — Show beside the demo's results the program that makes the Questionnaire, whole, with the form it reads, and run it in a test

- **Status:** accepted
- **Date:** 2026-12-24
- **Deciders:** Daniel Bacher
- **Verified by:** the demo's suite and its browser gate, which CI runs on
  every pull request:
  - **`apps/demo/src/program.test.ts`** -- the program written to a file, the
    form beside it as each downloads, and run by Node with the packages it
    imports: what it makes is the Questionnaire the page shows, byte for
    byte, with every member of what is said beside a form; a form the page
    refuses is refused in the same words; and what a person typed is text in
    it, whatever is in it.
  - **`program-journey.test.tsx`**, with axe -- the program read, copied and
    downloaded with its form; what a visitor says beside a form of their own
    in it; the way from it to a field and to an answer; and the same program
    in each language of the page.
  - **`apps/demo/scripts/gate-taken.mjs`**, in every pass of the journey --
    both files as a browser saves them, and the way to each result and to
    the program in view with nothing to scroll, down to 320 pixels.

  Watched failing on 24 December 2026: 12 faults planted one at a time, each
  file put back and its SHA-256 compared -- a quote not escaped, a text not
  escaped at all, the languages left out, a bigint said as a number, a
  refusal dropped, a file of another name than the one imported, a program
  that does not follow what is said beside the form, the program in the
  form's place and the form in the program's, the program not marked
  English, two parts of one name, and no way to it.

  **Not mechanically enforced:** that the packages on npm make the same as
  those the page is built from. Tried by hand on 24 December 2026, with
  0.2.0 of both from npm: the two files, downloaded from the built page,
  made the page's bytes.

## Context

A developer who has seen what the demo makes of their form wants it in their
own application. The guide says how, on a form of its own; the page knows the
form that is open and everything that was said beside it, which is the whole
of the call. What the page showed until now was only what came out.

## Decision

- **Beside the results stands the program that makes the first of them:**
  two imports, the form from a file, `toQuestionnaire` with the base, the
  version, the status and the languages as they stand on the page, the
  refusals thrown, and the resource written by `writeJson`.
- **It is a module that runs as it is,** under the Node the packages ask for,
  and not a sketch: a test runs it and holds what it makes to what the page
  shows.
- **The form it reads is taken along with it,** since the page's own form is
  in no other file a visitor has.
- **It is JavaScript, in English in every language of the page.** What a
  person typed stands in it as escaped text, never as a part of it.

## Consequences

**What this buys.** From a form dropped on a page to its Questionnaire in
one's own project are two files and one installation.

**What it costs.**

- **It is the Questionnaire's program alone.** The response's would carry the
  answers, and what a person typed into a form belongs in no program; the CH
  ORF document's needs a referral, which the guide shows.
- **It names no release.** The page is built from `main`, and a release on
  npm may be behind it, and then make something else than the page shows.
- **TypeScript refuses it as it stands:** a form imported from JSON has
  `string` where formancy's `FormSchema` has names. The guide's program is
  TypeScript.
- **The CH ORF document's control says "CH ORF",** so that five controls stand
  in one line beside the list and on a phone, and in two where a page is
  magnified to 320 pixels; what it shows is headed in full.

**What it forecloses.** Nothing.

## Alternatives considered

- **A call to read, and not to run.** Rejected: nobody would find out when it
  stopped being true.
- **TypeScript.** Rejected: it runs only once a project is set up for it, and
  the form needs a cast that says nothing.
- **The form inside the program.** Rejected: a form is hundreds of lines, and
  the call is what a person wants to read.
- **A link to the guide in its place.** Rejected: its form is not the one that
  is open.

## Older records

- [0038](0038-the-demo-is-a-workbench-one-verdict-a-list-of-fields-and-the-result-at-the-field-chosen.md)
  still decides the page's shape: the program is one more of what stands
  beside the list.
- [0039](0039-the-demo-opens-a-form-of-the-visitors-own-read-in-the-page-and-kept-nowhere.md)
  still decides what is said beside a form, and that nothing of it leaves the
  browser: the program is text the page makes, and runs nowhere in it.
