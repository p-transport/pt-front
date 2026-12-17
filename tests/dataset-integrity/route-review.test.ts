import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Dataset } from '../../shared/types/dataset'
import type { MapDocument } from '../../shared/types/map-document'
import { mapLines } from '../../shared/utils/selection'

// Arnór's route review of 17 Dec 2026, held against the real map document and
// the saved dataset.

const read = <T>(path: string): T => JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')) as T
const map = read<MapDocument>('data/map-document.json')
const dataset = read<Dataset>('tests/fixtures/dataset.json')
const placesOf = (slug: string) => dataset.routes.find(r => r.slug === slug)?.placeSlugs
const marksOf = (slug: string) => {
  const p = map.places.find(p => p.slug === slug)
  return p ? [p.symbol, ...(p.marks ?? [])].filter(m => m !== undefined).map(m => m.position) : []
}

describe('the route review', () => {
  it('lists the airport, not the town, on the flights to Akureyri, Egilsstaðir, Ísafjörður and Höfn', () => {
    expect(placesOf('akureyri-grimsey')).toEqual(['akureyri-airport', 'grimsey'])
    expect(placesOf('akureyri-vopnafjordur')).toEqual(['akureyri-airport', 'vopnafjordur'])
    expect(placesOf('akureyri-thorshofn')).toEqual(['akureyri-airport', 'thorshofn'])
    expect(placesOf('reykjavik-akureyri')).toEqual(['reykjavik', 'akureyri-airport'])
    expect(placesOf('reykjavik-egilsstadir')).toEqual(['reykjavik', 'egilsstadir-airport'])
    expect(placesOf('reykjavik-isafjordur')).toEqual(['reykjavik', 'isafjordur-airport'])
    expect(placesOf('reykjavik-hofn-2')).toEqual(['reykjavik', 'hofn-airport'])
  })

  it('takes the buses from Seyðisfjörður and Fellabær to Egilsstaðir Airport', () => {
    expect(placesOf('seydisfjordur-egilsstadir')).toEqual(['266', 'egilsstadir', 'egilsstadir-airport'])
    expect(placesOf('egilsstadir-fellabaer')).toEqual(['egilsstadir', 'egilsstadir-airport', 'fellabaer'])
  })

  it('starts route 91 at Egilsstaðir Airport, where its badge is drawn', () => {
    expect(placesOf('91-egilsstadir-neskaupstadur')).toEqual(['egilsstadir-airport', 'egilsstadir', 'reydarfjordur', 'eskifjordur', 'neskaupstadur'])
  })

  it('draws Akureyri Airport and Egilsstaðir Airport as places of their own, with the marks below Akureyri and above Fellabær', () => {
    expect(marksOf('akureyri-airport')).toEqual([{ x: 894.33, y: 432.82 }, { x: 899.09, y: 432.82 }])
    expect(marksOf('akureyri')).toEqual([{ x: 899.08, y: 413.44 }])
    expect(marksOf('egilsstadir-airport')).toEqual([{ x: 1261.14, y: 476.38 }, { x: 1261.14, y: 481.33 }])
    expect(marksOf('egilsstadir')).toEqual([{ x: 1284.05, y: 491.7 }])
    expect(marksOf('fellabaer')).toEqual([{ x: 1245.47, y: 496.9 }, { x: 1245.42, y: 491.66 }])
  })

  it('runs route 57 past Akranes and route 79 short of Laugar, as drawn', () => {
    expect(placesOf('reykjavik-akureyri-akureyri-reykjavik')).not.toContain('akranes')
    expect(placesOf('akureyri-husavik')).not.toContain('laugar')
  })

  it('numbers the Bláfjöll route SKI, as its drawn badge does', () => {
    expect(dataset.routes.find(r => r.slug === 'blafjoll')).toMatchObject({ number: 'SKI', title: 'SKI Reykjavík - Bláfjöll' })
    expect(map.routeBadges.filter(b => b.route === 'blafjoll').map(b => b.text)).toEqual(['SKI'])
  })

  it('spells Litli Árskógssandur crossroads as the drawing does', () => {
    expect(dataset.places.find(p => p.slug === 'litli-arsskogssandur-crossroads')?.title).toBe('Litli Árskógssandur Crossroads')
  })

  it('has no line drawn in white, which carries no route (segment-015)', () => {
    expect(map.segments.filter(s => s.style.colour === '#ffffff').map(s => s.id)).toEqual([])
  })

  it('keeps segment-118, Akureyri to its airport, drawn but not selectable, as it carries no route', () => {
    expect(map.segments.find(s => s.id === 'segment-118')?.routes).toEqual([])
    expect(mapLines(map).filter(l => l.segments.includes('segment-118'))).toEqual([])
  })
})
