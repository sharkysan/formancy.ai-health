import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

/**
 * The workspace's packages as `pnpm build` wrote them, for a guard that
 * runs them and imports them by path, since the root depends on none.
 */
const repo = join(dirname(fileURLToPath(import.meta.url)), '..')

/** The entry of the package `name`, as built. */
export const builtEntry = (name) => join(repo, 'packages', name, 'dist', 'index.mjs')

/**
 * The packages `names` as built, in that order, each loaded only once the
 * one before it has been, and never by `Promise.all`.
 *
 * vitest runs a guard through a module runner of its own, which knows a
 * file it is fetching by the URL it was asked for. A guard asks for
 * health-core by its `file:` URL; a package loading beside it asks by the
 * server's. The runner then fetches it twice, and the second answer can
 * discard the module after the first has run it, and run it again. The
 * guard holds one health-core and the package another: a `Refusal` of the
 * one is no instance of the other's, and a number made by the one is none
 * the other writes. vitest's cache, `node_modules/.vitest-cache`, hides
 * it, so it comes where that is empty, as on CI, and only now and then.
 *
 * Measured on 23 December 2026 with vitest 5.1.2 and vite 8.4.4 on Windows
 * 11, the cache empty and health-core's load held back by 200 ms: loaded
 * at once, health-core ran twice in 7 of 9 runs and the guard failed in 6;
 * loaded in turn, it ran once in each of 6, and none failed.
 *
 * `load` is there for the test that holds the order.
 */
export async function importBuilt(names, load = (href) => import(href)) {
  for (const name of names) {
    if (!existsSync(builtEntry(name))) throw new Error(`packages/${name}/dist/index.mjs is not there: run pnpm build first`)
  }
  const loaded = []
  for (const name of names) loaded.push(await load(pathToFileURL(builtEntry(name)).href))
  return loaded
}
