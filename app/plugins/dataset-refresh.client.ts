// Refreshes the embedded dataset once the page is up, so a WordPress save
// reaches visitors without a deploy (spec, "Site").
import { refreshDataset } from '~/composables/useDataset'

export default defineNuxtPlugin((nuxtApp) => {
  const base = String(useRuntimeConfig().public.apiBaseUrl).replace(/\/$/, '')
  nuxtApp.hook('app:mounted', () => {
    refreshDataset(`${base}/pt/v2/dataset`)
  })
})
