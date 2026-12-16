// Development only: the route review page (`/dev/review`) reads and saves
// Arnór's answers through `/api/dev/review-answers`, kept in
// `data/map-review-answers.json`. The handler is registered in `nuxt dev`
// alone, so it is absent from `npm run build` and `npm run generate`.

import { resolve } from 'node:path'
import { addServerHandler, createResolver, defineNuxtModule } from 'nuxt/kit'

export default defineNuxtModule({
  meta: { name: 'dev-review' },
  setup(_options, nuxt) {
    if (!nuxt.options.dev) return
    nuxt.options.runtimeConfig.reviewAnswersPath = resolve(nuxt.options.rootDir, 'data/map-review-answers.json')
    addServerHandler({ route: '/api/dev/review-answers', handler: createResolver(import.meta.url).resolve('./review-answers') })
  },
})
