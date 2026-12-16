// The dataset the build embeds (spec, "Site"): read once from
// `GET {apiBaseUrl}/pt/v2/dataset` and written to `#build/dataset.json`, which
// `useDataset` imports. When the endpoint cannot be read, the build embeds the
// saved response `tests/fixtures/dataset.json` and says so; the site refreshes
// the dataset on load in any case.
//
// The same dataset decides which pages are generated: the home page, every
// place, every route, the operator list, every operator and the content pages.
//
// The integrity check runs over the map document and this dataset in every
// build and fails the build, naming each fault (spec, Testing decisions,
// seam 1). Faults on the reviewed list `data/known-integrity-faults.json` are
// allowed; a new fault fails the build, and so does a listed fault that no
// longer occurs.

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { addTemplate, defineNuxtModule } from 'nuxt/kit'
import type { Dataset } from '../shared/types/dataset'
import type { MapDocument } from '../shared/types/map-document'
import { isDataset } from '../shared/utils/dataset-refresh'
import { checkDatasetIntegrity, compareWithKnownFaults, formatIntegrityFaults, type KnownFault } from '../shared/utils/dataset-integrity'

const SAVED = 'tests/fixtures/dataset.json'
const CONTENT_PAGES = ['/about', '/howtouse', '/cookies']

async function fetchDataset(url: string): Promise<Dataset> {
  const res = await fetch(url, { signal: AbortSignal.timeout(15_000) })
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
  const data: unknown = await res.json()
  if (!isDataset(data)) throw new Error('the response is not a dataset')
  return data
}

export default defineNuxtModule({
  meta: { name: 'dataset' },
  async setup(_options, nuxt) {
    const read = <T>(path: string) => JSON.parse(readFileSync(resolve(nuxt.options.rootDir, path), 'utf8')) as T

    // `nuxt prepare` and `nuxt typecheck` need the file's shape, not fresh data.
    let dataset = read<Dataset>(SAVED)
    if (!nuxt.options._prepare) {
      const url = `${String(nuxt.options.runtimeConfig.public.apiBaseUrl).replace(/\/$/, '')}/pt/v2/dataset`
      try {
        dataset = await fetchDataset(url)
        console.info(`Dataset: version ${dataset.version} from ${url}.`)
      } catch (e) {
        console.warn(`Dataset: could not read ${url} (${(e as Error).message}); embedding the saved ${SAVED}, version ${dataset.version}.`)
      }
    }

    addTemplate({ filename: 'dataset.json', write: true, getContents: () => JSON.stringify(dataset) })

    if (nuxt.options.dev) return

    nuxt.hook('build:before', () => {
      const faults = checkDatasetIntegrity(read<MapDocument>('data/map-document.json'), dataset)
      const { unexpected, resolved } = compareWithKnownFaults(faults, read<KnownFault[]>('data/known-integrity-faults.json'))
      const report: string[] = []
      if (unexpected.length) report.push(`${unexpected.length} integrity fault(s) between the map document and the dataset:`, formatIntegrityFaults(unexpected))
      if (resolved.length) report.push(`${resolved.length} known fault(s) no longer occur; remove them from data/known-integrity-faults.json:`, ...resolved.map((k) => `${k.kind}: ${k.subject}`))
      if (report.length) throw new Error(report.join('\n'))
      console.info(`Map integrity: no faults beyond the ${faults.length} known ones.`)
    })

    nuxt.hook('nitro:config', (config) => {
      const path = (kind: string, slug: string) => `/${kind}/${encodeURIComponent(slug)}`
      config.prerender ??= {}
      config.prerender.routes = [
        ...(config.prerender.routes ?? []),
        '/',
        '/operators',
        ...CONTENT_PAGES,
        ...dataset.places.map(p => path('place', p.slug)),
        ...dataset.routes.map(r => path('route', r.slug)),
        ...dataset.operators.map(o => path('operator', o.slug)),
      ]
    })
  },
})
