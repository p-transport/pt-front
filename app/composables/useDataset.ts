// Dataset access (spec, "Site"): the dataset the site reads, typed by
// `shared/types/dataset.ts`, which the tests share.
//
// The embedded copy is the saved response `tests/fixtures/dataset.json`, the
// same one the build's integrity check reads. Ticket 14 makes the build read
// the live dataset and refreshes this copy on load when its version differs.

import type { Dataset } from '~~/shared/types/dataset'
import saved from '~~/tests/fixtures/dataset.json'

export function useDataset() {
  return useState<Dataset>('dataset', () => saved as Dataset)
}
