import { pathToFileURL } from 'node:url'
import { describe, expect, test } from 'vitest'
import { builtEntry, importBuilt } from './built-packages.mjs'

/**
 * The built packages a guard reads are loaded one after another
 * (`scripts/built-packages.mjs` says why). Held on the order of the loads,
 * with a loader of the test's own: the failure it prevents needs an empty
 * vitest cache and a slow machine, so a case that waited for it would pass
 * on the run that mattered.
 */
describe('the packages as built', () => {
  // Two packages loading at once can each ask for health-core, and vitest
  // then runs it twice: a refusal health-ch throws is no `core.Refusal`,
  // and a guard fails, now and then, on a repository with nothing wrong.
  test('are loaded one after another, in the order asked for', async () => {
    const events = []
    const load = async (href) => {
      events.push(`start ${href}`)
      await new Promise((resolve) => setTimeout(resolve, 1))
      events.push(`end ${href}`)
      return { href }
    }
    const names = ['health-core', 'health-document', 'health-ch']
    const hrefs = names.map((name) => pathToFileURL(builtEntry(name)).href)
    expect(await importBuilt(names, load)).toEqual(hrefs.map((href) => ({ href })))
    expect(events).toEqual(hrefs.flatMap((href) => [`start ${href}`, `end ${href}`]))
  })

  // Without a build the import fails on a path, and says nothing of what to
  // run; and a package loaded before the missing one is a guard half set up.
  test('are refused by name before any is loaded, where one is not built', async () => {
    const loaded = []
    const load = (href) => Promise.resolve(loaded.push(href))
    await expect(importBuilt(['health-core', 'health-nowhere'], load)).rejects.toThrow(
      'packages/health-nowhere/dist/index.mjs is not there: run pnpm build first',
    )
    expect(loaded).toEqual([])
  })
})
