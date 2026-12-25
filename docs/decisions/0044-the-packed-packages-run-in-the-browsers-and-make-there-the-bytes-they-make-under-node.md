# 0044 — Run the packed packages in the browsers too: a third project of the install gate, a page's, type-checked with no Node type, bundled by the demo's Vite with every Node built-in refused, and held in Chromium, Firefox and WebKit to the bytes the same program makes under Node

- **Status:** accepted
- **Date:** 2026-12-24
- **Deciders:** Daniel Bacher
- **Verified by:** the install gate itself, `pnpm test:e2e:install`, in the
  `install` job, on every pull request and before every release; and
  - **`scripts/install-browser.test.mjs`** (`pnpm test:repo`) -- what the
    page's project is given: the tarballs alone, the DOM's types and none
    of Node's, the exact Vite the demo is built with, and a step for every
    browser of `scripts/browsers.mjs`; what its build refuses, each way a
    package can import a Node built-in built with that Vite and refused,
    and the same package built under Vite's own defaults, which let it
    through; how two texts are compared, nothing of what they say told;
    that the page is answered from its build alone; and that the program
    imports every published package and the corpus.
  - **`scripts/workflows.test.mjs`** -- the `install` job installs every
    browser of `BROWSERS`, and WebKit's system libraries, before the gate,
    on the `browser` job's image, and narrows none.
  - **`scripts/release-report/report.test.mjs`** and
    **`render.test.mjs`** -- a run whose record leaves the page out of a
    browser, or ran it in another browser than its step names, in another
    build than Playwright pins or by another Playwright, fails; the report
    says which browsers the packed packages ran in, or that none did.

  Run on 24 December 2026 on Windows 11, under Node 26.15.1 and Node
  22.24.0, the lowest major a host may run: 58 texts of 629,315 bytes, the
  same in Chromium 160.0.8195.19 and Firefox 162.0 as under either Node. With
  the observations of
  [0043](0043-the-answers-a-host-says-are-observations-are-taken-out-of-a-completed-response-each-by-its-code-and-in-its-unit.md)
  in the corpus, run again the same day under Node 26.15.1: 74 texts of
  645,812 bytes, the same in both. And on GitHub's runner that day, in the
  first run of the pull request: the same 74 texts and bytes under Node
  22.23.5, in Chromium 160.0.8195.19, in Firefox 162.0 and in WebKit 27.2.

  Watched failing that day, faults planted one at a time, each file put back
  and its SHA-256 compared. Nine with the whole gate run on each: in the
  built packages, a `node:crypto` import that was used and a `node:fs` one
  that nothing calls, each refused by the build, naming the file; a `Buffer`
  in a declaration, refused by the page's type-check, where the two Node
  projects passed it; a `Buffer` reached through `globalThis`, an
  environment variable read and a request to another address, each failing
  the page; one Questionnaire's title written otherwise in a browser, found
  by its file's name; and, in the gate, Node's types in the page's project,
  and a program that never ends. And 25 in what the guards above hold, the
  plan, the build's config, the comparison, the workflow and the report,
  each failing the case that names it.

  **Not mechanically enforced:** that a path the corpus does not take runs
  in a browser. The typecheck refuses a Node global named in a package's
  source ([§2](../architecture/02-constraints.md#technical-constraints)),
  and nothing sees one reached by a cast that no run comes to.

## Context

- Every gate that ran the packed packages ran them under Node, so the README
  claimed no other engine, and the release gate G1 stood open for it. The
  demo's browser gate runs the packages in three browsers
  ([0014](0014-the-demos-browser-gate-runs-in-chromium-firefox-and-webkit-and-each-fact-the-browsers-disagree-on-is-named-and-held.md)),
  as the workspace builds them: through a symlink to a package's directory,
  with every tool of the workspace beside it, on the demo's inputs alone.
- A vendor's form is filled in a browser, and its export may be made there.
- [formancy.ai-report 0015](https://github.com/sharkysan/formancy.ai-report/blob/main/docs/decisions/0015-the-getting-started-guide-is-compiled-and-run-by-the-install-gate.md)'s
  install gate has a project per kind of host, and bundles for a browser with
  esbuild what a page would import. It runs none of it in one.
- **What Vite does with a Node built-in.** It puts an empty module in its
  place and succeeds. Measured with Vite 8.4.4 on 24 December 2026, on a
  dependency that imports one by name, whole, for its effect alone and by
  `import()`: exit 0 each time, with a warning in production and none under
  another `NODE_ENV`. `process.env` it writes as `{}`. A gate that bundled
  with its defaults would have passed a package that needs Node.

## Decision

- **A third project of the install gate, `browser`**, beside `node` and
  `guide` (`scripts/install-hosts.mjs`): the tarballs, installed by npm, and
  no Node type, which the gate refuses to find there. Its program is
  type-checked with `skipLibCheck` off against the DOM's types, its imports
  resolved as a bundler resolves them.
- **One program, run three ways.** Under Node, from the tarballs as npm
  unpacked them, through no bundler; and bundled, in each browser. What it
  makes is one text, and a browser's must be Node's, byte for byte.
- **What it makes is the validator gate's corpus**, by the corpus's own
  modules, copied in beside it and handed the tarballs' packages, the
  letter's two registered PDFs among them: every field type, rule, answer
  type and resource type the packages map, which
  `scripts/validator/corpus.test.mjs` holds the corpus to, and no second set
  of forms to keep. Each resource is read back and written again where it is
  made. Beside it, a PDF read from a `Blob`, as a page holds one, and each
  package's refusal, caught as health-core's `Refusal`.
- **Bundled by the Vite the demo is built with**, at the version the
  lockfile installed, read from there and typed nowhere, with Vite's
  defaults but for two things: an import of a Node built-in is refused where
  it stands, resting on nothing Vite says of it, and `process.env` is left as
  written, which no browser has.
- **In every browser of `scripts/browsers.mjs`**, driven by the workspace's
  Playwright, which is never installed in the project. The page is answered
  from its build's files, by no server; a request for anything else is
  refused, and fails the run, as anything the page throws or logs as an
  error does. `FORMANCY_BROWSERS` narrows a run and WebKit runs on Linux
  alone, as 0014 decides for the demo's gate; a browser left out is a step
  the record says was not done.
- **In CI, all three in the `install` job**, not in the `browser` job's legs,
  which have them installed. The files a browser runs are then the files a
  release publishes, in one record, and the report needs no second one to
  hold to them. The job installs the browsers and WebKit's system libraries
  first, on the `browser` job's image, and caches none.
- **The release report** reads the browsers from that record, holds each to
  the plan and to Playwright's pin, and says in every run which browsers the
  packed packages ran in.

## Consequences

**What this buys.** What the README says of browsers is what a gate shows, on
the tarballs npm receives. A package that came to need Node, or that wrote
other bytes in one engine, fails the pull request that brings it. G1 stays
open for one reason in place of two.

**What it costs.**

- **It shows one program in three builds.** Chromium's headless shell,
  Firefox and WebKit's Linux port as Playwright builds them, bundled by one
  Vite: not Safari, not a phone, not webpack, esbuild or a page that bundles
  nothing, and not a path the corpus does not take. What a browser makes is
  held to Node's bytes, and only the corpus's own run under the validator.
- **The job a release's tarballs come from waits on more.** On a desktop
  (Windows 11, Node 26.15.1, three runs on 24 December 2026) the page adds
  17 to 22 s to the gate's 31 to 38 s, in Chromium and Firefox. In CI the job
  took 25 to 34 s in the last four runs on `main` that day; before the gate
  it now downloads three browsers, which took the last three runs of
  `release.yml`, whose legs restore no cache, 13 to 21 s together, and
  WebKit's libraries, which took WebKit's leg 31 to 47 s in those four runs.
  Its first run on a runner took 117 s: 13 s for the browsers, 41 s for
  WebKit's libraries and 32 s for the gate, WebKit's page among it. WebKit's
  leg took 140 to 157 s in those four runs.
- **apt, in two jobs of every run and every release.** It has hung before
  (0014); the step is bounded, and the remedy is a rerun.
- **A contributor's `pnpm test:e2e:install` needs Playwright's browsers**,
  and says how to download the one that is missing. Off Linux it runs two.
- **A new published package is imported by the page's program**, or the guard
  fails; and a corpus module that came to import something else fails the
  gate until it is copied in too.
- **The build is stricter than a host's.** A dependency that imported a Node
  built-in it never uses in a page would run there with Vite's defaults, and
  is refused here.

**What it forecloses.** A published package that needs Node, without a
decision that says so and gives it a host of its own.

## Alternatives considered

- **In the legs of the `browser` job**, each running the gate's page in its
  browser. No second download and no second apt; but each leg would pack
  tarballs of its own, which are not the files a release publishes, and
  install them, and the report would have four records of one gate to hold to
  each other.
- **The bundle made in `install` and handed to the legs.** The files would be
  the release's; every leg would wait for the `install` job, and a red one
  would leave the demo's gate unrun in all three.
- **esbuild, as Report's.** It refuses a Node built-in by itself, and tsx
  brings it. The demo ships what Vite bundles, and the version is already
  pinned; a second bundler would say less about what a page here runs.
- **Vite's warning made an error.** This record's first config did that, and
  its test found it refusing nothing: Vite warns of a built-in only in
  production, and vitest's `NODE_ENV` is another.
- **A small program of the gate's own.** It would have held for the few
  resources it made, and been one more synthetic referral to keep.
- **jsdom.** It is Node, with Node's engine and Node's globals beside it.
- **Playwright in the project**, installed by npm. A tool there can bring
  what a browser host does not have, and two Playwrights pin two sets of
  browsers.

## Older records

- [0011](0011-a-release-report-is-derived-from-the-run-that-gated-it.md) still
  decides the install gate's two other projects and that the report holds
  each to its plan; its gate has a third, and G1's reason is shorter. Read
  again and stamped, its Status line naming this record.
- [0014](0014-the-demos-browser-gate-runs-in-chromium-firefox-and-webkit-and-each-fact-the-browsers-disagree-on-is-named-and-held.md)
  still decides which browsers the gates run in, how a run is narrowed and
  that the demo's gate runs a leg each; that no gate runs the packed packages
  in a browser holds no longer. Read again and stamped, its Status line
  naming this record.
