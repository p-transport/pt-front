// Runs the integrity check over the map document and the dataset in every
// build and fails the build, naming each fault (spec, Testing decisions, seam 1).
// Faults on the reviewed list `data/known-integrity-faults.json` are allowed;
// a new fault fails the build, and so does a listed fault that no longer occurs.
//
// The dataset is the saved response `tests/fixtures/dataset.json` until the
// build reads the live dataset (ticket 14).

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineNuxtModule } from 'nuxt/kit'
import type { Dataset } from '../shared/types/dataset'
import type { MapDocument } from '../shared/types/map-document'
import { checkDatasetIntegrity, compareWithKnownFaults, formatIntegrityFaults, type KnownFault } from '../shared/utils/dataset-integrity'

export default defineNuxtModule({
  meta: { name: 'map-integrity' },
  setup(_options, nuxt) {
    if (nuxt.options.dev) return
    nuxt.hook('build:before', () => {
      const read = <T>(path: string) => JSON.parse(readFileSync(resolve(nuxt.options.rootDir, path), 'utf8')) as T
      const faults = checkDatasetIntegrity(read<MapDocument>('data/map-document.json'), read<Dataset>('tests/fixtures/dataset.json'))
      const { unexpected, resolved } = compareWithKnownFaults(faults, read<KnownFault[]>('data/known-integrity-faults.json'))
      const report: string[] = []
      if (unexpected.length) report.push(`${unexpected.length} integrity fault(s) between the map document and the dataset:`, formatIntegrityFaults(unexpected))
      if (resolved.length) report.push(`${resolved.length} known fault(s) no longer occur; remove them from data/known-integrity-faults.json:`, ...resolved.map((k) => `${k.kind}: ${k.subject}`))
      if (report.length) throw new Error(report.join('\n'))
      console.info(`Map integrity: no faults beyond the ${faults.length} known ones.`)
    })
  },
})
