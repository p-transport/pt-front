// Selection logic (spec, "Site"): from the dataset, the map document and a
// selection taken from the address, what the map highlights and what the
// panel lists. Pure, so the tests and the page read the same answer.

import type { Dataset, DatasetRoute, RouteMode } from '../types/dataset'
import type { MapDocument } from '../types/map-document'

/** What the address selects. */
export type Selection =
  | { kind: 'none' }
  | { kind: 'place'; slug: string }
  | { kind: 'operator'; slug: string }
  | { kind: 'operators' }

/** One service type in the operator list, with its operators. */
export interface OperatorGroup {
  slug: string
  name: string
  season: string
  prebooking: boolean
  operators: { slug: string; title: string; colour: string; routeCount: number }[]
}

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
  | {
    kind: 'operator'
    slug: string
    title: string
    description: string
    phone: string
    website: string
    logo: string | null
    colour: string
    routes: PanelRoute[]
  }
  | { kind: 'operators'; groups: OperatorGroup[] }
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

    case 'operators': {
      // Service types in their set order; operators by name within each.
      const groups = [...dataset.serviceTypes]
        .sort((a, b) => a.position - b.position)
        .map(type => ({
          slug: type.slug,
          name: type.name,
          season: type.season,
          prebooking: type.prebooking,
          operators: dataset.operators
            .filter(o => o.serviceType === type.slug)
            .sort((a, b) => a.title.localeCompare(b.title, 'is'))
            .map(o => ({
              slug: o.slug,
              title: o.title,
              colour: o.colour,
              routeCount: dataset.routes.filter(r => r.operatorSlug === o.slug).length,
            })),
        }))
        .filter(group => group.operators.length > 0)
      return { highlight: nothing, panel: { kind: 'operators', groups } }
    }

    case 'operator': {
      const operator = dataset.operators.find(o => o.slug === selection.slug)
      if (!operator) return { highlight: nothing, panel: { kind: 'notFound' } }
      const routes = dataset.routes.filter(r => r.operatorSlug === operator.slug).sort(byListOrder)
      const routeSlugs = new Set(routes.map(r => r.slug))
      return {
        highlight: {
          segments: map.segments.filter(s => s.routes.some(r => routeSlugs.has(r))).map(s => s.id),
          places: [],
          routes: [...routeSlugs],
        },
        panel: {
          kind: 'operator',
          slug: operator.slug,
          title: operator.title,
          description: operator.description,
          phone: operator.phone,
          website: operator.website,
          logo: operator.logo,
          colour: operator.colour,
          routes: routes.map(r => panelRoute(r, dataset)),
        },
      }
    }
  }
}
