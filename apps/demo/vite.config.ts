import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { headersFor } from '../../scripts/demo-headers.mjs'
import { thirdPartyNotices } from '../../scripts/third-party-notices.mjs'
import { DEMO_MODULES, demoModules } from './src/build/plugin.ts'

/**
 * The demo, built with Vite and React, and handed the corpus's referral,
 * the letter's PDF and the facts it states by its own plugin
 * (src/build/plugin.ts), read in Node when the page is built.
 */
export default defineConfig({
  // Relative, so one build is right wherever it is served: at the root of
  // `vite preview` for `pnpm demo`, and under formancy.ai's /health/, where
  // the demo is (formancy.ai-report 0018 found Vite's default /assets/…
  // answered by formancy.ai's own site there). The dev server takes it as /.
  base: './',
  plugins: [
    react(),
    demoModules(),
    // dist/THIRD-PARTY-NOTICES.txt, which the page's footer links: every
    // package the build bundles, with the licence and notice files it
    // ships, each under a licence the repository's policy allows; a package
    // with no licence text or another licence, or code the plugin cannot
    // place, stops the build (formancy.ai-data 0046). The demo's modules are
    // the corpus's synthetic data and the facts, this repository's own.
    thirdPartyNotices({ ownModules: DEMO_MODULES }),
  ],
  // Fail rather than wander to the next free port: an address nobody was
  // told about is worse than an error. 4390 to 4393 are formancy.ai-data's
  // and 4394 formancy.ai-report's Studio, on a machine that runs them all.
  server: { port: 4395, strictPort: true },
  // `pnpm demo` serves the build under the headers the deploy writes for
  // formancy.ai, for the address `vite preview` serves it at instead: the
  // policy admits the build's scripts, styles and faces from that address
  // alone, so the page opened at another name of the same machine --
  // 127.0.0.1 -- runs no script. The dev server gets none: its client is
  // an inline script that opens a WebSocket, which the policy refuses.
  preview: { port: 4395, strictPort: true, headers: headersFor('http://localhost:4395/') },
  build: {
    // What @formancy/themes' README asks of a bundler: the first releases
    // with both :dir() and color-mix(), so Lightning CSS keeps every
    // :dir(rtl) as written rather than turning it into a list of languages.
    cssTarget: ['chrome120', 'edge120', 'firefox113', 'safari16.4', 'ios16.4'],
    // A face under Vite's 4 kB would become a data: URL, which the policy's
    // `font-src`, the build's assets alone, refuses: every asset is a file
    // of the build.
    assetsInlineLimit: 0,
    // Measured with `vite build` (Vite 8.3.4) on 2026-10-19, its source map
    // read for which package each byte came from, with formancy 0.6.0 and
    // its room (0015): the page is one chunk of 765.31 kB minified,
    // 226.39 kB gzipped, as Vite reports it -- react-dom 207.1 kB,
    // @formancy/spec 194.8 kB, the CEL interpreter 82.1 kB, formancy's
    // renderer, engine and expressions 108.0 kB, the four health packages
    // and health-corpus's documents 61.6 kB, and 89.5 kB of the page's
    // own, the letter's PDF as base64 among it. formancy 0.6.0 added
    // 8.1 kB to the 757.21 kB of 0.5.0's, measured the day before (0013);
    // the room adds no script. On 2026-12-12 the chunk was 767.11 kB
    // (226.98 kB gzipped) before the page carried the letter twice, and
    // 799.11 kB (231.24 kB gzipped) after (0019): 32.00 kB more, of which
    // 30.9 kB is the PDF/A-2b render's 23,183 bytes as base64, beside the
    // plain one the page declares PDF/A-2b on purpose. On 2026-12-20, with
    // formancy 0.15.0 (0020), it is 922.39 kB (263.19 kB gzipped), 123.28 kB
    // more, each package's bytes read from the source maps of this build
    // and main's that day: @formancy/spec 269.5 kB, 74.6 kB more, and
    // formancy's renderer, engine and expressions 155.2 kB, 47.2 kB more;
    // the Italian words for formancy's counts and errors are 0.5 kB. On
    // 2026-12-24 the workbench (0038) makes it 948.41 kB, all of what it
    // adds the page's own: no dependency came with it. A visitor's own form
    // (0039) makes it 968.35 kB the same day, its words in four languages
    // among it, again with no new dependency, and two versions compared
    // (0040) 986.29 kB; the program beside the results (0041) makes it
    // 989.96 kB. On 2026-12-25 it is 995.08 kB with the observations
    // health-questionnaire takes out (0043, 0045, 0046), and 1021.56 kB with
    // the measurements that show them, their form and their words in four
    // languages (0047); formancy 0.17.0 (0042) makes it 1026.18 kB, and a
    // visitor's own form said to have observations (0048) 1053.82 kB. On
    // 2026-12-27 what the examples show and what a refusal asks for, in four
    // languages (0050), make it 1070.41 kB. The limit leaves about 5 kB over
    // the last measurement, so a dependency that grows still warns.
    chunkSizeWarningLimit: 1075,
  },
})
