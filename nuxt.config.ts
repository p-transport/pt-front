// https://nuxt.com/docs/api/configuration/nuxt-config
import { defineNuxtConfig } from 'nuxt/config'

export default defineNuxtConfig({
  devtools: { enabled: true },

  // Generation renders every page's title, description and panel into its
  // HTML; the map itself renders in the browser (spec, "Site").
  ssr: true,

  app: {
    pageTransition: { name: 'page', mode: 'out-in' },
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'PublicTransport.is',
      meta: [
        { charset: 'utf-8' },
        // The only viewport declaration. It allows pinch zoom (WCAG 1.4.4).
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'description', content: 'An interactive map showing public transport options in and around Iceland.' },
        { property: 'og:title', content: 'PublicTransport.is - Iceland Public Transport Map' },
        { property: 'og:site_name', content: 'PublicTransport.is' },
        { property: 'og:description', content: 'An interactive map showing public transport options in and around Iceland.' },
        { property: 'og:type', content: 'website' },
        { property: 'og:url', content: 'https://www.publictransport.is/' },
        { property: 'og:image', content: 'https://www.publictransport.is/ptss.jpg' },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:alt', content: 'Screenshot of the PublicTransport.is map interface' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: 'PublicTransport.is - Iceland Public Transport Map' },
        { name: 'twitter:description', content: 'An interactive map showing public transport options in and around Iceland.' },
        { name: 'twitter:image', content: 'https://www.publictransport.is/ptss.jpg' }
      ],
      link: [
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
        { rel: 'preload', href: '/map/background.svg', as: 'image', type: 'image/svg+xml' },
        { rel: 'preload', href: '/fonts/source-sans-3-latin-wght-normal.woff2', as: 'font', type: 'font/woff2', crossorigin: '' },
      ]
    }
  },

  // Global CSS
  css: [
    '~/assets/css/tokens.css',
    '~/assets/css/main.css',
  ],

  // Modules
  modules: [
    '@nuxtjs/tailwindcss',
    // Pages under /dev are development tools and never part of a build.
    (_options, nuxt) => {
      if (nuxt.options.dev) return
      nuxt.hook('pages:extend', (pages) => {
        for (let i = pages.length - 1; i >= 0; i--) {
          if (pages[i]!.path === '/dev' || pages[i]!.path.startsWith('/dev/')) pages.splice(i, 1)
        }
      })
    },
  ],

  // Nuxt.js Runtime Config
  runtimeConfig: {
    public: {
      // Read by the build (`modules/dataset.ts`) and by the refresh on load.
      apiBaseUrl: process.env.NUXT_PUBLIC_API_BASE_URL || 'https://wp.publictransport.is/wp-json',
      // From the environment only; without an ID, analytics is off.
      googleAnalyticsMeasurementId: process.env.GOOGLE_ANALYTICS_ID ?? ''
    }
  },

  // Nitro configuration for server options
  nitro: {
    routeRules: {
      // Cache assets in the _nuxt directory for 1 year
      '/_nuxt/**': {
        headers: {
          'cache-control': 'public, max-age=31536000, immutable'
        }
      }
    }
  },

  compatibilityDate: '2025-03-20'
})