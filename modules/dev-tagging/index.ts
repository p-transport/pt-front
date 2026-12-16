// Development only: the tagging page (`/dev/tagging`) reads and writes the map
// document through `/api/dev/map-document`. The handler is registered in
// `nuxt dev` alone, so it is absent from `npm run build` and `npm run generate`.

import { resolve } from 'node:path'
import { addServerHandler, createResolver, defineNuxtModule } from 'nuxt/kit'

export default defineNuxtModule({
  meta: { name: 'dev-tagging' },
  setup(_options, nuxt) {
    if (!nuxt.options.dev) return
    nuxt.options.runtimeConfig.mapDocumentPath = resolve(nuxt.options.rootDir, 'data/map-document.json')
    addServerHandler({ route: '/api/dev/map-document', handler: createResolver(import.meta.url).resolve('./map-document') })
  },
})
