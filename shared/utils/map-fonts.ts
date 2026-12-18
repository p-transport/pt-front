// Map fonts (spec, "Fonts"; DESIGN.md, Type): each cut of the source drawing's
// fonts and the open font that stands in for it on the site. The import stops
// on a cut that is not listed here; the map renderer draws each label and note
// in its cut's stand-in. Families are the tokens in `app/assets/css/tokens.css`.

import type { TextStyle } from '../types/map-document'

export interface MapFontStandIn {
  /** The stand-in's name, for people: family and cut. */
  name: string
  /** CSS font family (a token). */
  family: string
  weight: number
  italic: boolean
  /** CSS font stretch. */
  stretch: string
}

const sourceSans = 'var(--font-map)'
const openSans = 'var(--font-map-condensed)'
const condensed = 'var(--font-map-condensed-stretch)'
const libreFranklin = 'var(--font-map-franklin)'

/** Source cut, as `sourceCutOf` names it, to its stand-in. */
export const MAP_FONT_STAND_INS: Record<string, MapFontStandIn> = {
  'Myriad Pro Regular': { name: 'Source Sans 3 Regular', family: sourceSans, weight: 400, italic: false, stretch: '100%' },
  'Myriad Pro Bold': { name: 'Source Sans 3 Bold', family: sourceSans, weight: 700, italic: false, stretch: '100%' },
  'Myriad Pro Condensed': { name: 'Open Sans Condensed Regular (75% width)', family: openSans, weight: 400, italic: false, stretch: condensed },
  'Myriad Pro Bold Condensed': { name: 'Open Sans Condensed Bold (75% width)', family: openSans, weight: 700, italic: false, stretch: condensed },
  'Myriad Pro Semibold Italic': { name: 'Source Sans 3 Semibold Italic', family: sourceSans, weight: 600, italic: true, stretch: '100%' },
  'Franklin Gothic Book': { name: 'Libre Franklin Regular', family: libreFranklin, weight: 400, italic: false, stretch: '100%' },
  'Franklin Gothic Medium Italic': { name: 'Libre Franklin Semibold Italic', family: libreFranklin, weight: 600, italic: true, stretch: '100%' },
}

const WEIGHT_NAMES: Record<string, string> = { 400: 'Regular', 500: 'Medium', 600: 'Semibold', 700: 'Bold' }

/** The source cut a text style was set in, e.g. "Myriad Pro Bold Condensed" or "Franklin Gothic Book". */
export function sourceCutOf(style: TextStyle): string {
  // Franklin Gothic's regular weight is called Book.
  const weight = style.font === 'Franklin Gothic' && style.weight === '400' ? 'Book' : WEIGHT_NAMES[style.weight] ?? style.weight
  const parts = [style.font, weight, style.condensed ? 'Condensed' : '', style.italic ? 'Italic' : '']
  // "Regular" is dropped before "Condensed" or "Italic", as the cuts are named.
  if (parts[1] === 'Regular' && (style.condensed || style.italic)) parts[1] = ''
  return parts.filter(Boolean).join(' ')
}

/** The stand-in for a text style's source cut; undefined when the cut has none. */
export function standInFor(style: TextStyle): MapFontStandIn | undefined {
  return MAP_FONT_STAND_INS[sourceCutOf(style)]
}
