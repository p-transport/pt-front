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

/** The filter's three choices. "Ferry" covers passenger ferries and car ferries. */
export type FilterChoice = 'bus' | 'ferry' | 'flight'

/** For each choice, whether it is on. */
export type ModeFilter = Record<FilterChoice, boolean>

export const allModesOn: ModeFilter = { bus: true, ferry: true, flight: true }

const filterChoices: FilterChoice[] = ['bus', 'ferry', 'flight']

const choiceOf = (mode: RouteMode): FilterChoice => (mode === 'carFerry' ? 'ferry' : mode)

/**
 * The filter in the address: `?modes=bus,flight` lists the choices that are on,
 * `?modes=none` has all off, and no value means all on.
 */
export function parseModeFilter(value: unknown): ModeFilter {
  const text = Array.isArray(value) ? value[0] : value
  if (typeof text !== 'string') return { ...allModesOn }
  const on = text.split(',')
  if (!on.some(v => v === 'none' || filterChoices.includes(v as FilterChoice))) return { ...allModesOn }
  return { bus: on.includes('bus'), ferry: on.includes('ferry'), flight: on.includes('flight') }
}

/** The `modes` query value for a filter, or undefined when all are on. */
export function modeFilterValue(filter: ModeFilter): string | undefined {
  if (filterChoices.every(c => filter[c])) return undefined
  return filterChoices.filter(c => filter[c]).join(',') || 'none'
}

/** One service type in the operator list, with its operators. */
export interface OperatorGroup {
  slug: string
  name: string
  season: string
  prebooking: 'with' | 'without' | null
  /** Each with the number of its routes the filter leaves on. */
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
  | { kind: 'place'; slug: string; title: string; toursUrl: string | null; routes: PanelRoute[]
      /** Routes at the place that the filter hides from the list. */
      hiddenByFilter: number }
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
    /** The operator's routes that the filter hides from the list. */
    hiddenByFilter: number
  }
  | {
    kind: 'operators'
    groups: OperatorGroup[]
    /** Operators left out because the filter switches off all their routes. */
    hiddenByFilter: number
  }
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
  /** What the filter switches off, whatever is selected: dimmed on the map. */
  dimmed: {
    /** Segments all of whose routes are switched off. */
    segments: string[]
    /** Route slugs whose badges and symbols dim. */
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

export function selectionView(
  dataset: Dataset,
  map: MapDocument,
  selection: Selection,
  filter: ModeFilter = allModesOn,
): SelectionView {
  const modeOf = new Map(dataset.routes.map(r => [r.slug, r.mode]))
  const isOff = (slug: string) => {
    const mode = modeOf.get(slug)
    return mode !== undefined && !filter[choiceOf(mode)]
  }
  const dimmed: SelectionView['dimmed'] = {
    segments: map.segments.filter(s => s.routes.length > 0 && s.routes.every(isOff)).map(s => s.id),
    routes: dataset.routes.filter(r => isOff(r.slug)).map(r => r.slug),
  }

  switch (selection.kind) {
    case 'none':
      return { highlight: nothing, dimmed, panel: null }

    case 'place': {
      const place = dataset.places.find(p => p.slug === selection.slug)
      if (!place) return { highlight: nothing, dimmed, panel: { kind: 'notFound' } }
      const atPlace = dataset.routes.filter(r => r.placeSlugs.includes(place.slug))
      const routes = atPlace.filter(r => filter[choiceOf(r.mode)]).sort(byListOrder)
      const routeSlugs = new Set(routes.map(r => r.slug))
      return {
        highlight: {
          segments: map.segments.filter(s => s.routes.some(r => routeSlugs.has(r))).map(s => s.id),
          places: [place.slug],
          routes: [...routeSlugs],
        },
        dimmed,
        panel: {
          kind: 'place',
          slug: place.slug,
          title: place.title,
          toursUrl: place.toursUrl,
          routes: routes.map(r => panelRoute(r, dataset)),
          hiddenByFilter: atPlace.length - routes.length,
        },
      }
    }

    case 'operators': {
      const routesOf = (slug: string) => dataset.routes.filter(r => r.operatorSlug === slug)
      // An operator with routes, all switched off by the filter, is left out.
      // One with no routes at all is kept: the filter says nothing about it.
      const isListed = (slug: string) => {
        const all = routesOf(slug)
        return all.length === 0 || all.some(r => filter[choiceOf(r.mode)])
      }
      // Service types in their set order; operators by name within each.
      const groups = [...dataset.serviceTypes]
        .sort((a, b) => a.position - b.position)
        .map(type => ({
          slug: type.slug,
          name: type.name,
          season: type.season,
          prebooking: type.prebooking,
          operators: dataset.operators
            .filter(o => o.serviceType === type.slug && isListed(o.slug))
            .sort((a, b) => a.title.localeCompare(b.title, 'is'))
            .map(o => ({
              slug: o.slug,
              title: o.title,
              colour: o.colour,
              routeCount: routesOf(o.slug).filter(r => filter[choiceOf(r.mode)]).length,
            })),
        }))
        .filter(group => group.operators.length > 0)
      const typed = new Set(dataset.serviceTypes.map(t => t.slug))
      const hiddenByFilter = dataset.operators.filter(o => typed.has(o.serviceType) && !isListed(o.slug)).length
      return { highlight: nothing, dimmed, panel: { kind: 'operators', groups, hiddenByFilter } }
    }

    case 'operator': {
      const operator = dataset.operators.find(o => o.slug === selection.slug)
      if (!operator) return { highlight: nothing, dimmed, panel: { kind: 'notFound' } }
      const all = dataset.routes.filter(r => r.operatorSlug === operator.slug)
      const routes = all.filter(r => filter[choiceOf(r.mode)]).sort(byListOrder)
      const routeSlugs = new Set(routes.map(r => r.slug))
      return {
        highlight: {
          segments: map.segments.filter(s => s.routes.some(r => routeSlugs.has(r))).map(s => s.id),
          places: [],
          routes: [...routeSlugs],
        },
        dimmed,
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
          hiddenByFilter: all.length - routes.length,
        },
      }
    }
  }
}
