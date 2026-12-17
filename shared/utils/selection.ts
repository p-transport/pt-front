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
  | { kind: 'route'; slug: string }
  /** A stretch shared by several routes, by the id of any of its segments. */
  | { kind: 'stretch'; segment: string }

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
  oneWay: boolean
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
  | {
    kind: 'route'
    slug: string
    number: string
    start: string
    end: string
    colour: string
    mode: RouteMode
    oneWay: boolean
    /** Null when the route's operator is not in the dataset. */
    operator: { slug: string; title: string } | null
    /** The operator's website, or null when it has none. */
    operatorWebsite: string | null
    bookingUrl: string | null
    /** WordPress lists TourDesk tickets for the route: the panel keeps room for them. */
    hasTickets: boolean
    /** The places the route serves, in order. */
    places: { slug: string; title: string }[]
    /** The filter switches the route's mode off: the map highlights nothing. */
    hiddenByFilter: boolean
  }
  | {
    kind: 'stretch'
    /** The id of the stretch's line: its first segment. */
    segment: string
    routes: PanelRoute[]
    /** Routes on the stretch that the filter hides from the list. */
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

/**
 * The colour a route's badge has wherever the site shows it: the colour of
 * its badges on the map, so the panel agrees with the drawing, and the
 * dataset's colour for a route with no badge on the map or with badges in
 * more than one colour.
 */
function badgeColours(map: MapDocument): (route: DatasetRoute) => string {
  const colours = new Map<string, Set<string>>()
  for (const badge of map.routeBadges) {
    if (!badge.route) continue
    const set = colours.get(badge.route) ?? new Set<string>()
    set.add(badge.colour)
    colours.set(badge.route, set)
  }
  return (route) => {
    const set = colours.get(route.slug)
    return set?.size === 1 ? [...set][0]! : route.colour
  }
}

function panelRoute(route: DatasetRoute, dataset: Dataset, colourOf: (route: DatasetRoute) => string): PanelRoute {
  const operator = dataset.operators.find(o => o.slug === route.operatorSlug)
  return {
    slug: route.slug,
    number: route.number,
    start: route.start,
    end: route.end,
    colour: colourOf(route),
    mode: route.mode,
    oneWay: route.oneWay,
    operator: operator ? { slug: operator.slug, title: operator.title } : null,
    bookingUrl: route.bookingUrl || null,
  }
}

/**
 * One line a traveller sees and taps: segments carrying the same routes that
 * meet end to end. This joins the short solid stubs (1 to 4 points) drawn at
 * the ends of dashed lines to the line they end.
 */
export interface MapLine {
  /** The id of its first segment in the map document. */
  id: string
  /** Its segment ids, in the map document's order. */
  segments: string[]
  /** The routes it carries. */
  routes: string[]
}

/** Ends this close, in drawing units, meet; the stubs sit up to 4 away from their line. */
const MEET = 4.5

function endsOf(geometry: string): [number, number][] {
  const n = (geometry.match(/-?\d*\.?\d+(?:e-?\d+)?/gi) ?? []).map(Number)
  if (n.length < 2) return []
  return [[n[0]!, n[1]!], [n[n.length - 2]!, n[n.length - 1]!]]
}

/** The map's lines, in the order of their first segments. Segments with no routes are left out. */
export function mapLines(map: MapDocument): MapLine[] {
  const segments = map.segments.filter(s => s.routes.length > 0)
  const keyOf = segments.map(s => [...s.routes].sort().join('\n'))
  const ends = segments.map(s => endsOf(s.geometry))
  const parent = segments.map((_, i) => i)
  const root = (i: number): number => (parent[i] === i ? i : (parent[i] = root(parent[i]!)))
  for (let i = 0; i < segments.length; i++) {
    for (let j = i + 1; j < segments.length; j++) {
      if (keyOf[i] !== keyOf[j]) continue
      const meet = ends[i]!.some(([x1, y1]) => ends[j]!.some(([x2, y2]) => Math.hypot(x1 - x2, y1 - y2) <= MEET))
      if (meet) parent[Math.max(root(i), root(j))] = Math.min(root(i), root(j))
    }
  }
  const lines = new Map<number, MapLine>()
  segments.forEach((s, i) => {
    const line = lines.get(root(i))
    if (line) line.segments.push(s.id)
    else lines.set(root(i), { id: s.id, segments: [s.id], routes: s.routes })
  })
  return [...lines.values()]
}

const lineOf = (map: MapDocument, segment: string) => mapLines(map).find(l => l.segments.includes(segment))

/**
 * What tapping a segment selects: the route, when the filter leaves one route
 * on its line, otherwise the stretch, listing its routes.
 */
export function segmentSelection(dataset: Dataset, map: MapDocument, segment: string, filter: ModeFilter = allModesOn): Selection {
  const line = lineOf(map, segment)
  if (!line) return { kind: 'none' }
  const shown = dataset.routes.filter(r => line.routes.includes(r.slug) && filter[choiceOf(r.mode)])
  return shown.length === 1 ? { kind: 'route', slug: shown[0]!.slug } : { kind: 'stretch', segment: line.id }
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
  const colourOf = badgeColours(map)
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
          routes: routes.map(r => panelRoute(r, dataset, colourOf)),
          hiddenByFilter: atPlace.length - routes.length,
        },
      }
    }

    case 'route': {
      const route = dataset.routes.find(r => r.slug === selection.slug)
      if (!route) return { highlight: nothing, dimmed, panel: { kind: 'notFound' } }
      const operator = dataset.operators.find(o => o.slug === route.operatorSlug)
      const places = route.placeSlugs
        .map(slug => dataset.places.find(p => p.slug === slug))
        .filter(p => p !== undefined)
        .map(p => ({ slug: p.slug, title: p.title }))
      const hiddenByFilter = isOff(route.slug)
      return {
        highlight: hiddenByFilter
          ? nothing
          : {
              segments: map.segments.filter(s => s.routes.includes(route.slug)).map(s => s.id),
              places: places.map(p => p.slug),
              routes: [route.slug],
            },
        dimmed,
        panel: {
          kind: 'route',
          slug: route.slug,
          number: route.number,
          start: route.start,
          end: route.end,
          colour: colourOf(route),
          mode: route.mode,
          oneWay: route.oneWay,
          operator: operator ? { slug: operator.slug, title: operator.title } : null,
          operatorWebsite: operator?.website || null,
          bookingUrl: route.bookingUrl || null,
          hasTickets: route.hasTickets,
          places,
          hiddenByFilter,
        },
      }
    }

    case 'stretch': {
      const line = lineOf(map, selection.segment)
      if (!line) return { highlight: nothing, dimmed, panel: { kind: 'notFound' } }
      const all = dataset.routes.filter(r => line.routes.includes(r.slug))
      const routes = all.filter(r => filter[choiceOf(r.mode)]).sort(byListOrder)
      return {
        highlight: routes.length ? { segments: line.segments, places: [], routes: routes.map(r => r.slug) } : nothing,
        dimmed,
        panel: {
          kind: 'stretch',
          segment: line.id,
          routes: routes.map(r => panelRoute(r, dataset, colourOf)),
          hiddenByFilter: all.length - routes.length,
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
          routes: routes.map(r => panelRoute(r, dataset, colourOf)),
          hiddenByFilter: all.length - routes.length,
        },
      }
    }
  }
}
