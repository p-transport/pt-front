// The traveller's cookie choice (spec, "Site"; ANALYTICS.md), shared by the
// analytics plugin, the cookie banner and the cookie page. The choice is kept
// in localStorage under one key; whether the banner shows is shared state, so
// the cookie page can bring it back at once.

export const CONSENT_KEY = 'cookie_consent'
export const CONSENT_ACCEPTED = 'accepted'
export const CONSENT_REJECTED = 'rejected'
export type ConsentChoice = typeof CONSENT_ACCEPTED | typeof CONSENT_REJECTED

/** Sent on `window` when analytics is accepted, and when it is rejected or the choice is cleared. */
export const CONSENT_ACCEPTED_EVENT = 'cookie-consent-accepted'
export const CONSENT_WITHDRAWN_EVENT = 'cookie-consent-withdrawn'

/** The stored choice, or null when there is none or storage cannot be read. */
export function storedConsent(): ConsentChoice | null {
  try {
    const value = localStorage.getItem(CONSENT_KEY)
    return value === CONSENT_ACCEPTED || value === CONSENT_REJECTED ? value : null
  } catch {
    return null
  }
}

/** Stores a choice, or clears it with null, and tells the analytics plugin. */
export function storeConsent(choice: ConsentChoice | null) {
  try {
    if (choice) localStorage.setItem(CONSENT_KEY, choice)
    else localStorage.removeItem(CONSENT_KEY)
  } catch {
    // Storage refused: the choice holds for this page only.
  }
  window.dispatchEvent(new Event(choice === CONSENT_ACCEPTED ? CONSENT_ACCEPTED_EVENT : CONSENT_WITHDRAWN_EVENT))
}

/** Whether the consent banner shows. */
export function useConsentBanner() {
  return useState<boolean>('cookie-banner-visible', () => false)
}
