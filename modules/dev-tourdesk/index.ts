// Development only: the TourDesk review page (`/dev/tourdesk`) reads and saves
// Arnór's choices on the proposed place coordinates, route tickets and picks
// through `/api/dev/tourdesk-proposals`, kept in the plugin's two data files,
// and shows the proposed ids as cards through `/api/dev/tourdesk-cards`, which
// asks TourDesk with the key in `.env`. The handlers are registered in
// `nuxt dev` alone, so they are absent from `npm run build` and `npm run generate`.

import { resolve } from 'node:path'
import { addServerHandler, createResolver, defineNuxtModule } from 'nuxt/kit'

export default defineNuxtModule({
  meta: { name: 'dev-tourdesk' },
  setup(_options, nuxt) {
    if (!nuxt.options.dev) return
    const data = resolve(nuxt.options.rootDir, 'wordpress/publictransport/data')
    nuxt.options.runtimeConfig.tourdeskCoordinatesPath = resolve(data, 'place-coordinates.json')
    nuxt.options.runtimeConfig.tourdeskPicksPath = resolve(data, 'tourdesk-picks.json')
    const { resolve: here } = createResolver(import.meta.url)
    addServerHandler({ route: '/api/dev/tourdesk-proposals', handler: here('./proposals') })
    addServerHandler({ route: '/api/dev/tourdesk-cards', handler: here('./cards'), method: 'post' })
  },
})
