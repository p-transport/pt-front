import { describe, expect, it } from 'vitest'
import { chooseAds } from '../../shared/utils/ad-choice'
import type { DatasetAd } from '../../shared/types/dataset'

// Made-up places and ads: what each ad slot shows for a selection.
const places = [
  { slug: 'reykjavik', region: 'capital-region' },
  { slug: 'hafnarfjordur', region: 'capital-region' },
  { slug: 'akureyri', region: 'north-iceland' },
]

const ad = (slug: string, target: { place?: string; region?: string } = {}): DatasetAd => ({
  slug,
  title: slug,
  text: `About ${slug}`,
  link: `https://example.com/${slug}`,
  image: null,
  region: target.region ?? null,
  place: target.place ?? null,
})

const slugs = (chosen: { map: DatasetAd | null; panel: DatasetAd | null }) =>
  ({ map: chosen.map?.slug ?? null, panel: chosen.panel?.slug ?? null })

describe('ad choice', () => {
  it('shows a general ad on the map when nothing is selected', () => {
    const chosen = chooseAds({ ads: [ad('airport-transfer')], places, place: null, panel: false, closed: [] })
    expect(slugs(chosen)).toEqual({ map: 'airport-transfer', panel: null })
  })
  it('puts an ad for the selected place first, its region second and a general ad last', () => {
    const ads = [ad('anywhere'), ad('capital', { region: 'capital-region' }), ad('in-reykjavik', { place: 'reykjavik' })]
    const chosen = chooseAds({ ads, places, place: 'reykjavik', panel: true, closed: [] })
    expect(slugs(chosen)).toEqual({ panel: 'in-reykjavik', map: 'capital' })
  })
  it('shows nothing when only ads for another place or region exist', () => {
    const ads = [ad('in-akureyri', { place: 'akureyri' }), ad('north', { region: 'north-iceland' })]
    const chosen = chooseAds({ ads, places, place: 'reykjavik', panel: true, closed: [] })
    expect(slugs(chosen)).toEqual({ map: null, panel: null })
  })

  it('shows an ad for a place in that place only, not elsewhere in its region', () => {
    const ads = [ad('in-reykjavik', { place: 'reykjavik', region: 'capital-region' })]
    const chosen = chooseAds({ ads, places, place: 'hafnarfjordur', panel: true, closed: [] })
    expect(slugs(chosen)).toEqual({ map: null, panel: null })
  })

  it('shows general ads only when the selection is not a place', () => {
    const ads = [ad('in-reykjavik', { place: 'reykjavik' }), ad('capital', { region: 'capital-region' }), ad('anywhere')]
    const chosen = chooseAds({ ads, places, place: null, panel: true, closed: [] })
    expect(slugs(chosen)).toEqual({ panel: 'anywhere', map: null })
  })

  it('shows only general ads for a place that is not in the dataset', () => {
    const ads = [ad('capital', { region: 'capital-region' }), ad('anywhere')]
    const chosen = chooseAds({ ads, places, place: 'atlantis', panel: true, closed: [] })
    expect(slugs(chosen)).toEqual({ panel: 'anywhere', map: null })
  })
  it('breaks a tie between equally fitting ads by title in alphabetical order', () => {
    const ads = [
      { ...ad('c'), title: 'Whale watching' },
      { ...ad('a'), title: 'Airport transfer' },
      { ...ad('b'), title: 'bike rental' },
    ]
    const chosen = chooseAds({ ads, places, place: null, panel: true, closed: [] })
    expect(slugs(chosen)).toEqual({ panel: 'a', map: 'b' })
  })
  it('leaves the slot of a closed ad empty rather than bringing up another ad', () => {
    const ads = [ad('anywhere'), ad('capital', { region: 'capital-region' }), ad('in-reykjavik', { place: 'reykjavik' })]
    const chosen = chooseAds({ ads, places, place: 'reykjavik', panel: true, closed: ['in-reykjavik'] })
    expect(slugs(chosen)).toEqual({ panel: null, map: 'capital' })
  })
})
