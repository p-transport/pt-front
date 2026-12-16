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
    expect(view.panel).toEqual({ kind: 'place', slug: 'hraunfossar', title: 'Hraunfossar', toursUrl: 'https://tours.example/hraunfossar', routes: [] })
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
    })
  })
})
