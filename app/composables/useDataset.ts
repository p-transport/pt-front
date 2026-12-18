// Dataset access (spec, "Site"): the dataset the site reads, typed by
// `shared/types/dataset.ts`, which the tests share.
//
// The embedded copy is the one the build read (`modules/dataset.ts`). In the
// browser, `plugins/dataset-refresh.client.ts` fetches the dataset again once
// the page has loaded and replaces the embedded copy when the answer is a whole
// dataset with a different version (`shared/utils/dataset-refresh.ts`). If that
// fetch fails or takes too long the embedded copy stays and the traveller sees
// nothing.
//
// The copy is held outside `useState` so it is not repeated in every page's
// payload: it is in the bundle already. The server never replaces it.

import { readonly, ref, shallowRef } from 'vue'
import type { Dataset } from '~~/shared/types/dataset'
import { refreshedDataset } from '~~/shared/utils/dataset-refresh'
import embedded from '#build/dataset.json'

const dataset = shallowRef<Dataset>(embedded as Dataset)
/** False in the browser until the refresh has answered or failed. */
const refreshed = ref(import.meta.server)

export function useDataset() {
  return dataset
}

/** Whether the dataset is as fresh as it will get on this visit. */
export function useDatasetRefreshed() {
  return readonly(refreshed)
}

export async function refreshDataset(url: string) {
  try {
    // A hanging endpoint must not hold back the not-found message for good.
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000) })
    if (!res.ok) return
    dataset.value = refreshedDataset(dataset.value, await res.json())
  } catch {
    // Keep the embedded copy.
  } finally {
    refreshed.value = true
  }
}
