import { describe, expect, it } from 'vitest'
import { segmentSelection, selectionView } from '../../shared/utils/selection'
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
        { slug: '57', number: '57', start: 'Reykjavík', end: 'Akureyri', colour: '#dd3333', mode: 'bus', oneWay: false, operator: { slug: 'straeto', title: 'Strætó' }, bookingUrl: null },
        { slug: '65', number: '65', start: 'Borgarnes', end: 'Búðardalur', colour: '#dd3333', mode: 'bus', oneWay: false, operator: { slug: 'straeto', title: 'Strætó' }, bookingUrl: null },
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
        { slug: '57', number: '57', start: 'Reykjavík', end: 'Akureyri', colour: '#dd3333', mode: 'bus', oneWay: false, operator: { slug: 'straeto', title: 'Strætó' }, bookingUrl: null },
        { slug: '65', number: '65', start: 'Borgarnes', end: 'Búðardalur', colour: '#dd3333', mode: 'bus', oneWay: false, operator: { slug: 'straeto', title: 'Strætó' }, bookingUrl: null },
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

describe('selecting a route', () => {
  it('highlights its whole run and its places, and shows its details with its places in order', () => {
    const { map, dataset } = westFixture()
    dataset.routes[1]!.bookingUrl = 'https://book.example/57'

    const view = selectionView(dataset, map, { kind: 'route', slug: '57' })

    expect(view.highlight).toEqual({
      segments: ['seg-reykjavik-borgarnes', 'seg-borgarnes-north'],
      places: ['reykjavik', 'borgarnes'],
      routes: ['57'],
    })
    expect(view.panel).toEqual({
      kind: 'route',
      slug: '57',
      number: '57',
      start: 'Reykjavík',
      end: 'Akureyri',
      colour: '#dd3333',
      mode: 'bus',
      oneWay: false,
      operator: { slug: 'straeto', title: 'Strætó' },
      operatorWebsite: 'https://www.straeto.is',
      bookingUrl: 'https://book.example/57',
      hasTickets: false,
      places: [{ slug: 'reykjavik', title: 'Reykjavík' }, { slug: 'borgarnes', title: 'Borgarnes' }],
      hiddenByFilter: false,
    })
  })

  it('says it is one-way when it runs one way only', () => {
    const { map, dataset } = westFixture()
    dataset.routes[0]!.oneWay = true

    const view = selectionView(dataset, map, { kind: 'route', slug: '65' })

    expect(view.panel).toMatchObject({ kind: 'route', number: '65', start: 'Borgarnes', end: 'Búðardalur', oneWay: true })
    expect(view.highlight.segments).toEqual(['seg-borgarnes-budardalur'])
  })

  it('says the page does not exist for an unknown slug', () => {
    const { map, dataset } = westFixture()

    const view = selectionView(dataset, map, { kind: 'route', slug: '999' })

    expect(view.highlight).toEqual({ segments: [], places: [], routes: [] })
    expect(view.panel).toEqual({ kind: 'notFound' })
  })
})

describe('selecting a route with no line on the map', () => {
  it('highlights its places only and lists them, and still appears in the lists of its places', () => {
    const { map, dataset } = westFixture()

    const view = selectionView(dataset, map, { kind: 'route', slug: 'flight-isafjordur' })
    const atIsafjordur = selectionView(dataset, map, { kind: 'place', slug: 'isafjordur' })

    expect(view.highlight).toEqual({ segments: [], places: ['reykjavik', 'isafjordur'], routes: ['flight-isafjordur'] })
    expect(view.panel).toMatchObject({
      kind: 'route',
      number: 'NRI',
      mode: 'flight',
      operator: { slug: 'icelandair', title: 'Icelandair' },
      operatorWebsite: null,
      bookingUrl: 'https://book.example/nri',
      places: [{ slug: 'reykjavik', title: 'Reykjavík' }, { slug: 'isafjordur', title: 'Ísafjörður' }],
    })
    expect(atIsafjordur.panel?.kind === 'place' && atIsafjordur.panel.routes.map(r => r.number)).toEqual(['NRI'])
  })
})

describe('selecting a route with the mode filter on', () => {
  it('shows the route but highlights nothing and says the filter hides it when its mode is off', () => {
    const { map, dataset } = westFixture()

    const view = selectionView(dataset, map, { kind: 'route', slug: '57' }, { bus: false, ferry: true, flight: true })

    expect(view.highlight).toEqual({ segments: [], places: [], routes: [] })
    expect(view.panel).toMatchObject({ kind: 'route', number: '57', hiddenByFilter: true, places: [{ slug: 'reykjavik', title: 'Reykjavík' }, { slug: 'borgarnes', title: 'Borgarnes' }] })
  })

  it('shows a route of a mode that is on as without the filter, one-way and no-line routes alike', () => {
    const { map, dataset } = westFixture()
    dataset.routes[0]!.oneWay = true
    const busesOnly = { bus: true, ferry: false, flight: false }

    const oneWay = selectionView(dataset, map, { kind: 'route', slug: '65' }, busesOnly)
    const noLine = selectionView(dataset, map, { kind: 'route', slug: 'flight-isafjordur' }, { bus: false, ferry: false, flight: true })

    expect(oneWay.highlight.segments).toEqual(['seg-borgarnes-budardalur'])
    expect(oneWay.panel).toMatchObject({ oneWay: true, hiddenByFilter: false })
    expect(noLine.highlight.places).toEqual(['reykjavik', 'isafjordur'])
    expect(noLine.panel).toMatchObject({ hiddenByFilter: false })
  })
})

describe('a stretch shared by several routes', () => {
  /** Routes 57 and 65 share a stretch, drawn as a line with a short stub at its end, and again far away. */
  function sharedFixture() {
    const fixture = westFixture()
    const line = { style: { kind: 'dashed' as const, colour: '#000', width: 1.4 }, routes: ['65', '57'] }
    fixture.map.segments.push(
      { id: 'seg-shared', geometry: 'M20 20L60 20', ...line },
      { id: 'seg-shared-stub', geometry: 'M61 20L64 20', ...line, style: { kind: 'solid', colour: '#000', width: 1.4 } },
      { id: 'seg-shared-elsewhere', geometry: 'M90 90L99 99', ...line },
    )
    return fixture
  }

  it('tapping it, or its stub, opens the stretch; tapping a line with one route selects that route', () => {
    const { map, dataset } = sharedFixture()

    expect(segmentSelection(dataset, map, 'seg-shared')).toEqual({ kind: 'stretch', segment: 'seg-shared' })
    expect(segmentSelection(dataset, map, 'seg-shared-stub')).toEqual({ kind: 'stretch', segment: 'seg-shared' })
    expect(segmentSelection(dataset, map, 'seg-borgarnes-budardalur')).toEqual({ kind: 'route', slug: '65' })
  })

  it('highlights the stretch with its stub and lists its routes under the stretch, in list order', () => {
    const { map, dataset } = sharedFixture()

    const view = selectionView(dataset, map, { kind: 'stretch', segment: 'seg-shared-stub' })

    expect(view.highlight).toEqual({ segments: ['seg-shared', 'seg-shared-stub'], places: [], routes: ['57', '65'] })
    expect(view.panel).toEqual({
      kind: 'stretch',
      segment: 'seg-shared',
      hiddenByFilter: 0,
      routes: [
        { slug: '57', number: '57', start: 'Reykjavík', end: 'Akureyri', colour: '#dd3333', mode: 'bus', oneWay: false, operator: { slug: 'straeto', title: 'Strætó' }, bookingUrl: null },
        { slug: '65', number: '65', start: 'Borgarnes', end: 'Búðardalur', colour: '#dd3333', mode: 'bus', oneWay: false, operator: { slug: 'straeto', title: 'Strætó' }, bookingUrl: null },
      ],
    })
  })

  it('says the page does not exist for an unknown segment', () => {
    const { map, dataset } = sharedFixture()

    expect(selectionView(dataset, map, { kind: 'stretch', segment: 'seg-atlantis' }).panel).toEqual({ kind: 'notFound' })
  })
})

describe('a shared stretch with the mode filter on', () => {
  function mixedFixture() {
    const fixture = westFixture()
    fixture.map.segments.push({ id: 'seg-mixed', geometry: 'M20 20L60 20', style: { kind: 'solid', colour: '#000', width: 2 }, routes: ['57', '65', 'flight-isafjordur'] })
    return fixture
  }

  it('lists only the routes of modes that are on, says how many it hides, and highlights only those', () => {
    const { map, dataset } = mixedFixture()

    const view = selectionView(dataset, map, { kind: 'stretch', segment: 'seg-mixed' }, { bus: true, ferry: true, flight: false })

    expect(view.highlight).toEqual({ segments: ['seg-mixed'], places: [], routes: ['57', '65'] })
    expect(view.panel).toMatchObject({ kind: 'stretch', hiddenByFilter: 1 })
    expect(view.panel?.kind === 'stretch' && view.panel.routes.map(r => r.number)).toEqual(['57', '65'])
  })

  it('tapping it selects the one route the filter leaves on', () => {
    const { map, dataset } = mixedFixture()

    expect(segmentSelection(dataset, map, 'seg-mixed', { bus: false, ferry: true, flight: true })).toEqual({ kind: 'route', slug: 'flight-isafjordur' })
  })

  it('lists nothing and says so when every route on it is switched off', () => {
    const { map, dataset } = mixedFixture()

    const view = selectionView(dataset, map, { kind: 'stretch', segment: 'seg-mixed' }, { bus: false, ferry: true, flight: false })

    expect(segmentSelection(dataset, map, 'seg-mixed', { bus: false, ferry: true, flight: false })).toEqual({ kind: 'stretch', segment: 'seg-mixed' })
    expect(view.highlight).toEqual({ segments: [], places: [], routes: [] })
    expect(view.panel).toEqual({ kind: 'stretch', segment: 'seg-mixed', routes: [], hiddenByFilter: 3 })
  })
})

describe('a one-way route in a list', () => {
  it('is marked one-way in the place, operator and stretch lists', () => {
    const { map, dataset } = westFixture()
    dataset.routes.find(r => r.slug === '65')!.oneWay = true

    const place = selectionView(dataset, map, { kind: 'place', slug: 'borgarnes' })
    const operator = selectionView(dataset, map, { kind: 'operator', slug: 'straeto' })
    const stretch = selectionView(dataset, map, { kind: 'stretch', segment: 'seg-borgarnes-budardalur' })

    const oneWayIn = (panel: typeof place.panel) =>
      panel && 'routes' in panel ? panel.routes.map(r => [r.slug, r.oneWay]) : null
    expect(oneWayIn(place.panel)).toEqual([['57', false], ['65', true]])
    expect(oneWayIn(operator.panel)).toEqual([['57', false], ['65', true]])
    expect(oneWayIn(stretch.panel)).toEqual([['65', true]])
  })
})

describe('the colour of a route badge in the panel', () => {
  const badge = (route: string, colour: string) =>
    ({ route, text: route, position: { x: 0, y: 0 }, width: 18, height: 12, colour })

  it('is the colour of the route\'s badge on the map, in every list and on the route\'s own panel', () => {
    const { map, dataset } = westFixture()
    map.routeBadges = [badge('65', '#c10d19'), badge('65', '#c10d19')]

    const place = selectionView(dataset, map, { kind: 'place', slug: 'borgarnes' })
    const operator = selectionView(dataset, map, { kind: 'operator', slug: 'straeto' })
    const stretch = selectionView(dataset, map, { kind: 'stretch', segment: 'seg-borgarnes-budardalur' })
    const route = selectionView(dataset, map, { kind: 'route', slug: '65' })

    const colourOf65 = (panel: typeof place.panel) =>
      panel && 'routes' in panel ? panel.routes.find(r => r.slug === '65')?.colour : undefined
    expect(colourOf65(place.panel)).toBe('#c10d19')
    expect(colourOf65(operator.panel)).toBe('#c10d19')
    expect(colourOf65(stretch.panel)).toBe('#c10d19')
    expect(route.panel).toMatchObject({ kind: 'route', colour: '#c10d19' })
  })

  it('is the dataset\'s colour for a route with no badge on the map', () => {
    const { map, dataset } = westFixture()
    map.routeBadges = [badge('65', '#c10d19')]

    const view = selectionView(dataset, map, { kind: 'route', slug: 'flight-isafjordur' })

    expect(view.panel).toMatchObject({ kind: 'route', colour: '#1B61AA' })
  })

  it('is the dataset\'s colour when the route\'s badges on the map differ in colour', () => {
    const { map, dataset } = westFixture()
    map.routeBadges = [badge('65', '#5c98d2'), badge('65', '#5c98d3')]

    const view = selectionView(dataset, map, { kind: 'route', slug: '65' })

    expect(view.panel).toMatchObject({ kind: 'route', colour: '#dd3333' })
  })
})
