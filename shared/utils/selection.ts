// Selection logic (spec, "Site"): from the dataset, the map document and a
// selection taken from the address, what the map highlights and what the
// panel lists. Pure, so the tests and the page read the same answer.

import type { Dataset, DatasetRoute, RouteMode } from '../types/dataset'
import type { MapDocument } from '../types/map-document'

/** What the address selects. */
export type Selection =
  | { kind: 'none' }
  | { kind: 'place'; slug: string }

/** One route as a list in the panel shows it. */
export interface PanelRoute {
  slug: string
  number: string
  start: string
  end: string
  colour: string
  mode: RouteMode
  /** Null when the route's operator is not in the dataset. */
  operator: { slug: string; title: string } | null
  bookingUrl: string | null
}

export type Panel =
  | { kind: 'place'; slug: string; title: string; toursUrl: string | null; routes: PanelRoute[] }
  /** The address names something the dataset does not have. */
  | { kind: 'notFound' }

export interface SelectionView {
  highlight: {
    /** Segment ids drawn at full colour with a casing. */
    segments: string[]
    /** Place slugs ringed. */
    places: string[]
    /** Route slugs whose badges and symbols stay at full colour. */
    routes: string[]
  }
  /** Null when nothing is selected. */
  panel: Panel | null
}

const nothing: SelectionView['highlight'] = { segments: [], places: [], routes: [] }

/**
 * A place's routes in list order: by the dataset's priority (lower first),
 * then by route number, numbers compared as numbers.
 */
function byListOrder(a: DatasetRoute, b: DatasetRoute): number {
  return a.priority - b.priority || a.number.localeCompare(b.number, 'en', { numeric: true }) || a.slug.localeCompare(b.slug)
}

function panelRoute(route: DatasetRoute, dataset: Dataset): PanelRoute {
  const operator = dataset.operators.find(o => o.slug === route.operatorSlug)
  return {
    slug: route.slug,
    number: route.number,
    start: route.start,
    end: route.end,
    colour: route.colour,
    mode: route.mode,
    operator: operator ? { slug: operator.slug, title: operator.title } : null,
    bookingUrl: route.bookingUrl || null,
  }
}

export function selectionView(dataset: Dataset, map: MapDocument, selection: Selection): SelectionView {
  switch (selection.kind) {
    case 'none':
      return { highlight: nothing, panel: null }

    case 'place': {
      const place = dataset.places.find(p => p.slug === selection.slug)
      if (!place) return { highlight: nothing, panel: { kind: 'notFound' } }
      const routes = dataset.routes.filter(r => r.placeSlugs.includes(place.slug)).sort(byListOrder)
      const routeSlugs = new Set(routes.map(r => r.slug))
      return {
        highlight: {
          segments: map.segments.filter(s => s.routes.some(r => routeSlugs.has(r))).map(s => s.id),
          places: [place.slug],
          routes: [...routeSlugs],
        },
        panel: {
          kind: 'place',
          slug: place.slug,
          title: place.title,
          toursUrl: place.toursUrl,
          routes: routes.map(r => panelRoute(r, dataset)),
        },
      }
    }
  }
}
