// Google Analytics behind the cookie banner (spec, "Site"; ANALYTICS.md).
// Nothing loads and nothing is sent until the traveller accepts analytics
// cookies. The measurement ID comes only from the environment: without one,
// tracking is off.

/** The events the site sends, each with the slug of the item it concerns. */
export type AnalyticsEvent =
  | 'place_select'
  | 'route_select'
  | 'operator_select'
  | 'search'
  | 'filter'
  | 'booking_click'
  | 'ad_click'
  | 'pdf_open'

export type AnalyticsParams = { slug: string } & Record<string, string | boolean>

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

const CONSENT_KEY = 'cookie_consent'

function consented(): boolean {
  try {
    return localStorage.getItem(CONSENT_KEY) === 'accepted'
  } catch {
    return false
  }
}

export default defineNuxtPlugin(() => {
  const measurementId = String(useRuntimeConfig().public.googleAnalyticsMeasurementId ?? '')
  const enabled = /^G-[A-Z0-9]+$/i.test(measurementId)
  let loaded = false

  function load() {
    if (loaded || !enabled || !consented()) return
    loaded = true
    const dataLayer = (window.dataLayer = window.dataLayer || [])
    // gtag.js reads the arguments object, not an array.
    window.gtag = function gtag() {
      dataLayer.push(arguments)
    }
    window.gtag('js', new Date())
    window.gtag('config', measurementId)
    const script = document.createElement('script')
    script.async = true
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`
    document.head.appendChild(script)
  }

  load()
  // The banner announces an acceptance; the stored choice is what counts.
  window.addEventListener('cookie-consent-accepted', load)

  /** Sends one event, and only while consent stands: it can be withdrawn on /cookies. */
  function track(event: AnalyticsEvent, params: AnalyticsParams) {
    if (!loaded || !consented()) return
    window.gtag?.('event', event, params)
  }

  return { provide: { track } }
})
