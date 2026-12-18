// Google Analytics behind the cookie banner (spec, "Site"; ANALYTICS.md).
// Nothing loads and nothing is sent until the traveller accepts analytics
// cookies, and withdrawing consent (rejecting, or clearing the choice on
// /cookies) stops it at once and deletes its cookies. The measurement ID comes
// only from the environment: without one, tracking is off.

import { CONSENT_ACCEPTED, CONSENT_ACCEPTED_EVENT, CONSENT_WITHDRAWN_EVENT, storedConsent } from '~/composables/useConsent'

/** The events the site sends, each with the slug of the item it concerns. */
export type AnalyticsEvent =
  | 'place_select'
  | 'route_select'
  | 'operator_select'
  | 'search'
  | 'filter'
  | 'booking_click'
  | 'ticket_click'
  | 'ad_click'
  | 'pdf_open'

export type AnalyticsParams = { slug: string } & Record<string, string | boolean>

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

const consented = () => storedConsent() === CONSENT_ACCEPTED

/** Deletes Google Analytics' cookies on this host and on each parent domain it may have used. */
function deleteAnalyticsCookies() {
  const names = document.cookie.split(';').map(c => c.split('=')[0]!.trim()).filter(n => /^(_ga|_ga_.+|_gid|_gat.*)$/.test(n))
  const labels = location.hostname.split('.')
  const domains = labels.map((_, i) => labels.slice(i).join('.')).filter(d => d.includes('.'))
  const scopes = ['', ...domains.flatMap(d => [`; domain=${d}`, `; domain=.${d}`])]
  for (const name of names) {
    for (const scope of scopes) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${scope}`
  }
}

export default defineNuxtPlugin(() => {
  const measurementId = String(useRuntimeConfig().public.googleAnalyticsMeasurementId ?? '')
  const enabled = /^G-[A-Z0-9]+$/i.test(measurementId)
  let loaded = false
  // gtag.js stops sending while this window property is true.
  const disableKey = `ga-disable-${measurementId}`
  const setDisabled = (disabled: boolean) => {
    (window as unknown as Record<string, unknown>)[disableKey] = disabled
  }

  function load() {
    if (!enabled || !consented()) return
    setDisabled(false)
    if (loaded) {
      // Accepted again after a withdrawal on the same page.
      window.gtag?.('consent', 'update', { analytics_storage: 'granted' })
      return
    }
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

  function withdraw() {
    if (!enabled) return
    setDisabled(true)
    if (loaded) window.gtag?.('consent', 'update', { analytics_storage: 'denied' })
    deleteAnalyticsCookies()
  }

  load()
  // The banner and the cookie page announce a change; the stored choice is what counts.
  window.addEventListener(CONSENT_ACCEPTED_EVENT, load)
  window.addEventListener(CONSENT_WITHDRAWN_EVENT, withdraw)

  /** Sends one event, and only while consent stands: it can be withdrawn on /cookies. */
  function track(event: AnalyticsEvent, params: AnalyticsParams) {
    if (!loaded || !consented()) return
    window.gtag?.('event', event, params)
  }

  return { provide: { track } }
})
