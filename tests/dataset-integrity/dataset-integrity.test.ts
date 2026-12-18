import { describe, expect, it } from 'vitest'
import { checkDatasetIntegrity, formatIntegrityFaults } from '../../shared/utils/dataset-integrity'
import { cleanFixture } from './fixtures'

describe('dataset integrity check', () => {
  it('reports a segment that names a route the dataset does not have', () => {
    const { map, dataset } = cleanFixture()
    map.segments[0].routes.push('ghost')

    const faults = checkDatasetIntegrity(map, dataset)

    expect(faults).toMatchObject([{ kind: 'segment-unknown-route', subject: 's1' }])
    expect(faults[0].message).toContain('ghost')
  })

  it('reports a route that has neither a segment nor a symbol on the map', () => {
    const { map, dataset } = cleanFixture()
    map.segments[0].routes = []

    const faults = checkDatasetIntegrity(map, dataset)

    expect(faults).toMatchObject([{ kind: 'route-not-on-map', subject: 'r1' }])
  })

  it('accepts a route that is drawn only as a symbol, such as a flight', () => {
    const { map, dataset } = cleanFixture()
    map.segments[0].routes = []
    map.symbols.push({ kind: 'airport', position: { x: 0, y: 0 }, route: 'r1' })

    expect(checkDatasetIntegrity(map, dataset)).toEqual([])
  })

  it('reports a place in the dataset that has no place on the map', () => {
    const { map, dataset } = cleanFixture()
    map.places = map.places.filter((p) => p.slug !== 'b')

    const faults = checkDatasetIntegrity(map, dataset)

    expect(faults).toMatchObject([{ kind: 'place-not-on-map', subject: 'b' }])
  })

  it('reports a place on the map that the dataset does not have', () => {
    const { map, dataset } = cleanFixture()
    dataset.places = dataset.places.filter((p) => p.slug !== 'b')
    dataset.routes[0].placeSlugs = ['a']

    const faults = checkDatasetIntegrity(map, dataset)

    expect(faults).toMatchObject([{ kind: 'place-not-in-dataset', subject: 'b' }])
  })

  it('names a place label that is not matched to any place by its text', () => {
    const { map, dataset } = cleanFixture()
    map.places.push({ slug: '', label: { ...map.places[0].label, text: 'Papey' } })

    const faults = checkDatasetIntegrity(map, dataset)

    expect(faults).toMatchObject([{ kind: 'place-not-in-dataset', subject: 'Papey' }])
    expect(faults[0].message).toBe('Place label "Papey" on the map is not matched to a place in the dataset.')
  })

  it('accepts an orientation label, such as a glacier name, that is not a place', () => {
    const { map, dataset } = cleanFixture()
    map.places.push({ slug: '', orientation: true, label: { ...map.places[0].label, text: 'Hofsjökull' } })

    expect(checkDatasetIntegrity(map, dataset)).toEqual([])
  })

  it('reports a route whose place list names an unknown place', () => {
    const { map, dataset } = cleanFixture()
    dataset.routes[0].placeSlugs.push('nowhere')

    const faults = checkDatasetIntegrity(map, dataset)

    expect(faults).toMatchObject([{ kind: 'route-unknown-place', subject: 'r1' }])
    expect(faults[0].message).toContain('nowhere')
  })

  it('names the WordPress place a route lists that is not published', () => {
    const { map, dataset } = cleanFixture()
    // The plugin lists an unpublished place by its post ID.
    dataset.routes[0].placeSlugs.push('missing:412')

    const faults = checkDatasetIntegrity(map, dataset)

    expect(faults).toMatchObject([{ kind: 'route-unknown-place', subject: 'r1' }])
    expect(faults[0].message).toBe('Route "r1" lists the place with WordPress ID 412, which is not published.')
  })

  it('reports a route that has no operator', () => {
    const { map, dataset } = cleanFixture()
    dataset.routes[0].operatorSlug = ''

    const faults = checkDatasetIntegrity(map, dataset)

    expect(faults).toMatchObject([{ kind: 'route-no-operator', subject: 'r1' }])
  })

  it('reports a route whose operator is not in the dataset', () => {
    const { map, dataset } = cleanFixture()
    dataset.routes[0].operatorSlug = 'gone'

    const faults = checkDatasetIntegrity(map, dataset)

    expect(faults).toMatchObject([{ kind: 'route-no-operator', subject: 'r1' }])
    expect(faults[0].message).toContain('gone')
  })

  it('reports an operator that has no service type', () => {
    const { map, dataset } = cleanFixture()
    dataset.operators[0].serviceType = ''

    const faults = checkDatasetIntegrity(map, dataset)

    expect(faults).toMatchObject([{ kind: 'operator-no-service-type', subject: 'op' }])
  })

  it('reports an operator whose service type is not in the dataset', () => {
    const { map, dataset } = cleanFixture()
    dataset.operators[0].serviceType = 'hovercraft'

    const faults = checkDatasetIntegrity(map, dataset)

    expect(faults).toMatchObject([{ kind: 'operator-no-service-type', subject: 'op' }])
    expect(faults[0].message).toContain('hovercraft')
  })

  it('reports no faults for a map and dataset that agree', () => {
    const { map, dataset } = cleanFixture()

    expect(checkDatasetIntegrity(map, dataset)).toEqual([])
  })

  it('reports every fault at once, each named', () => {
    const { map, dataset } = cleanFixture()
    map.segments[0].routes.push('ghost')
    dataset.operators[0].serviceType = ''

    const kinds = checkDatasetIntegrity(map, dataset).map((f) => f.kind).sort()

    expect(kinds).toEqual(['operator-no-service-type', 'segment-unknown-route'])
  })

  it('prints a named list, one line per fault', () => {
    const { map, dataset } = cleanFixture()
    map.segments[0].routes.push('ghost')

    const text = formatIntegrityFaults(checkDatasetIntegrity(map, dataset))

    expect(text).toBe(
      'segment-unknown-route: Segment "s1" names route "ghost", which is not in the dataset.',
    )
  })
})
