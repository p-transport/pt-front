// https://nuxt.com/docs/api/configuration/nuxt-config
import { defineNuxtConfig } from 'nuxt/config'

export default defineNuxtConfig({
  devtools: { enabled: true },

  ssr: false,

  buildDir: 'node_modules/.cache/nuxt',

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
        { rel: 'preload', href: '/pt20260609_en.svg', as: 'image', type: 'image/svg+xml' },
        { rel: 'preload', href: '/fonts/source-sans-3-latin-wght-normal.woff2', as: 'font', type: 'font/woff2', crossorigin: '' },
      ],
      style: [
        {
          innerHTML: [
            'html{background-color:#E3E3E3}',
            '#page-loader{position:fixed;inset:0;background:#E3E3E3;display:flex;align-items:center;justify-content:center;z-index:9999;transition:opacity .4s ease}',
            '#page-loader.out{opacity:0;pointer-events:none}',
            '@keyframes pl-spin{to{transform:rotate(360deg)}}',
            '#page-loader-ring{width:144px;height:144px;border:6px solid rgba(17,17,17,.12);border-top-color:#111;border-radius:50%;animation:pl-spin .75s linear infinite}',
            '@media (prefers-reduced-motion:reduce){#page-loader-ring{animation:none}}',
          ].join('')
        }
      ],
      script: [
        {
          innerHTML: '(function(){function mk(){var d=document.createElement("div");d.id="page-loader";var r=document.createElement("div");r.id="page-loader-ring";d.appendChild(r);document.body.appendChild(d);}if(document.body)mk();else document.addEventListener("DOMContentLoaded",mk);})();'
        }
      ]
    }
  },

  // Global CSS
  css: [
    '~/assets/css/tokens.css',
    '~/assets/css/main.css',
    '~/assets/css/leaflet.css',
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

  // Build Configuration
  build: {
    transpile: ['leaflet', '@vue-leaflet/vue-leaflet'],
  },

  // Nuxt.js Runtime Config
  runtimeConfig: {
    public: {
      apiBaseUrl: 'https://wp.publictransport.is/wp-json',
      googleAnalyticsMeasurementId: process.env.GOOGLE_ANALYTICS_ID || "G-877BES8YN8" // Set to empty string if no ID provided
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