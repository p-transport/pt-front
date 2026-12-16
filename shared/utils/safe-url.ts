// Links from the dataset (operator and route websites, booking links, tours
// links, ads and the navigation's links) go into an `href` only when they are
// web addresses, so a `javascript:` value saved in WordPress never runs.
// The plugin drops the same values; this guards the site on its own.

/** The link when it is an absolute `http:` or `https:` address, otherwise null. */
export function safeUrl(value: string | null | undefined): string | null {
  if (!value) return null
  try {
    const { protocol } = new URL(value.trim())
    return protocol === 'http:' || protocol === 'https:' ? value : null
  } catch {
    return null
  }
}
