/*
 * The browser host's program under Node (0044), from the tarballs as npm
 * unpacked them and bundled by nothing: what it made goes to made.txt,
 * which each browser is held to, byte for byte. JavaScript, because the
 * project has none of Node's types.
 */
import { writeFileSync } from 'node:fs'
import { made } from './made.ts'

const text = await made()
writeFileSync(new URL('made.txt', import.meta.url), text)
console.log(`ok: Node ${process.versions.node} made ${String(text.split('\n').length)} texts of ${String(Buffer.byteLength(text))} bytes`)
