// Selection logic (spec, "Site"): from the dataset, the map document and a
// selection taken from the address, what the map highlights and what the
// panel lists. Pure, so the tests and the page read the same answer.

import type { Dataset, DatasetRoute, RouteMode } from '../types/dataset'
import type { MapDocument } from '../types/map-document'

/** What the address selects. */
export type Selection =
  | { kind: 'none' }
  | { kind: 'place'; slug: string }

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
  }
}
