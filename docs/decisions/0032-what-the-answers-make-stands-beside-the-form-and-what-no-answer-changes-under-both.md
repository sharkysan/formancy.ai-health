# 0032 — Stand what the answers make beside the form, in the window while it is filled, and what no answer changes under both

- **Status:** superseded by [0038](0038-the-demo-is-a-workbench-one-verdict-a-list-of-fields-and-the-result-at-the-field-chosen.md), which keeps what it was for -- what an answer makes is seen beside the form, from its first field to its last -- and not the rest of its layout
- **Date:** 2026-12-23
- **Deciders:** Daniel Bacher
- **Verified by:** the demo's suite and its browser gate, which CI runs on
  every pull request, each watched failing first on 23 December 2026:
  - **`apps/demo/src/journey.test.tsx`** -- after the form come the
    response, the CH ORF document, the Questionnaire, the letter and the
    inputs refused on purpose, in that order, and only the first two stand
    in the form's columns. Failed against 0012's order.
  - **`apps/demo/scripts/gate-journey.mjs`**, in every pass -- "seen from
    the form": with a required answer cleared, the response's refusal
    stands whole in the window with the keyboard on the form's first field
    and on its last control, where the page has two columns; where it has
    one, the response is the first resource under the form. Run in
    Chromium with the column's `position: sticky` made `relative` in the
    stylesheet, it failed in three of the eight passes, the refusal 179
    and 277 pixels above the window, and nothing else did; the stylesheet
    put back, its SHA-256 compared.

  **Not mechanically enforced:** the measure of the prose, the space
  between and inside the panels, and that a panel's content uses its
  width. A person's look holds those, as it holds the README's pictures
  ([0016](0016-the-readmes-pictures-of-the-demo-are-taken-by-a-script-and-held-to-the-text-they-show.md)).

## Context

The page's stylesheet has said since
[0012](0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)
that the resources stand beside the form "so a change shows its effect
beside it". They stood in the order the packages make them, the
Questionnaire first, and
[0013](0013-the-demo-reads-its-questionnaire-out-from-the-bytes-it-shows-and-renders-no-questionnaire.md)
then read the Questionnaire out above its JSON. Measured on
23 December 2026 in Chromium 160.0.8195.19 on Windows 11, at 1440 by 900
pixels in English: the Questionnaire's panel was 1,980 pixels tall, and
the response began at 2,417, where the form's first field is in a window
that ends at 900. A visitor who cleared the question saw nothing refused.
Under the form, its column was empty for 2,092 pixels.

The page says itself which resources follow the answers: the
Questionnaire "does not depend on the answers", and the letter "does not
change with your answers".

## Decision

- **Beside the form stands what its answers make, and nothing else:** the
  response, then the CH ORF document. The column stays at the top of the
  window while the taller form goes by, so what a change makes is seen
  from the last field as from the first. With JSON opened it can be taller
  than the form; the row grows with it, and it goes by with the page.
- **What no answer changes stands under both, the page wide:** the
  Questionnaire, its items read out in as many columns as fit, along the
  rows as they are numbered; the letter, its Bundle beside the choice that
  makes it another; the inputs refused on purpose; and what the page says
  of itself.
- **The order on the page is the order in the document,** at every width.
  Nothing is moved by the stylesheet alone, so the keyboard and a screen
  reader meet the resources as the eye does.
- **No word of the page changes.** The form's introduction names the
  Questionnaire before the response says "that Questionnaire", in each of
  the four languages.

## Consequences

**What this buys.** At the size above, the response begins at 321 pixels,
beside the first field, and a refusal is in the window while the answer
is cleared. The page is 4,475 pixels tall in place of 5,310.

**What it costs.**

- **The order is no longer the order of making.** The response stands
  before the Questionnaire it answers, and a reader who goes from top to
  bottom meets the Questionnaire's name twice before its panel.
- **On a window of 64rem or less there is no beside.** The resources stand
  under the form, as before, the response now first among them, and a
  change is said beside the form by its status line alone.
- **The read-out no longer stands beside the form at any width.** Each
  item's button still leads to its field (0013), and scrolls to it.
- **Every README picture is retaken** (0016), since every panel's space
  changed.

**What it forecloses.** A resource that no answer changes in the form's
column, and a visual order the document does not have.

## Alternatives considered

- **The form sticky, and the resources going by.** Rejected: the form is
  taller than a laptop's window, so its last fields could not be reached
  until the resources had all gone by, or it would scroll inside itself.
- **The read-out folded away, as the JSON is.** Rejected: that the
  Questionnaire is the form is what the read-out is there to show (0013),
  and a fold shows it to nobody who does not open it.
- **The stylesheet's `order`, the document left as it was.** Rejected: the
  keyboard would go from the form to a Questionnaire drawn below the
  response (WCAG 2.2 SC 1.3.2 and 2.4.3).
- **The Questionnaire first and made shorter.** Rejected: its introduction
  and what it says of itself alone are taller than what is left of the
  window beside the first field.
