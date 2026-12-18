import { describe, expect, it } from 'vitest'
import { searchDataset, type SearchResult } from '../../shared/utils/search'

// A small made-up dataset: what a traveller types, and what the list shows.
const data = {
  places: [
    { slug: 'hofn', title: 'Höfn' },
    { slug: 'thorshofn', title: 'Þórshöfn' },
    { slug: 'isafjordur', title: 'Ísafjörður' },
    { slug: 'reykjavik', title: 'Reykjavík' },
    { slug: 'hella', title: 'Hella' },
    { slug: 'borgarnes', title: 'Borgarnes' },
    { slug: 'laeknir', title: 'Lækjarbotnar' },
    { slug: 'blue-lagoon', title: 'Blue Lagoon' },
  ],
  operators: [
    { slug: 'straeto', title: 'Strætó' },
    { slug: 'hofn-bus', title: 'Höfn Bus Service' },
    { slug: 'east-iceland-tours', title: 'East Iceland Tours' },
  ],
}

const titles = (results: SearchResult[]) => results.map(r => r.title)

describe('search matching', () => {
  it('finds Höfn when typing "Hofn"', () => {
    expect(titles(searchDataset(data, 'Hofn'))).toContain('Höfn')
  })

  it('finds Þórshöfn when typing "thorshofn"', () => {
    expect(titles(searchDataset(data, 'thorshofn'))).toEqual(['Þórshöfn'])
  })

  it('finds Ísafjörður when typing "isafjordur"', () => {
    expect(titles(searchDataset(data, 'isafjordur'))).toEqual(['Ísafjörður'])
  })

  it('finds Strætó when typing "straeto", the æ written as ae', () => {
    expect(titles(searchDataset(data, 'straeto'))).toEqual(['Strætó'])
  })

  it('finds a place when the Icelandic letters themselves are typed', () => {
    expect(titles(searchDataset(data, 'Þórs'))).toEqual(['Þórshöfn'])
    expect(titles(searchDataset(data, 'ísa'))).toEqual(['Ísafjörður'])
  })

  it('ignores case and surrounding spaces', () => {
    expect(titles(searchDataset(data, '  REYKJAVIK '))).toEqual(['Reykjavík'])
  })

  it('shows nothing for an empty query and for one that matches nothing', () => {
    expect(searchDataset(data, '')).toEqual([])
    expect(searchDataset(data, '   ')).toEqual([])
    expect(searchDataset(data, 'zzz')).toEqual([])
  })

  it('matches the middle of a name', () => {
    expect(titles(searchDataset(data, 'lagoon'))).toEqual(['Blue Lagoon'])
  })
})

describe('search ranking', () => {
  it('lists a name that starts with the query before one that only contains it', () => {
    // "hof" begins Höfn and Höfn Bus Service, and sits inside Þórshöfn.
    const list = titles(searchDataset(data, 'hof'))
    expect(list.indexOf('Þórshöfn')).toBeGreaterThan(list.indexOf('Höfn'))
    expect(list.indexOf('Þórshöfn')).toBeGreaterThan(list.indexOf('Höfn Bus Service'))
  })

  it('lists an exact name first', () => {
    expect(titles(searchDataset(data, 'hofn'))[0]).toBe('Höfn')
  })

  it('lists a place before an operator of equal standing', () => {
    expect(searchDataset(data, 'hofn').map(r => [r.kind, r.title])).toEqual([
      ['place', 'Höfn'],
      ['operator', 'Höfn Bus Service'],
      ['place', 'Þórshöfn'],
    ])
  })

  it('lists a name with a word starting with the query before one that merely contains it', () => {
    // "tours" starts a word in East Iceland Tours; no place has it, so add one.
    const list = titles(searchDataset({
      places: [{ slug: 'a', title: 'Mountours' }, { slug: 'b', title: 'Great Tours' }],
      operators: [],
    }, 'tours'))
    expect(list).toEqual(['Great Tours', 'Mountours'])
  })

  it('orders equal matches alphabetically, ignoring accents', () => {
    const list = titles(searchDataset({
      places: [{ slug: 'a', title: 'Ölfus' }, { slug: 'b', title: 'Olafsvík' }, { slug: 'c', title: 'Oddi' }],
      operators: [],
    }, 'o'))
    expect(list).toEqual(['Oddi', 'Olafsvík', 'Ölfus'])
  })

  it('tells places and operators apart and carries the slug to go to', () => {
    expect(searchDataset(data, 'straeto')).toEqual([{ kind: 'operator', slug: 'straeto', title: 'Strætó' }])
    expect(searchDataset(data, 'borgarnes')).toEqual([{ kind: 'place', slug: 'borgarnes', title: 'Borgarnes' }])
  })

  it('shows at most the limit, best matches first', () => {
    const many = { places: Array.from({ length: 30 }, (_, i) => ({ slug: `s${i}`, title: `Stop ${String(i).padStart(2, '0')}` })), operators: [] }
    expect(searchDataset(many, 'stop', 5)).toHaveLength(5)
    expect(titles(searchDataset(many, 'stop', 5))[0]).toBe('Stop 00')
  })
})

describe('searching for a route by its number', () => {
  const withRoutes = {
    ...data,
    routes: [
      { slug: 'reykjavik-hofn', number: '52', start: 'Reykjavík', end: 'Höfn' },
      { slug: 'reykjavik-borgarnes', number: '57', start: 'Reykjavík', end: 'Akureyri' },
      { slug: 'flybus-transfer', number: 'TXL', start: 'Keflavík Airport', end: 'Reykjavík' },
      { slug: 'no-number', number: '', start: 'Hella', end: 'Höfn' },
    ],
  }

  it('finds route 52 when typing "52", named by its number and end points', () => {
    expect(searchDataset(withRoutes, '52')).toEqual([{ kind: 'route', slug: 'reykjavik-hofn', title: '52 Reykjavík – Höfn' }])
  })

  it('finds a lettered route number whatever the case', () => {
    expect(searchDataset(withRoutes, 'txl').map(r => r.slug)).toEqual(['flybus-transfer'])
  })

  it('does not list routes for a place name', () => {
    expect(searchDataset(withRoutes, 'hofn').map(r => r.kind)).not.toContain('route')
  })
})
