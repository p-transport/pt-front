import { describe, expect, it } from 'vitest'
import { checkDatasetIntegrity, compareWithKnownFaults } from '../../shared/utils/dataset-integrity'
import { cleanFixture } from './fixtures'

describe('known faults', () => {
  it('reports a fault that is not on the known-faults list', () => {
    const { map, dataset } = cleanFixture()
    map.segments[0].routes.push('ghost')

    const result = compareWithKnownFaults(checkDatasetIntegrity(map, dataset), [])

    expect(result.unexpected).toMatchObject([{ kind: 'segment-unknown-route', subject: 's1' }])
    expect(result.resolved).toEqual([])
  })

  it('accepts a fault that is on the list', () => {
    const { map, dataset } = cleanFixture()
    map.segments[0].routes.push('ghost')
    const known = [{ kind: 'segment-unknown-route' as const, subject: 's1', reason: 'Route is added later.' }]

    expect(compareWithKnownFaults(checkDatasetIntegrity(map, dataset), known)).toEqual({ unexpected: [], resolved: [] })
  })

  it('reports a listed fault that no longer occurs, so the list cannot go stale', () => {
    const { map, dataset } = cleanFixture()
    const known = [{ kind: 'route-not-on-map' as const, subject: 'r1', reason: 'Not drawn yet.' }]

    const result = compareWithKnownFaults(checkDatasetIntegrity(map, dataset), known)

    expect(result.resolved).toEqual(known)
    expect(result.unexpected).toEqual([])
  })
})
