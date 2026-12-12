// The report's Validator section (0005, 0011): the validator gate's own
// record, held to the registers the checkout holds, and its job's run of
// the registers' test. Apart from render.mjs, which renders every other
// section, for its size.

import { CONTROL } from '../validator/pdfa.mjs'
import { table, yesNo } from './table.mjs'

/** veraPDF's run (0019): which veraPDF, how many declared PDFs it judged and the control's verdict, then a row per file. */
function pdfaLines(pdfa) {
  if (pdfa === null) return ['The validator gate recorded no veraPDF run.']
  const control = pdfa.files.find((row) => row.file === CONTROL.file)
  const judged = pdfa.files.length - (control === undefined ? 0 : 1)
  const verdict = control === undefined ? 'there is no control' : control.compliant === false ? 'the control does not comply' : 'the control complies'
  const reported = [...new Set((pdfa.reported ?? []).map((part) => part.version))].join(', ') || 'a version it did not report'
  return [
    `veraPDF ${reported}, run with --flavour ${String(pdfa.flavour)}, judged ${String(judged)} PDF${judged === 1 ? '' : 's'} the corpus declares PDF/A, and the control, the plain letter as ${CONTROL.declares}, in ${pdfa.seconds === null ? 'a time not measured' : `${String(pdfa.seconds)} s`}: ${verdict}.`,
    '',
    table(
      ['PDF', 'From', 'Declares', 'Judged against', 'Expected', 'Compliant', 'Rules passed', 'Failed rules'],
      pdfa.files.map((row) => [
        row.file,
        row.file === CONTROL.file ? 'the control' : `${String(row.from)}, in ${String(row.place)}`,
        row.declares,
        row.profile ?? 'no profile reported',
        row.expect,
        row.compliant === null ? 'not judged' : yesNo(row.compliant),
        row.passed === null || row.passed === undefined ? 'none reported' : String(row.passed),
        (row.failed ?? []).join(', ') || 'none',
      ]),
    ),
  ]
}

/** The validator gate, and its job's run of the registers' test. */
export function validatorSection({ results }) {
  const { gate, suite } = results.validator
  if (gate === null) return ['## Validator', '', 'The validator gate left no results in this run.'].join('\n')
  return [
    '## Validator',
    '',
    "The HL7 FHIR validator's verdict on the corpus (0005), and veraPDF's on every PDF the corpus declares PDF/A (0019), from the gate's own file, held to the registers the checkout holds. A resource not judged as the corpus expects, another validator or veraPDF, another register, a package loaded that is not registered, a run that was not offline, a declared PDF not compliant or a control that complies fails the run.",
    '',
    table(
      [
        'Passed',
        'Validator',
        'Java',
        'Packages registered / loaded',
        'Resources',
        'To accept',
        'Broken to refuse',
        'Not as expected',
        'Errors / warnings / information',
        'Warnings accepted by id',
        'Validator time',
      ],
      [
        [
          yesNo(gate.passed),
          String(gate.reported),
          String(gate.java ?? 'not recorded'),
          `${String(gate.registered.length)} / ${gate.loaded === null ? 'not recorded' : String(gate.loaded.length)}`,
          gate.resources,
          gate.accepted,
          gate.broken,
          gate.notAsExpected.length,
          `${String(gate.issues.errors)} / ${String(gate.issues.warnings)} / ${String(gate.issues.information)}`,
          gate.registeredWarnings.join(', ') || 'none',
          gate.seconds?.validator === undefined ? 'not measured' : `${String(gate.seconds.validator)} s`,
        ],
      ],
    ),
    '',
    ...pdfaLines(gate.pdfa),
    '',
    suite.present
      ? `The validator job's run of the registers' test: ${String(suite.passed)} of ${String(suite.tests)} passed in ${String(suite.files)} file(s), every case the gate's downloads and run let it read.`
      : "The validator job's run of the registers' test left no results here; on a machine, the guards run its every case once the gate has run there.",
  ].join('\n')
}
