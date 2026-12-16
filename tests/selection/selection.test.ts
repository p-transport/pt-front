import { describe, expect, it } from 'vitest'
import { selectionView } from '../../shared/utils/selection'
import { westFixture } from './fixtures'

describe('selecting a place', () => {
  it('rings the place, highlights the segments of the routes that serve it and lists those routes', () => {
    const { map, dataset } = westFixture()

    const view = selectionView(dataset, map, { kind: 'place', slug: 'borgarnes' })

    expect(view.highlight.places).toEqual(['borgarnes'])
    expect([...view.highlight.segments].sort()).toEqual(['seg-borgarnes-budardalur', 'seg-borgarnes-north', 'seg-reykjavik-borgarnes'])
    expect(view.panel).toEqual({
      kind: 'place',
      slug: 'borgarnes',
      title: 'Borgarnes',
      toursUrl: null,
      hiddenByFilter: 0,
      routes: [
        { slug: '57', number: '57', start: 'Reykjavík', end: 'Akureyri', colour: '#dd3333', mode: 'bus', operator: { slug: 'straeto', title: 'Strætó' }, bookingUrl: null },
        { slug: '65', number: '65', start: 'Borgarnes', end: 'Búðardalur', colour: '#dd3333', mode: 'bus', operator: { slug: 'straeto', title: 'Strætó' }, bookingUrl: null },
      ],
    })
  })

  it('lists a route with a booking link with that link, and the place\'s tours link, higher priority routes first', () => {
    const { map, dataset } = westFixture()

    const view = selectionView(dataset, map, { kind: 'place', slug: 'reykjavik' })

    expect(view.panel).toMatchObject({ kind: 'place', title: 'Reykjavík', toursUrl: 'https://tours.example/reykjavik' })
    expect(view.panel?.kind === 'place' && view.panel.routes.map(r => [r.number, r.mode, r.operator?.title, r.bookingUrl])).toEqual([
      ['NRI', 'flight', 'Icelandair', 'https://book.example/nri'],
      ['57', 'bus', 'Strætó', null],
    ])
  })
})

describe('selecting a place with no routes', () => {
  it('rings the place, highlights no segment and lists no routes, keeping the tours link', () => {
    const { map, dataset } = westFixture()

    const view = selectionView(dataset, map, { kind: 'place', slug: 'hraunfossar' })

    expect(view.highlight.places).toEqual(['hraunfossar'])
    expect(view.highlight.segments).toEqual([])
    expect(view.panel).toEqual({ kind: 'place', slug: 'hraunfossar', title: 'Hraunfossar', toursUrl: 'https://tours.example/hraunfossar', routes: [], hiddenByFilter: 0 })
  })
})

describe('selecting a place by an unknown slug', () => {
  it('highlights nothing and says the page does not exist', () => {
    const { map, dataset } = westFixture()

    const view = selectionView(dataset, map, { kind: 'place', slug: 'atlantis' })

    expect(view.highlight).toEqual({ segments: [], places: [], routes: [] })
    expect(view.panel).toEqual({ kind: 'notFound' })
  })
})

describe('selecting nothing', () => {
  it('highlights nothing and opens no panel', () => {
    const { map, dataset } = westFixture()

    const view = selectionView(dataset, map, { kind: 'none' })

    expect(view.highlight).toEqual({ segments: [], places: [], routes: [] })
    expect(view.panel).toBeNull()
  })
})

describe('selecting an operator', () => {
  it('highlights the segments of all its routes and shows its details and routes', () => {
    const { map, dataset } = westFixture()

    const view = selectionView(dataset, map, { kind: 'operator', slug: 'straeto' })

    expect([...view.highlight.segments].sort()).toEqual(['seg-borgarnes-budardalur', 'seg-borgarnes-north', 'seg-reykjavik-borgarnes'])
    expect([...view.highlight.routes].sort()).toEqual(['57', '65'])
    expect(view.highlight.places).toEqual([])
    expect(view.panel).toEqual({
      kind: 'operator',
      slug: 'straeto',
      title: 'Strætó',
      description: 'Buses around the capital area and across the country.',
      phone: '540 2700',
      website: 'https://www.straeto.is',
      logo: null,
      colour: '#dd3333',
      routes: [
        { slug: '57', number: '57', start: 'Reykjavík', end: 'Akureyri', colour: '#dd3333', mode: 'bus', operator: { slug: 'straeto', title: 'Strætó' }, bookingUrl: null },
        { slug: '65', number: '65', start: 'Borgarnes', end: 'Búðardalur', colour: '#dd3333', mode: 'bus', operator: { slug: 'straeto', title: 'Strætó' }, bookingUrl: null },
      ],
      hiddenByFilter: 0,
    })
  })
})

describe('selecting an operator with no routes', () => {
  it('highlights nothing and shows its details with no routes', () => {
    const { map, dataset } = westFixture()

    const view = selectionView(dataset, map, { kind: 'operator', slug: 'westfjords-adventures' })

    expect(view.highlight).toEqual({ segments: [], places: [], routes: [] })
    expect(view.panel).toEqual({
      kind: 'operator',
      slug: 'westfjords-adventures',
      title: 'Westfjords Adventures',
      description: 'Tours from Patreksfjörður.',
      phone: '+354 456 5006',
      website: 'https://westfjordsadventures.example',
      logo: 'https://cdn.example/westfjords-adventures.png',
      colour: '#A88BBC',
      routes: [],
      hiddenByFilter: 0,
    })
  })
})

describe('with the mode filter on', () => {
  const flightsOff = { bus: true, ferry: true, flight: false }
  const busesOff = { bus: false, ferry: true, flight: true }

  it('lists only the routes of modes that are on, and says how many it hides', () => {
    const { map, dataset } = westFixture()

    const view = selectionView(dataset, map, { kind: 'place', slug: 'reykjavik' }, flightsOff)

    expect(view.panel?.kind === 'place' && view.panel.routes.map(r => r.number)).toEqual(['57'])
    expect(view.panel?.kind === 'place' && view.panel.hiddenByFilter).toBe(1)
  })

  it('highlights only the segments of the routes that are listed', () => {
    const { map, dataset } = westFixture()
    map.segments.push({ ...map.segments[0]!, id: 'seg-flight', routes: ['flight-isafjordur'] })

    const view = selectionView(dataset, map, { kind: 'place', slug: 'reykjavik' }, flightsOff)

    expect(view.highlight.segments).toEqual(['seg-reykjavik-borgarnes', 'seg-borgarnes-north'])
    expect(view.highlight.routes).toEqual(['57'])
  })

  it('lists nothing and says so when every route at the place is switched off', () => {
    const { map, dataset } = westFixture()

    const view = selectionView(dataset, map, { kind: 'place', slug: 'borgarnes' }, busesOff)

    expect(view.highlight.places).toEqual(['borgarnes'])
    expect(view.highlight.segments).toEqual([])
    expect(view.panel).toMatchObject({ kind: 'place', title: 'Borgarnes', routes: [], hiddenByFilter: 2 })
  })

  it('keeps a place with no routes as it was', () => {
    const { map, dataset } = westFixture()

    const view = selectionView(dataset, map, { kind: 'place', slug: 'hraunfossar' }, busesOff)

    expect(view.panel).toMatchObject({ kind: 'place', routes: [], hiddenByFilter: 0 })
  })

  it('counts a car ferry as a ferry', () => {
    const { map, dataset } = westFixture()
    dataset.routes.push({ ...dataset.routes[0]!, slug: 'car-ferry', number: '', mode: 'carFerry', placeSlugs: ['akranes', 'reykjavik'] })
    const ferryOff = { bus: true, ferry: false, flight: true }

    const withFerry = selectionView(dataset, map, { kind: 'place', slug: 'akranes' })
    const withoutFerry = selectionView(dataset, map, { kind: 'place', slug: 'akranes' }, ferryOff)

    expect(withFerry.panel?.kind === 'place' && withFerry.panel.routes.map(r => r.mode)).toEqual(['carFerry'])
    expect(withoutFerry.panel?.kind === 'place' && withoutFerry.panel.routes).toEqual([])
  })

  it('dims the segments and routes of a switched-off mode when nothing is selected', () => {
    const { map, dataset } = westFixture()
    map.segments.push({ ...map.segments[0]!, id: 'seg-flight', routes: ['flight-isafjordur'] })

    const view = selectionView(dataset, map, { kind: 'none' }, flightsOff)

    expect(view.dimmed).toEqual({ segments: ['seg-flight'], routes: ['flight-isafjordur'] })
    expect(view.highlight).toEqual({ segments: [], places: [], routes: [] })
    expect(view.panel).toBeNull()
  })

  it('keeps a segment shared by routes of different modes lit while one of them is on', () => {
    const { map, dataset } = westFixture()
    map.segments.push({ ...map.segments[0]!, id: 'seg-shared', routes: ['57', 'flight-isafjordur'] })

    const view = selectionView(dataset, map, { kind: 'none' }, flightsOff)

    expect(view.dimmed.segments).not.toContain('seg-shared')
    expect(selectionView(dataset, map, { kind: 'none' }, { bus: false, ferry: true, flight: true }).dimmed.segments).not.toContain('seg-shared')
    expect(selectionView(dataset, map, { kind: 'none' }, { bus: false, ferry: true, flight: false }).dimmed.segments).toContain('seg-shared')
  })

  it('dims nothing when everything is on', () => {
    const { map, dataset } = westFixture()

    const view = selectionView(dataset, map, { kind: 'none' }, { bus: true, ferry: true, flight: true })

    expect(view.dimmed).toEqual({ segments: [], routes: [] })
  })

  it('still says the page does not exist for an unknown slug', () => {
    const { map, dataset } = westFixture()

    const view = selectionView(dataset, map, { kind: 'place', slug: 'atlantis' }, busesOff)

    expect(view.panel).toEqual({ kind: 'notFound' })
  })
})

describe('selecting an operator with the mode filter on', () => {
  it('lists none of its routes when their mode is off, says how many the filter hides and highlights nothing', () => {
    const { map, dataset } = westFixture()

    const view = selectionView(dataset, map, { kind: 'operator', slug: 'straeto' }, { bus: false, ferry: true, flight: true })

    expect(view.highlight).toEqual({ segments: [], places: [], routes: [] })
    expect(view.panel).toMatchObject({ kind: 'operator', title: 'Strætó', routes: [], hiddenByFilter: 2 })
  })

  it('keeps the routes of modes that are on', () => {
    const { map, dataset } = westFixture()

    const view = selectionView(dataset, map, { kind: 'operator', slug: 'icelandair' }, { bus: false, ferry: true, flight: true })

    expect(view.panel?.kind === 'operator' && view.panel.routes.map(r => r.number)).toEqual(['NRI'])
    expect(view.panel).toMatchObject({ hiddenByFilter: 0 })
  })
})
