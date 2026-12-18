// Badge text colour (spec, "Site"): near-black or white, whichever has the
// higher contrast against the operator colour, by WCAG 2.2's contrast ratio.

const NEAR_BLACK = '#111111' // --grey-950, the interface's text colour
const WHITE = '#ffffff'

/** Red, green and blue in 0–255 from `#rgb`, `#rrggbb`, `rgb()` or `rgba()`; null when unreadable. */
function channels(colour: string): [number, number, number] | null {
  const c = colour.trim().toLowerCase()
  const hex = c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/)
  if (hex) {
    const h = hex[1]!.length === 3 ? [...hex[1]!].map(d => d + d).join('') : hex[1]!
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)) as [number, number, number]
  }
  const rgb = c.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/)
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])]
  return null
}

function luminance([r, g, b]: [number, number, number]): number {
  const linear = (v: number) => {
    const s = v / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)

/** The text colour for a badge on `background`; near-black when the colour cannot be read. */
export function badgeTextColour(background: string): typeof NEAR_BLACK | typeof WHITE {
  const rgb = channels(background)
  if (!rgb) return NEAR_BLACK
  const l = luminance(rgb)
  return ratio(l, luminance([255, 255, 255])) > ratio(l, luminance([17, 17, 17])) ? WHITE : NEAR_BLACK
}
