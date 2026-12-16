// Ad choice (spec, "Site"): which ad each of the two slots shows. Pure, so
// the tests and the page read the same answer.
//
// - An ad for the selected place comes first, then an ad for that place's
//   region, then a general ad. An ad for another place or region never shows.
//   An ad with a place is for that place only, whatever region it also names.
// - A selection that is not a place (a route, an operator, the operator
//   list, a stretch, nothing) gets general ads only.
// - Equally fitting ads are taken in alphabetical order of their titles.
// - The panel slot, when there is a panel, takes the best ad and the map slot
//   the next one; with no panel the map slot takes the best. The two slots
//   never show the same ad.
// - A closed ad leaves its slot empty: closing an ad never brings up another.

import type { DatasetAd } from '../types/dataset'

export interface AdChoiceInput {
  ads: DatasetAd[]
  places: { slug: string; region: string }[]
  place: string | null
  panel: boolean
  closed: string[]
}

/** How well an ad fits the selected place: lower is better, null is not at all. */
function fit(ad: DatasetAd, place: { slug: string; region: string } | undefined): number | null {
  if (ad.place) return ad.place === place?.slug ? 0 : null
  if (ad.region) return ad.region === place?.region ? 1 : null
  return 2
}

/** The ad for each slot, or null where the slot is absent. */
export function chooseAds(input: AdChoiceInput): { map: DatasetAd | null; panel: DatasetAd | null } {
  const place = input.place ? input.places.find(p => p.slug === input.place) : undefined
  const ranked = input.ads
    .map(ad => ({ ad, fit: fit(ad, place) }))
    .filter((c): c is { ad: DatasetAd; fit: number } => c.fit !== null)
    .sort((a, b) => a.fit - b.fit
      || a.ad.title.localeCompare(b.ad.title, 'en', { sensitivity: 'base' })
      || (a.ad.slug < b.ad.slug ? -1 : a.ad.slug > b.ad.slug ? 1 : 0))
    .map(c => c.ad)
  const open = (ad: DatasetAd | undefined) => ad && !input.closed.includes(ad.slug) ? ad : null
  return input.panel
    ? { panel: open(ranked[0]), map: open(ranked[1]) }
    : { map: open(ranked[0]), panel: null }
}
