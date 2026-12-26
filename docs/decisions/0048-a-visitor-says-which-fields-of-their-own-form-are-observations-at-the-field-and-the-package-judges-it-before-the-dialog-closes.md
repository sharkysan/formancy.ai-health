# 0048 — Let a visitor say which fields of their own form are observations, at the field, and let the package judge it before the dialog closes

- **Status:** accepted
- **Date:** 2026-12-25
- **Deciders:** Daniel Bacher
- **Verified by:** the demo's suite and its browser gate, which CI runs on
  every pull request:
  - **`apps/demo/src/naming.test.ts`** -- the page asks for a code at exactly
    the fields of the corpus's intake the package takes one of, every field type
    among them; the definition made of what was typed, and back; what of it
    stands for a later version of the form and for an earlier one; and each
    refusal at the input it is about.
  - **`naming-journey.test.tsx`**, with axe -- a field said to be an
    observation, and a group with its components, each become the Observation the
    package makes of the same answers, byte for byte; what is refused, with the
    page behind as it was; changed, taken back, and put right in the next version
    of the form; and where the keyboard is after each.
  - **`program.test.ts`** -- the program of such a form run by Node, with its
    answers in a file beside it: the page's bytes, and none of the answers in
    the program.
  - **`apps/demo/scripts/gate-own.mjs`**, in every pass -- the same in a
    browser, with a unit forgotten on the way: the dialog's head and foot in
    view, the input that is wrong with what is wrong under it, and a long
    question that pushes no code out of the list.

  Watched failing on 25 and 26 December 2026: 49 faults planted one at a time in
  the page, four caught only once their cases were added, then 40, those four
  again among them, three caught only once theirs were.

  **Not mechanically enforced:** that a developer finds the way there, and
  that the codes they give fit their questions.

## Context

[0043](0043-the-answers-a-host-says-are-observations-are-taken-out-of-a-completed-response-each-by-its-code-and-in-its-unit.md)
and [0046](0046-a-group-the-host-names-with-its-components-is-one-observation.md)
take answers out of a response as Observations, where the host says which.
[0047](0047-the-demo-has-a-second-example-measurements-and-shows-the-observation-of-the-field-chosen.md)
shows it of the page's own measurements, and named its cost: a form of the
visitor's own has none, since nobody on the page can say its codes.

But a developer's own form is what they come with. That a weight in the example
becomes an Observation says little about whether the forty questions of theirs
can.

## Decision

- **It is said at the field.** The result "Observations" stands beside the
  other two for every form of the visitor's own. Of a field nobody has said
  anything of, it says so and leads to a dialog: the code, the code's name, the
  unit of a number, the category, and the code system, LOINC's until another is
  typed. Beside the name of a field that is one stands the way to change it.
- **A group is asked for whole.** Its dialog has a part for each field in it that
  can be a component, and names those that cannot. A part left empty is none.
  What a field was said to be by itself moves into its group when that is first
  said to be one, since an answer is in one Observation; and a field of such a
  group is asked for with the group from then on.
- **The package judges it before the dialog closes.** Its refusal stands at the
  input it is about, and says in the page's words what to do; once, it stands in
  the package's own. The page behind stays as it was. The page checks nothing
  itself. What was said of other fields is judged with it as far as it is right:
  one thing wrong keeps the package from the next.
- **What the dialog is about, the way out and the way to finish stay in view,**
  however many components are asked for between them. In a window too low for
  that, as a much enlarged page's is, they go by with the rest.
- **It is not asked where it cannot be.** A text to read, a field in a repeater
  and one that starts with an answer say why no Observation can be made of them.
  That is the package's rule, said a second time by the page: a test asks the
  package about every field type and fails when the two differ.
- **What was said stands** for the next version of the form, as the rest said
  beside it does
  ([0040](0040-the-demo-compares-two-versions-of-a-form-as-the-questionnaires-made-of-them.md)),
  for the fields that version has. What it no longer fits is named: a field that
  is gone, a group that is a question now, and the components of a group that is
  taken apart. A field that is another kind of question now, or a group none of
  whose components is there any more, is refused at its row, as the call would
  be, and put right from there. Of an earlier version opened to be compared, only
  what the package takes is said: nobody can put it right there.
- **The patient is made up, and appears only then.** No Observation is of nobody.
  Once a field is said to be one, the response and its Observations are of the
  measurements' synthetic patient, a name that is nobody's. Until then the
  response names nobody, as
  [0039](0039-the-demo-opens-a-form-of-the-visitors-own-read-in-the-page-and-kept-nowhere.md)
  decided.
- **None before the answers are complete.** While a required answer is missing
  the page says so, shows the code and the unit it would be of, and leads to that
  answer; and with none missing, to the field's own, where the form shows it.
- **The program goes on to the Observations** and reads the answers from a file
  of their own, taken along beside it. The program is code somebody keeps, and
  holds nothing that was typed into the form.
- **Any answer is read at a glance:** a choice, a yes or no, a day and a text as
  well as a number; a count without its `1`; and of a component without a value,
  whether anybody was asked. Several answers are an Observation each, numbered.

## Consequences

**What this buys.** A developer sees for each of their own questions what their
application would have to say, and what comes of it, and takes the call along.

**What it costs.**

- **The codes are typed, one field at a time,** and gone with the page. The
  program holds them; nothing reads them back in from it.
- **Nothing says that a code is wrong.** Neither LOINC nor UCUM is bundled
  (0043), so `29463-8` is taken as `29463-7` is. The dialog says so.
- **One coding of a field, and one code system for a group and its parts.** The
  package takes several of each; a program can say them.
- **A field renamed loses its code,** and a group the component: the page cannot
  know that it is the same question. It names the fields, and no more.
- **An observation of its own inside a group that is one** cannot be said here of a
  field that could be its component, though the package takes it.
- **Of a form refused for something of its own,** the package does not come to
  what is said of its fields: the dialog closes, and a unit missing there is
  refused once the form is put right.
- **What was typed is gone with Escape,** as in the page's other dialogs.
- **An answers' file of one name.** A browser saves a second one under another,
  and the program would go on reading the first. The form's file says its version
  in its name; a mark made of somebody's answers would say something of them.
- **The page's script is some 28 kilobytes larger,** mostly words in four
  languages. No native reader has read the French and the Italian.

**What it forecloses.** Nothing.

## Alternatives considered

- **The definitions typed as JSON, once for the whole form.** Rejected: it asks a
  person to know the shape the page is there to show.
- **Every field in one table to fill in.** Rejected: of a form of forty fields
  four are measurements, and the table would have two hundred empty boxes.
- **Codes suggested from the label.** Rejected, as in 0043: a label is text, and
  a wrong code that looks right is worse than none.
- **Refusals on the page, after the dialog.** Rejected: a unit forgotten would
  turn the whole form red behind a dialog already gone.
- **The typed answers in the program.** Rejected: code is kept, shared and
  committed.

## Older records

- [0039](0039-the-demo-opens-a-form-of-the-visitors-own-read-in-the-page-and-kept-nowhere.md)
  still decides how a form is opened and that nothing of it is kept; its results
  are three.
- [0041](0041-the-demo-shows-the-program-that-makes-the-questionnaire-beside-it-and-a-test-runs-it.md)
  still decides that the program is run by a test; it reads one file more.
- [0047](0047-the-demo-has-a-second-example-measurements-and-shows-the-observation-of-the-field-chosen.md)
  still decides what the page shows of an Observation; its first cost is gone.
