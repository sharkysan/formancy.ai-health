# 0050 — Let each example say what it shows, and each refusal what is wrong and what to do, with the package's own words folded under it

- **Status:** accepted; extends
  [0038](0038-the-demo-is-a-workbench-one-verdict-a-list-of-fields-and-the-result-at-the-field-chosen.md)
- **Date:** 2026-12-27
- **Deciders:** Daniel Bacher
- **Verified by:** the demo's suite and its browser gate, which CI runs on
  every pull request:
  - **`apps/demo/src/journey.test.tsx`**, with axe -- the examples offered in
    two groups, those that work and those wrong on purpose; what each shows
    said over its fields and over the form, and no other's; a refusal said by
    what is wrong and what to do, the package's rule and message folded until
    they are asked for; and the letter said to be the PDF that goes with it,
    PDF/A-2b or not, by the bytes its link downloads.
  - **`words.test.ts`** -- in every language: a control, a result or a field
    that a sentence sends a visitor to is called that on the page; no two
    examples' names begin alike, and none is longer than the chooser; and the
    standard is named above the page's lead only with HL7's marks.
  - **`why.test.ts`** -- what a refusal means and what to do, by its rule and by
    where it is: in an answer, in the form, or in what is said beside it; the
    versions read, as the package exports them; and a rule the page has no words
    for, which leads to the package's.
  - **`naming-journey.test.tsx`** -- the same fold in the dialog that says a
    field is an observation (0048).
  - **`apps/demo/scripts/gate-journey.mjs`**, in every pass -- each example
    says what it shows; the package's own words are out of sight until the
    keyboard opens them, and fold again.

  Watched failing on 27 December 2026: 30 faults planted in the page one at a
  time, each file put back and its SHA-256 compared -- the two groups swapped, an
  example that says nothing, the two numbers mixed up, the versions the wrong way
  round, the fold open or closed at every step, the plain letter called PDF/A-2b,
  the verdict without its reason, a control quoted by another name. One survived,
  the package's rule shown without its message, and was given a case. The browser
  gate failed on the page as it was first written: at 320 pixels what the example
  shows had pushed the form's first field out of the window, and in French the
  condition cut in the list lay unseen under the program beside it.

  **Not mechanically enforced:** that a person understands it. On 27 December
  2026 three readers, one after another, read nothing but pictures of the page in
  German and said of each example what it shows, once as somebody who knows
  neither FHIR nor programming and once as a vendor's developer. They were
  language models and not people. The first could not say it of the rule, as the
  first of the two; the second and the third could of all seven, as both. What
  each still stumbled over was put right before the next, and what the third did,
  three sentences, was read by none after it. A fourth held each sentence against
  the code, and found what was said of that rule wrong. The French and the
  Italian only the fourth has read.

## Context

The product's owner opened the demo, chose the letter wrongly declared
PDF/A-2b, and could not say what the page was telling them, nor what any of
the examples was for. The page answered in three places at once, and none of
them helped:

- **The refusal** said "The PDF says something else of itself than is declared
  of it", and under it stood 56 English words of the package's, which name
  every way its rule can be broken.
- **The examples** were named by what is technically wrong with them -- "A rule
  the mapping cannot say" -- in one list with the two that work, and those two
  said nothing of themselves at all.
- **The letter's own sentence** said that it had been drawn as PDF/A-2b, right
  over the refusal that it is not. That was wrong: in this one example the page
  carries the plain render (0019), and its text did not know.

0038 decided the page for a vendor's developer, and that stands. But the
developer is not the only one who opens it: somebody has to decide that a
developer looks at all.

## Decision

- **An example says what it shows,** over its fields and over the form, for
  somebody who knows neither the standard nor the product: whose situation it
  is, or what is wrong and what Formancy Health does about it. Of one that
  works, what is made of it and what to look at stand over its fields alone:
  over the form they would push it out of a phone's window.
- **The chooser has two groups,** those that work and those wrong on purpose,
  and each name says the matter and not the mechanism. The measurements open
  at their Observations, which they are there for, and not at the
  Questionnaire.
- **A refusal says what is wrong, then what to do.** The package's rule and
  message, in English and unchanged, stand folded under "Technical message",
  one fold for all that is refused. What to do is said once where several
  places are refused for one reason.
- **The verdict says why** where one place is refused, and how many where
  several are: "one place is refused" told nobody anything.
- **What the page knows, it says.** Of a check digit, whose it is: an AHV
  number's or a GLN's. Of a rule of the form, that it is the rule and not the
  field it shows. Of a version, which ones are read, from the package's own
  list. Of the letter, whether the PDF is PDF/A-2b, by its bytes. Of the form's
  own text and fields, where they stand in a Questionnaire's place, that they
  are the form's.
- **Where the letter is refused, where its bytes would go is not asked:** the
  choice stood before the refusal and looked like its cause.
- **A condition in the list wraps** and is cut nowhere: cut at the column's
  edge, it lost the answer it waits for.

## Consequences

**What this buys.** What an example is for can be read before anything is
chosen in it, and a refusal can be acted on by somebody who does not read
English or paths.

**What it costs.**

- **A developer opens a fold for the rule and the path,** which stood in the
  open before. It is one press, from the keyboard too, and the fold stays as they
  left it while they go from one refusal to the next.
- **The list and the form start lower,** by the height of the example's
  sentences. Measured on 27 December 2026 in Chromium 160.0.8195.19 on Windows
  11: at 390 by 900 pixels in German the list's first row stands at 585 pixels;
  at 320 the form's first control at 651.
- **The reason stands three times on a wide window:** in the verdict, at the row
  and beside the list, each where somebody looks who has not seen the others.
- **What to do is the page's advice,** not the package's: one sentence for each
  rule, which does not know the form. Of a rule the page has no words for it
  points to the technical message. In the examples there is nothing to do it
  to: the numbers and the letter come from an application the page only plays.
- **More words in four languages** that no native reader of French and Italian
  has read, and sixteen kilobytes of the page's script.

**What it forecloses.** A refusal shown by the package's words alone, and an
example that is named and not explained.

## Alternatives considered

- **Shorter messages in the packages.** Not here: a rule's message is one text
  for every host and every way the rule is broken, and it names a path and
  never a value (0004). The page knows which form it has open, and can say
  more.
- **The explanation in a dialog or behind a question mark.** Rejected: whoever
  does not know that they need it does not open it.
- **The package's words left in the open, smaller.** Rejected: they were the
  longest text on the screen, in another language than the page's, and read
  first.
- **The broken examples taken out.** Rejected: that a refusal is refused, and
  how, is what the product is bought for.

## Older records

- [0038](0038-the-demo-is-a-workbench-one-verdict-a-list-of-fields-and-the-result-at-the-field-chosen.md)
  said a refusal twice in the open, in the page's words and in the package's;
  now the second is folded. The rest of it stands.
