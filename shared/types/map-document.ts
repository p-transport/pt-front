// The map document: the map drawing stored as data (ADR-0001).
// Field list from `.scratch/public-map-phase-1/spec.md`, "The map document".
// Coordinates are in the drawing's own space: points, y pointing down.

export interface MapDocument {
  /** The drawing's coordinate box; the SVG viewBox of the map. */
  box: { x: number, y: number, width: number, height: number }
  /** Path of the background SVG under `public/`, in the same coordinate space. */
  background: string
  segments: Segment[]
  places: MapPlace[]
  badges: RouteBadge[]
  symbols: MapSymbol[]
  notes: MapNote[]
}

export interface Segment {
  id: string
  /** SVG path data, unchanged from the drawing. */
  d: string
  style: LineStyle
  /** Slugs of the routes that run on this segment. */
  routes: string[]
}

export interface LineStyle {
  kind: 'solid' | 'dashed' | 'dotted'
  color: string
  width: number
  /** Dash pattern as drawn, for dashed and dotted lines. */
  dash?: number[]
}

export interface MapPlace {
  /** Slug of the place in the dataset; empty until the label is matched. */
  slug: string
  /** The place's mark on the map; absent for places drawn as a label only, such as a glacier. */
  symbol?: PlaceSymbol
  /** Further marks of the same place, where it is drawn on parallel lines or at line ends. */
  marks?: PlaceSymbol[]
  label: Label
}

export interface PlaceSymbol {
  kind: 'stop' | 'interchange'
  /** Centre of the mark. */
  x: number
  y: number
  /** Outline as drawn. */
  d: string
  strokeWidth: number
}

export interface Label {
  /** The label's text; lines are separated by "\n". */
  text: string
  /** Anchor of the first line's baseline, per `align`. */
  x: number
  y: number
  align: 'start' | 'middle' | 'end'
  style: TextStyle
  /** Clockwise rotation in degrees about (x, y). */
  angle?: number
  /** Each line of a label that runs over more than one line. */
  lines?: LabelLine[]
}

export interface LabelLine {
  text: string
  x: number
  y: number
  /** Present when the line's style differs from the label's. */
  style?: TextStyle
}

export interface TextStyle {
  /** The source drawing's font, e.g. "FranklinGothic-Book"; the stand-in open font is chosen when drawing. */
  font: string
  size: number
  /** Horizontal scale of the glyphs, when not 1. */
  scaleX?: number
  /** Extra space between letters, in points. */
  letterSpacing?: number
  color: string
}

export interface RouteBadge {
  /** Slug of the route; empty until assigned. */
  route: string
  text: string
  /** Centre of the badge. */
  x: number
  y: number
  width: number
  height: number
  /** Badge colour as drawn. */
  color: string
}

export interface MapSymbol {
  kind: 'ferry' | 'car-ferry' | 'airport' | 'one-way'
  /** Centre of the mark. */
  x: number
  y: number
  /** Slug of the route the mark stands for, where it stands for one; empty until assigned. */
  route?: string
  /** The mark's artwork as drawn. */
  paths: SymbolPath[]
}

export interface SymbolPath {
  d: string
  fill?: string
  stroke?: string
  strokeWidth?: number
  evenOdd?: boolean
}

export interface MapNote {
  text: string
  x: number
  y: number
  align: 'start' | 'middle' | 'end'
  style: TextStyle
  angle?: number
  lines?: LabelLine[]
  /** A box drawn behind the note. */
  box?: { x: number, y: number, width: number, height: number, color: string }
}
