/*
 * A page's production build of the browser host (0044), as Vite makes it by
 * default but for two things, each of which would let a package that needs
 * Node through.
 *
 * Vite does not fail on an import of a Node built-in: it puts an empty
 * module in its place and succeeds, whether the import is by name, whole,
 * for its effect alone or by `import()`, with a warning in production and
 * with none under another NODE_ENV (measured with Vite 8.4.4 on 24 December
 * 2026). A package that used one would break in the page only where it got
 * to. So the import itself is refused here, before Vite resolves it, naming
 * the file that makes it, and nothing rests on what Vite says of it.
 *
 * And Vite writes `{}` for `process.env`, so a package that read an
 * environment variable would find none and say nothing. Here the name is
 * left as it is written, and no browser has it.
 *
 * It imports Node's own module alone, so that
 * scripts/install-browser.test.mjs can build with it what it refuses.
 */
import { isBuiltin } from 'node:module'

export default {
  define: { 'process.env': 'process.env' },
  plugins: [
    {
      name: 'no-node-built-in',
      enforce: 'pre',
      resolveId(source, importer) {
        if (source.startsWith('node:') || isBuiltin(source)) throw new Error(`${String(importer)} imports ${source}, which is Node's and no browser has`)
      },
    },
  ],
}
