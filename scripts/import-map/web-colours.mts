// The drawing's line and badge colours, as the PDF's CMYK converts them, and
// the colour the live web map (`public/pt20260609_en.svg`, in git at 4bb7d29)
// draws the same lines and badges in. The conversion is brighter than the web
// map, so the import draws in the web palette instead. Found by laying the
// web map over the import: every segment and badge, matched by position,
// gave one web colour per drawing colour.
//
// A drawing colour with no entry here is kept as drawn and reported by the
// import: add it to the table once its web colour is known.

export const WEB_COLOURS: Record<string, string> = {
  '#ff2e17': '#c10d19', // Strætó red
  '#ff2f17': '#be1519',
  '#ff3019': '#c1141b',
  '#fe3118': '#be1c1a',
  '#ff4329': '#c5382a',
  '#ff6a20': '#cf661b',
  '#f3862c': '#cc8726',
  '#ffa93c': '#e4ab33', // orange
  '#95cc45': '#abc335', // green
  '#95cb45': '#abc335',
  '#36b64b': '#5ea343',
  '#3bb64c': '#63a443',
  '#00b9f2': '#009cdf',
  '#31a5dc': '#5c98d2', // Highland blue
  '#30a5dc': '#5c98d2', // the live map has #5c98d3, one step off: a conversion artefact
  '#31a6dc': '#5c98d2', // the live map has #5c99d3, one step off: a conversion artefact
  '#1468b8': '#3a61a7',
  '#006abb': '#1b61a9',
  '#8d5a39': '#845f3b',
  '#2c2e35': '#222220', // black
  '#7b7c80': '#7a7a7a',
  '#687575': '#797b7a',
  '#9b9c9f': '#9a9a9a',
  '#ffffff': '#ffffff',
}

/** The web colour for a drawing colour, or the drawing colour itself when the table has none. */
export function webColour(drawn: string, missing: Set<string>): string {
  const web = WEB_COLOURS[drawn.toLowerCase()]
  if (web) return web
  missing.add(drawn)
  return drawn
}
