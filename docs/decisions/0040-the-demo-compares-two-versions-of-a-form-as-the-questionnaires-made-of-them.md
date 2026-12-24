# 0040 — Compare two versions of a form in the demo as the Questionnaires the package makes of them, field by field and line by line

- **Status:** accepted
- **Date:** 2026-12-24
- **Deciders:** Daniel Bacher
- **Verified by:** the demo's suite and its browser gate, which CI runs on
  every pull request:
  - **`apps/demo/src/compare.test.ts`** and **`changed.test.ts`** -- of two
    Questionnaires as health-questionnaire writes them, which items came,
    went, moved or changed and in which members, each at its place in the
    form; a field in a group compared for itself; the Questionnaire apart
    from its items; and nothing where the two are the same.
  - **`compare-journey.test.tsx`**, with axe -- the referral compared with
    the draft before it, in each language; a form opened again compared
    with the one open before it; an earlier version asked for; which of the
    two makes no Questionnaire, where one does not; the lines that came and
    went, what is the same folded; and on a phone, the difference over the
    list and the way back.
  - **`own.test.ts`** -- what a visitor said beside a form stands when the
    same form is opened again.
  - **`apps/demo/scripts/gate-own.mjs`**, in every pass -- the lines that
    came in view, and a form opened twice compared.

  Watched failing on 24 December 2026: 17 faults planted one at a time,
  each file put back and its SHA-256 compared -- a moved field said to
  have gone as well, a group said to have changed for a field in it, a
  move between groups unseen, what is the same not counted, a removed
  field without its text, the lines between two changes lost, the draft
  without a field that went, a visitor's form compared with the page's
  draft, the wrong version said to make no Questionnaire, the version
  before forgotten, an earlier version opened in the place of what is
  open, a fold that opens one line, the keyboard left nowhere on a
  phone, another form described as this one, languages that do not
  follow the form's, and the bound on parts taken away. One survived, a
  field chosen that is the same in both, and was given a case. A review
  with fresh eyes, before it was merged, found ten defects the suite and
  the gate had not asked about, among them that past a thousand lines
  everything between the two ends was said to have gone and come -- a
  list of twenty-six cantons in four languages with one replaced by
  another read as 1,290 lines gone and as many new, where fifty of each
  are -- that a long list in many languages held the page for up to two
  minutes, that a group that moved was said to have moved each of its
  fields, that a field moved between two groups was told only by a fault
  no test caught, and that the version before was whatever form had been
  open. Each has a case now, and each mending, taken back, fails its
  case.

  **Not mechanically enforced:** that the members' words are the ones a
  developer expects.

## Context

A form changes, and its Questionnaire with it. What a receiver of it will
meet is the resource, and a change of the form may be a large one there, or
none: another placeholder is nothing to R4, and a renamed key is an item gone
and another come. A developer who wants to know compares two JSON files of
some thousand lines, most of them translations.

[0039](0039-the-demo-opens-a-form-of-the-visitors-own-read-in-the-page-and-kept-nowhere.md)
lets a visitor open a form, and a form being worked on is opened again and
again: the version before is the one that was open.

## Decision

- **The two Questionnaires are compared, not the two forms.** Item by item,
  by linkId, in the order of the form: new, removed, moved, or changed, with
  R4's members that differ, in the page's words where it has one. The
  Questionnaire apart from its items is a row of its own. What is the same is
  counted and not listed.
- **An item in a group is compared for itself,** and its place among those of
  its group: a group is not said to have changed because a field in it did,
  nor a field to have moved because its group did.
- **Beside the list stands the chosen item's JSON**, the lines that went and
  those that came marked by sign, colour and element, and what is the same
  between them folded into how many lines it is. As many lines are drawn as
  a person scrolls through, and more when they are asked for, here and in
  every result.
- **A form opened again is compared with the version before it:** the last of
  the same id that was another and made a Questionnaire, so that a mistake
  opened and put right, or the same file opened twice, is not one. What the
  visitor had said beside it stands, and stands for both versions where it is
  the base. An earlier version can be opened in that one's place.
- **The referral has a draft before it,** made up, with one of each kind of
  change but a move, so that the page shows what a comparison is before
  anybody brings two forms.
- **Where one of the two makes no Questionnaire there is no comparison,** and
  the page says which one it is.

## Consequences

**What this buys.** A developer changes a form, lets it go on the page again,
and sees what the change is to a receiver: usually a handful of lines.

**What it costs.**

- **Nothing is said of what a change breaks.** That an item removed leaves
  the answers already given to it without a question is the reader's to know;
  the page compares two resources and judges neither.
- **An item whose linkId changed is one gone and one come,** since nothing
  else says that the two are the same question.
- **A refused form is compared with nothing,** though the reader may want to
  see what made it refused: its refusals say that.
- **The version before is one version.** The page keeps the last two of each
  form for one visit, and none after it (0039).
- **A long stretch in which no line stands once on both sides is told as gone
  and come whole,** past a million pairs of lines, a thousand against a
  thousand: the lines are right and more than need be. Shorter, it is
  compared line by line.
- **A long list in many languages is not opened at all:** past 20,000 texts,
  each counted in every language, the page would stand still for longer than
  anybody waits.

**What it forecloses.** A comparison of the forms themselves, whose
differences are formancy's to name: `diffSchemas` of `@formancy/spec` does.

## Alternatives considered

- **A plain comparison of the two files' lines.** Rejected: a moved field is
  a hundred lines gone and a hundred come, and which field a line belongs to
  is what the reader wants to know.
- **formancy's own `diffSchemas`, over the forms.** Rejected here: it says
  what changed for formancy, and the page is about what a receiver meets.
- **Two results side by side.** Rejected: at a laptop's width each has forty
  letters a line.
- **Marking the changes in the list of fields.** Rejected: what was removed
  has no row there.

## Older records

- [0038](0038-the-demo-is-a-workbench-one-verdict-a-list-of-fields-and-the-result-at-the-field-chosen.md)
  still decides the page's shape: the comparison is a third view of the list,
  and its difference stands where the result does.
- [0039](0039-the-demo-opens-a-form-of-the-visitors-own-read-in-the-page-and-kept-nowhere.md)
  still decides how a form is opened. A form's parts of whatever kind are
  bounded beside its letters and its fields, since formancy's validator took
  as long over ten thousands of broken options as over broken fields; and
  what is said beside a form stands when it is opened again.
