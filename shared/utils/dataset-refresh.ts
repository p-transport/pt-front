// The live refresh (spec, "Site"): the site fetches the dataset again once
// the page is up. The fresh copy replaces the embedded one only when it is a
// whole dataset and its version differs; otherwise the embedded copy stays.

import type { Dataset } from '../types/dataset'

const LISTS = ['places', 'routes', 'operators', 'serviceTypes', 'regions', 'ads'] as const

/** Whether a response has the dataset's shape: a version, every list as a list, and the options. */
export function isDataset(value: unknown): value is Dataset {
  if (typeof value !== 'object' || value === null) return false
  const d = value as Record<string, unknown>
  if (typeof d.version !== 'string' || !LISTS.every(key => Array.isArray(d[key]))) return false
  const options = d.options as Record<string, unknown> | null | undefined
  return typeof options === 'object' && options !== null
    && Array.isArray(options.pdfLinks)
    && typeof options.infoLink === 'object' && options.infoLink !== null
}

/** The dataset to use after the refresh answers with `fresh`. */
export function refreshedDataset(current: Dataset, fresh: unknown): Dataset {
  return isDataset(fresh) && fresh.version !== current.version ? fresh : current
}
