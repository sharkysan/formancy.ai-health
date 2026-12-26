import { describe, expect, test } from 'vitest'
import { LICENSE_FIELD } from '../verify-licenses.mjs'
import { pinsOf, sha256 } from './pins.mjs'
import { decide, integrityOf, publishOrder, toPublish } from './publish.mjs'
import { packageTarball } from './test-archive.mjs'

/**
 * What the publish job decides before it calls npm, as in formancy.ai-report
 * and formancy.ai-data (its 0035): the order the tarballs go in, from their
 * own manifests, and what a version already on the registry means. Pure; the
 * call to npm is the publish job's, which by 26 December 2026 had published
 * 0.1.0, 0.2.0 and 0.3.0, and never run over a version the registry already
 * held, and RELEASING.md says so.
 */
const manifest = (name, dependencies = {}) => ({ name, manifest: { name, version: '0.1.0', dependencies } })
const PACKAGES = [
  manifest('@formancy/health-report', { '@formancy/health-ch': '0.1.0', '@formancy/report-render-pdf': '0.1.0' }),
  manifest('@formancy/health-ch', { '@formancy/health-questionnaire': '0.1.0', '@formancy/health-document': '0.1.0', '@formancy/health-core': '0.1.0' }),
  manifest('@formancy/health-document', { '@formancy/health-core': '0.1.0' }),
  manifest('@formancy/health-questionnaire', { '@formancy/health-core': '0.1.0', '@formancy/spec': '0.5.0' }),
  manifest('@formancy/health-core'),
]

describe('publishOrder', () => {
  // A package published before what it depends on is, for as long as the
  // gap lasts, a version npm serves that nobody can install.
  test('puts each package after the ones it depends on: health-core first, health-report last', () => {
    const order = publishOrder(PACKAGES)
    expect(order[0]).toBe('@formancy/health-core')
    expect(order.at(-1)).toBe('@formancy/health-report')
    for (const { name, manifest: declared } of PACKAGES) {
      for (const dependency of Object.keys(declared.dependencies).filter((entry) => order.includes(entry))) {
        expect(order.indexOf(dependency), `${dependency} before ${name}`).toBeLessThan(order.indexOf(name))
      }
    }
  })

  // A cycle has no order to publish in.
  test('refuses a cycle', () => {
    expect(() => publishOrder([manifest('a', { b: '1' }), manifest('b', { a: '1' })])).toThrow(/cycle: a, b/)
  })
})

describe('decide', () => {
  const bytes = Buffer.from('a tarball')
  const tarball = { name: '@formancy/health-core', version: '0.1.0', integrity: integrityOf(bytes) }

  // A re-run of the publish job finds what the first run published; the
  // same bytes are skipped, so the run can go on to the GitHub release.
  test('publishes a version npm does not have, and skips one it holds with these bytes', () => {
    expect(decide(tarball, undefined)).toBe('publish')
    expect(decide(tarball, tarball.integrity)).toBe('skip')
  })

  // A version is published once. Skipping on the version alone would call a
  // release done whose npm bytes are not the ones the gates ran.
  test('refuses a version npm holds with other bytes', () => {
    expect(() => decide(tarball, integrityOf(Buffer.from('other bytes')))).toThrow(
      /@formancy\/health-core@0\.1\.0 is on npm as sha512-.+, not as this tarball's sha512-/,
    )
  })

  // The integrity the registry records is `sha512-` and the base64 digest of
  // the tarball's bytes; a hex digest, or another hash, would never equal
  // npm's, and a re-run would refuse every version the first run published.
  test('computes the integrity in the form npm records', () => {
    expect(integrityOf(Buffer.alloc(0))).toBe('sha512-z4PhNX7vuL3xVChQ1m2AB9Yg5AULVxXcg/SpIdNs6c5H0NE8XYXysP+DGNKHfuwvY7kxvUdBeoGlODJ6+SfaPg==')
  })
})

describe('toPublish', () => {
  /** Two tarballs, the report of the run that installed them, and what `check` pinned of all three. */
  function release() {
    const tarballs = [
      {
        path: 'release-tarballs/formancy-health-document-0.1.0.tgz',
        bytes: packageTarball({
          name: '@formancy/health-document',
          version: '0.1.0',
          license: LICENSE_FIELD,
          dependencies: { '@formancy/health-core': '0.1.0' },
        }),
      },
      {
        path: 'release-tarballs/formancy-health-core-0.1.0.tgz',
        bytes: packageTarball({ name: '@formancy/health-core', version: '0.1.0', license: LICENSE_FIELD }),
      },
    ]
    const report = {
      problems: [],
      subject: { version: '0.1.0', release: 'v0.1.0', commit: 'c0ffee', run: { id: '42' } },
      results: { install: { tarballs: tarballs.map(({ path, bytes }) => ({ file: path.slice('release-tarballs/'.length), sha256: sha256(bytes) })) } },
    }
    const files = [{ path: 'release-report/release-report.json', bytes: Buffer.from(JSON.stringify(report)) }, ...tarballs]
    return { files, report, checked: JSON.stringify(pinsOf(files)), release: 'v0.1.0', version: '0.1.0', commit: 'c0ffee', runId: '42' }
  }

  // What reaches npm is in dependency order, and is what was checked.
  test('gives the checked tarballs in the order they publish in', () => {
    expect(toPublish(release()).map((entry) => `${entry.name}@${entry.version}`)).toEqual(['@formancy/health-core@0.1.0', '@formancy/health-document@0.1.0'])
  })

  // The npm step publishes for good; it refuses on its own account, before the
  // first `npm publish`, a tarball check did not pin and a report that is not
  // this run's, green and whole, so a step added before it cannot hand it
  // something else.
  test('refuses a tarball the check job did not check, an empty pin, and a report of another run', () => {
    const swapped = release()
    swapped.files[2] = {
      ...swapped.files[2],
      bytes: packageTarball({ name: '@formancy/health-core', version: '0.1.0', license: LICENSE_FIELD, description: 'other' }),
    }
    expect(() => toPublish(swapped)).toThrow(/release-tarballs\/formancy-health-core-0\.1\.0\.tgz is not the file the check job checked/)
    expect(() => toPublish({ ...release(), checked: '' })).toThrow(/the check job pinned no file/)
    expect(() => toPublish({ ...release(), commit: 'decaf' })).toThrow(/the report is of commit c0ffee, not decaf/)
  })

  // check held each tarball to the install gate's record in the report; a
  // report and tarballs swapped together after check would agree with each
  // other and not with the pin, and a report swapped alone would not agree
  // with the tarballs. Either is refused here, whatever check found.
  test('refuses a tarball whose sha256 is not the one the report says the install gate installed', () => {
    const inputs = release()
    inputs.report.results.install.tarballs[0].sha256 = 'f'.repeat(64)
    expect(() => toPublish(inputs)).toThrow(
      /formancy-health-document-0\.1\.0\.tgz is not the tarball the install gate installed and ran: sha256 [0-9a-f]{64}, recorded f{64}/,
    )
  })
})
