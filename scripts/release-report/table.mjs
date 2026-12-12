// The Markdown the report's sections are written in: a value as code, a
// table and its cells, and a flag as yes or no -- one spelling for every
// section, scripts/release-report/render.mjs's and render-validator.mjs's.

/** `text` as inline code. */
export const code = (text) => `\`${text}\``

/** `text` as a table cell: a pipe escaped and a line break a space, so that a value never splits its row. */
export const cell = (text) =>
  String(text ?? '')
    .replaceAll('|', '\\|')
    .replaceAll('\n', ' ')

/** A Markdown table of `head` and `rows`, every cell through `cell`. */
export const table = (head, rows) =>
  [`| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`, ...rows.map((row) => `| ${row.map(cell).join(' | ')} |`)].join('\n')

/** A flag as the report says it. */
export const yesNo = (value) => (value ? 'yes' : 'no')
