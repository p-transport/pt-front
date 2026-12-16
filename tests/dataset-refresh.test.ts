import { describe, expect, it } from 'vitest'
import { refreshedDataset } from '../shared/utils/dataset-refresh'
import type { Dataset } from '../shared/types/dataset'

const dataset = (version: string): Dataset => ({
  version,
  places: [{ slug: 'hofn', title: 'Höfn', region: 'east', toursUrl: null }],
  routes: [],
  operators: [],
  serviceTypes: [],
  regions: [],
  ads: [],
  options: { pdfLinks: [], pdfHeading: '', infoLink: { title: '', url: '' } },
})

describe('the dataset after the live refresh', () => {
  it('is the fresh one when its version differs', () => {
    const fresh = dataset('b')
    expect(refreshedDataset(dataset('a'), fresh)).toBe(fresh)
  })

  it('stays the embedded one when the version is the same', () => {
    const embedded = dataset('a')
    expect(refreshedDataset(embedded, dataset('a'))).toBe(embedded)
  })

  it('stays the embedded one when a list is missing or not a list', () => {
    const embedded = dataset('a')
    const { routes: _, ...noRoutes } = dataset('b')
    expect(refreshedDataset(embedded, noRoutes)).toBe(embedded)
    expect(refreshedDataset(embedded, { ...dataset('b'), ads: null })).toBe(embedded)
    expect(refreshedDataset(embedded, { ...dataset('b'), operators: {} })).toBe(embedded)
  })

  it('stays the embedded one when the options or the version are missing', () => {
    const embedded = dataset('a')
    expect(refreshedDataset(embedded, { ...dataset('b'), options: null })).toBe(embedded)
    expect(refreshedDataset(embedded, { ...dataset('b'), options: { pdfLinks: 'x', infoLink: {} } })).toBe(embedded)
    expect(refreshedDataset(embedded, { ...dataset('b'), version: 7 })).toBe(embedded)
  })

  it('stays the embedded one when the answer is not an object', () => {
    const embedded = dataset('a')
    expect(refreshedDataset(embedded, null)).toBe(embedded)
    expect(refreshedDataset(embedded, 'Error')).toBe(embedded)
  })
})
