import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Dataset } from '../../shared/types/dataset'
import type { MapDocument } from '../../shared/types/map-document'
import { checkDatasetIntegrity, compareWithKnownFaults, type KnownFault } from '../../shared/utils/dataset-integrity'

const read = <T>(path: string): T => JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')) as T

describe('the real map document against the saved dataset', () => {
  it('has no faults other than the reviewed known faults, and every known fault still occurs', () => {
    const map = read<MapDocument>('data/map-document.json')
    const dataset = read<Dataset>('tests/fixtures/dataset.json')
    const known = read<KnownFault[]>('data/known-integrity-faults.json')

    const { unexpected, resolved } = compareWithKnownFaults(checkDatasetIntegrity(map, dataset), known)

    expect(unexpected).toEqual([])
    expect(resolved).toEqual([])
  })

  it('gives a reason for every known fault', () => {
    const known = read<KnownFault[]>('data/known-integrity-faults.json')

    expect(known.filter((k) => !k.reason.trim())).toEqual([])
  })
})
