/**
 * The demo's page (0012, 0038): a synthetic referral, its fields beside
 * what the packages make of it, in the visitor's browser. Nothing is
 * fetched or stored, and nothing typed is written into the address: the
 * answers live in formancy's engine for as long as the page is open.
 */
import { useEffect, useMemo, useState } from 'react'
import { ErrorBoundary } from './error-boundary.js'
import type { Sample } from './exports.js'
import type { Facts } from './facts.js'
import { About, Footer } from './notices.js'
import { Workbench } from './workbench.js'
import { WORDS, type Language } from './words/index.js'

export interface DemoProps {
  readonly sample: Sample
  /** The letter's PDF/A-2b render, the bytes the build carried, which the page attaches. */
  readonly pdf: Uint8Array
  /** The letter's plain render, which the page declares PDF/A-2b on purpose. */
  readonly plain: Uint8Array
  readonly facts: Facts
  /** The language the page opens in. */
  readonly language: Language
}

export function Demo({ sample, pdf, plain, facts, language: opening }: DemoProps) {
  const [language, setLanguage] = useState<Language>(opening)
  const [covered, setCovered] = useState(false)
  const letters = useMemo(() => ({ pdf, plain }), [pdf, plain])
  const words = WORDS[language]
  useEffect(() => {
    document.documentElement.lang = language
    document.title = words.title
  }, [language, words.title])
  const about = <About words={words} facts={facts} covered={covered} />
  return (
    <div className={covered ? 'page covered' : 'page'}>
      <a className="skip" href="#demo" inert={covered}>
        {words.skip}
      </a>
      <ErrorBoundary
        // What covered the page went with what threw, and the page takes the keyboard again.
        onFailed={() => setCovered(false)}
        fallback={
          <main id="demo" tabIndex={-1}>
            <h1>{words.title}</h1>
            <p className="failed" role="alert">
              {words.broken}
            </p>
            {about}
          </main>
        }
      >
        <Workbench
          sample={sample}
          letters={letters}
          facts={facts}
          language={language}
          onLanguage={setLanguage}
          covered={covered}
          onCovered={setCovered}
          words={words}
        >
          {about}
        </Workbench>
      </ErrorBoundary>
      <Footer words={words} facts={facts} covered={covered} />
    </div>
  )
}
