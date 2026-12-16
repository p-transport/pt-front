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
    if (place.orientation) continue
    if (!place.slug) {
      // An unmatched label has no slug: name it by its text.
      const name = place.label.text.replace(/\n/g, ' ')
      faults.push({
        kind: 'place-not-in-dataset',
        subject: name,
        message: `Place label "${name}" on the map is not matched to a place in the dataset.`,
      })
    }
    else if (!datasetPlaceSlugs.has(place.slug)) {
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
        // The plugin lists a place that is not published as `missing:{post ID}`.
        const missing = place.match(/^missing:(\d+)$/)
        faults.push({
          kind: 'route-unknown-place',
          subject: route.slug,
          message: missing
            ? `Route "${route.slug}" lists the place with WordPress ID ${missing[1]}, which is not published.`
            : `Route "${route.slug}" lists place "${place}", which is not in the dataset.`,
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

/** A fault that is known and accepted for now, with the reason it stays. */
export interface KnownFault {
  kind: IntegrityFaultKind
  subject: string
  reason: string
}

/**
 * Holds the faults against the reviewed list of known faults: `unexpected`
 * are faults not on the list, `resolved` are listed faults that no longer occur.
 */
export function compareWithKnownFaults(faults: IntegrityFault[], known: KnownFault[]): { unexpected: IntegrityFault[], resolved: KnownFault[] } {
  const isKnown = (f: IntegrityFault) => known.some((k) => k.kind === f.kind && k.subject === f.subject)
  const occurs = (k: KnownFault) => faults.some((f) => f.kind === k.kind && f.subject === k.subject)
  return { unexpected: faults.filter((f) => !isKnown(f)), resolved: known.filter((k) => !occurs(k)) }
}
