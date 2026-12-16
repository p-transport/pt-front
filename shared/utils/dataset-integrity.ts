import type { Dataset } from '../types/dataset'
import type { MapDocument } from '../types/map-document'

export type IntegrityFaultKind =
  | 'segment-unknown-route'
  | 'route-not-on-map'
  | 'place-not-on-map'
  | 'place-not-in-dataset'
  | 'route-unknown-place'
  | 'route-no-operator'
  | 'operator-no-service-type'

export interface IntegrityFault {
  kind: IntegrityFaultKind
  /** Slug or id of the item the fault is about. */
  subject: string
  message: string
}

export function checkDatasetIntegrity(map: MapDocument, dataset: Dataset): IntegrityFault[] {
  const faults: IntegrityFault[] = []
  const routeSlugs = new Set(dataset.routes.map((r) => r.slug))

  for (const segment of map.segments) {
    for (const route of segment.routes) {
      if (!routeSlugs.has(route)) {
        faults.push({
          kind: 'segment-unknown-route',
          subject: segment.id,
          message: `Segment "${segment.id}" names route "${route}", which is not in the dataset.`,
        })
      }
    }
  }

  const drawnRoutes = new Set([
    ...map.segments.flatMap((s) => s.routes),
    ...map.symbols.flatMap((s) => (s.route ? [s.route] : [])),
  ])
  for (const route of dataset.routes) {
    if (!drawnRoutes.has(route.slug)) {
      faults.push({
        kind: 'route-not-on-map',
        subject: route.slug,
        message: `Route "${route.slug}" has no segment and no symbol on the map.`,
      })
    }
  }

  const mapPlaceSlugs = new Set(map.places.map((p) => p.slug))
  for (const place of dataset.places) {
    if (!mapPlaceSlugs.has(place.slug)) {
      faults.push({
        kind: 'place-not-on-map',
        subject: place.slug,
        message: `Place "${place.slug}" is in the dataset but not on the map.`,
      })
    }
  }

  const datasetPlaceSlugs = new Set(dataset.places.map((p) => p.slug))
  for (const place of map.places) {
    if (!datasetPlaceSlugs.has(place.slug)) {
      faults.push({
        kind: 'place-not-in-dataset',
        subject: place.slug,
        message: `Place "${place.slug}" is on the map but not in the dataset.`,
      })
    }
  }
  for (const route of dataset.routes) {
    for (const place of route.placeSlugs) {
      if (!datasetPlaceSlugs.has(place)) {
        faults.push({
          kind: 'route-unknown-place',
          subject: route.slug,
          message: `Route "${route.slug}" lists place "${place}", which is not in the dataset.`,
        })
      }
    }
  }
  const operatorSlugs = new Set(dataset.operators.map((o) => o.slug))
  for (const route of dataset.routes) {
    if (!operatorSlugs.has(route.operatorSlug)) {
      faults.push({
        kind: 'route-no-operator',
        subject: route.slug,
        message: route.operatorSlug
          ? `Route "${route.slug}" names operator "${route.operatorSlug}", which is not in the dataset.`
          : `Route "${route.slug}" has no operator.`,
      })
    }
  }
  const serviceTypeSlugs = new Set(dataset.serviceTypes.map((t) => t.slug))
  for (const operator of dataset.operators) {
    if (!serviceTypeSlugs.has(operator.serviceType)) {
      faults.push({
        kind: 'operator-no-service-type',
        subject: operator.slug,
        message: operator.serviceType
          ? `Operator "${operator.slug}" names service type "${operator.serviceType}", which is not in the dataset.`
          : `Operator "${operator.slug}" has no service type.`,
      })
    }
  }
  return faults
}

/** One line per fault, for a build step to print before it fails. */
export function formatIntegrityFaults(faults: IntegrityFault[]): string {
  return faults.map((f) => `${f.kind}: ${f.message}`).join('\n')
}
