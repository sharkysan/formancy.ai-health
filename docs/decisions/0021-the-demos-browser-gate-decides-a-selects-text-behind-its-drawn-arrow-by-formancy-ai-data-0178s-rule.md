# 0021 — Decide, in the demo's browser gate, a select's text that axe leaves undecided behind Blueprint's drawn arrow, by formancy.ai-data 0178's rule, ported: the arrow set aside where it lies clear of the text, once a probe has shown the browser clips a select's text to its content box

- **Status:** accepted; extends
  [0014](0014-the-demos-browser-gate-runs-in-chromium-firefox-and-webkit-and-each-fact-the-browsers-disagree-on-is-named-and-held.md):
  a fact the three browsers agree on, and the gate's rule rests on, is
  checked in every browser under one name before the first pass, and is
  no row of its table while they agree
- **Date:** 2026-12-20
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **`apps/demo/scripts/gate-gradient.test.mjs`**, in the demo's suite
    in the `test` job: formancy.ai-data's cases for 0178, on the demo's
    own select -- the rule is for a text axe gave the gradient alone as
    its reason, by axe's message key; for a select drawn as one box and
    no other element; for none in a browser before its probe has held,
    nor an element gone, nor a select of another appearance than `none`;
    axe's answer with the gradients set aside is a pass only when axe
    failed nothing and left nothing undecided; a computed background's
    lists, lengths, positions and boxes read as the browsers serialize
    them; Blueprint's arrow at columns 458 to 468 of the demo's 482-pixel
    specialty, clear of its text both ways of reading and at 60 pixels
    wide, over it with the room for it taken away, and never decided for
    a background the rule cannot place. Its fixture is the specialty as
    `getComputedStyle` read it on 20 December 2026 in the built page,
    1280 pixels wide, in Chromium 156, Firefox 157 and Playwright's
    Windows WebKit 27.2. Failed with an edge's position read from the
    wrong side ("a position given from an edge is the same place as its
    calc"), put back.
  - **The browser gate**, `apps/demo/scripts/browser-test.mjs`, in the
    `browser` job's legs: in every state of every pass, "the contrast of
    every text in view decided" fails a text axe left undecided that the
    rule does not decide, with the rule's reason, and "every select's
    text behind its drawn arrow at the contrast axe asks" one it measures
    below that; before the first pass, once per browser, "a select draws
    its chosen text inside its content box, as 0021’s rule for its arrow
    takes it", `selectTextClipped`'s probe. In Chromium 156.0.8078.4 on
    Windows 11, each plant put on the form's selects through the CSSOM
    before every audit, on 20 December 2026: before the rule, the
    specialty undecided "(bgGradient)" in all 5 states of all 8 passes;
    with its end padding taken away (`padding-inline-end: 0.625rem`), "a
    gradient over the box its text is drawn in", 40 times; with its text
    `#9aa5b1`, "its gradients clear of its text, at 2.5:1, below the 4.5:1
    axe asks" in the check of its own, 40 times, while axe's own rules
    found nothing; and with the probe's content box measured 20 pixels
    short of its end, the probe's check, "read ltr, it drew 104 pixels of
    its text past its content box; read rtl, …", and the specialty left
    undecided in every state, "this browser’s probe did not hold". Each
    was put back, `browser-test.mjs` and `gate-gradient.mjs` compared by
    their SHA-256. The gate then held every check, 666 in 8 passes, in
    Chromium and in Firefox 157.0; WebKit is CI's.

  **Held by review alone:** what 0178 holds by review -- that axe's
  colours, once the select's images are set aside, are what a person sees
  under the text, that the page does not react to the select's style
  changing while axe measures it, and that the style is put back as it
  was; and that `gate-gradient.mjs` stays formancy.ai-data's
  `scripts/gradient-contrast.mjs`: nothing compares the two.

## Context

- formancy 0.14.0's Blueprint draws a plain select's arrow as two
  `linear-gradient`s of its muted ink in the room the select keeps at its
  end, and 0.15.0's does the same. axe-core cannot place a text over a
  background image: it leaves the text undecided, `bgGradient`, wherever
  the image is drawn.
- The demo's gate fails every text whose contrast axe left undecided
  ([0012](0012-a-demo-at-formancy-ai-health-fills-a-synthetic-referral-in-the-browser-served-by-a-worker-of-its-own.md)),
  but one scrolled out of its region. With
  [0020](0020-formancy-0-15-0-throughout-and-forms-of-spec-versions-5-to-7-refused-whole-until-a-decision-maps-them.md)'s
  move to 0.15.0, it failed the form's one select, the specialty, in
  every state of every pass, and passed every other check.
- Formancy Data met this on its move to 0.14.0 and decided it in
  [formancy.ai-data 0178](https://github.com/sharkysan/formancy.ai-data/blob/main/docs/decisions/0178-the-browser-gates-decide-a-selects-text-behind-its-drawn-arrow-with-the-arrow-set-aside.md):
  a select drawn as one box, of the appearance `none`, whose every
  background layer is a gradient the rule can place and lies at least a
  pixel clear of its content box, is asked of axe again with its images
  set aside through the CSSOM, once a probe page has shown that the
  browser draws a select's text inside its content box and clips it
  there. Its module, `scripts/gradient-contrast.mjs`, and its tests are
  gate code that no package ships.
- The demo's policy has no `'unsafe-inline'` in its `style-src`
  (`scripts/demo-headers.mjs`), as Data's pages have none, so the rule's
  use of the CSSOM, which 0178 measured under that policy, applies here.

## Decision

- **0178's rule, ported.** `apps/demo/scripts/gate-gradient.mjs` is
  formancy.ai-data's `scripts/gradient-contrast.mjs`, as its commit
  `63c5702` of 27 November 2026 holds it, with its comments and the
  probe's check named for this repository; `gate-gradient.test.mjs` is
  its test with this page's select as the fixture. The rule decides what
  it decided there, and nothing more.
- **The audit keeps what axe left undecided**: `audit()` in
  `gate-page.mjs` asks axe for its elements and keeps them in
  `window.formancyGateUndecided`, each text in view with its index, its
  markup, axe's reason and its message keys; a text scrolled out of its
  region is counted, as before.
- **The gate decides with it and keeps each finding apart**: the rule's
  decisions leave the check that every text was decided, a text it
  measured below what axe asks fails a check of its own, and a text it
  leaves fails the first, with its reason. The probe runs once per
  browser before the first pass, and the rule decides no select in a
  browser whose probe has not held there.

## Consequences

**What it buys.** The demo's form is held to AA in all three browsers as
it was before 0.14.0, its select included, and a select's text under AA
behind the arrow -- which axe's own audit lets pass, as the planted
2.5:1 showed -- fails by name. Data's gates and this one decide a
Blueprint select by one rule.

**What it costs.**
- **A copy of another repository's gate code.** 0002 forbids copying
  upstream; this is no upstream package but a gate of a sibling
  repository, which publishes it in no package to depend on. If the two
  ever disagree, nothing here finds out: a change to Data's rule is
  ported by whoever reads Data's record, and the header of
  `gate-gradient.mjs` names the commit it was read from.
- **0178's costs, here too**: the arrow itself is measured by nothing, as
  the platform's arrow was not; an arrow drawn another way leaves the
  select undecided and the gate red until someone reads it; the probe is
  the browser's and not each select's; an axe release that renames
  `bgGradient` switches the rule off, and the gate fails closed; and the
  select is measured with its style changed for as long as axe takes.
- **One more check per state and one per browser**: 41 more in each
  browser's 8 passes, 666 where there were 625.

**What it forecloses.** Passing or skipping a text axe could not decide,
and a contrast check of the gate's own beside axe's.

## Alternatives considered

- **Importing Data's module.** Rejected: it is in no package, and a
  dependency on another repository's checkout or git history is a path
  0002 refuses; a package of gate code for two repositories would be
  formancy.ai's to publish, as `@formancy/code-style` was (0017).
- **A rule of this gate's own**, smaller, for the one select. Rejected:
  two rules for one theme's arrow, which would disagree somewhere, and
  0178 already weighed reading the pixels and computing the contrast
  here, and why each loses.
- **Leaving the select undecided until Blueprint draws its arrow another
  way.** Rejected: the gate would stay red on every pull request, or its
  check would have to be weakened, for a choice that is formancy's.
- **Every alternative 0178 weighed**, which hold here as there.
