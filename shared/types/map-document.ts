// The map document: the map drawing stored as one JSON file (ADR-0001).
// Field list follows the phase 1 spec, "The map document".

export interface Point {
  x: number
  y: number
}

/** The drawing's coordinate box. */
export interface MapBox {
  x: number
  y: number
  width: number
  height: number
}

export interface LineStyle {
  kind: 'solid' | 'dashed' | 'dotted'
  colour: string
}

export interface MapSegment {
  id: string
  /** The path from the drawing, unchanged (SVG path data). */
  geometry: string
  style: LineStyle
  /** Slugs of the routes that run on this segment. */
  routes: string[]
}

export interface TextStyle {
  font: string
  size: number
  weight: string
  italic: boolean
  colour: string
}

export interface MapLabel {
  text: string
  position: Point
  alignment: 'start' | 'middle' | 'end'
  style: TextStyle
}

export interface MapPlace {
  /** The place slug. */
  slug: string
  symbol: { kind: string; position: Point }
  label: MapLabel
}

export interface MapRouteBadge {
  /** The route slug. */
  route: string
  text: string
  position: Point
}

export interface MapSymbol {
  kind: 'ferry' | 'carFerry' | 'airport'
  position: Point
  /** The route slug, where the symbol stands for a route. */
  route?: string
}

export interface MapNote {
  text: string
  position: Point
  style: TextStyle
}

export interface MapDocument {
  box: MapBox
  /** Reference to the background SVG (coastline, glaciers, legend items). */
  background: string
  segments: MapSegment[]
  places: MapPlace[]
  routeBadges: MapRouteBadge[]
  symbols: MapSymbol[]
  notes: MapNote[]
}
