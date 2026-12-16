// The map document: the map drawing stored as one JSON file (ADR-0001).
// Field list follows the phase 1 spec, "The map document". Fields marked
// "Drawing:" are not in the spec's list; the imported drawing needs them to be
// drawn as it was drawn (ticket 04).
// Coordinates are the drawing's own: points, y pointing down.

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
  /** Drawing: line width; route lines and ferry lines differ. */
  width: number
  /** Drawing: dash pattern as drawn, for dashed and dotted lines. */
  dash?: number[]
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
  /** Family of the source font, e.g. "Franklin Gothic"; the open stand-in is chosen when drawing. */
  font: string
  size: number
  weight: string
  italic: boolean
  colour: string
  /** Drawing: set in the source font's condensed cut. */
  condensed?: boolean
  /** Drawing: horizontal scale of the glyphs, when not 1. */
  scaleX?: number
  /** Drawing: extra space between letters, in points. */
  letterSpacing?: number
}

/** Drawing: one line of a label or note that runs over several lines. */
export interface MapTextLine {
  text: string
  position: Point
  /** Present when the line's style differs from the label's. */
  style?: TextStyle
}

export interface MapLabel {
  /** The label's text; lines are separated by "\n". */
  text: string
  /** Anchor of the first line's baseline, per `alignment`. */
  position: Point
  alignment: 'start' | 'middle' | 'end'
  style: TextStyle
  /** Drawing: clockwise rotation in degrees about `position`. */
  angle?: number
  /** Drawing: each line, for a label that runs over more than one line. */
  lines?: MapTextLine[]
  /**
   * Set by hand: how far the label is moved from where the drawing sets it,
   * where the open fonts' widths would make it collide (ticket 16). Applies to
   * every line. Re-running the import keeps it.
   */
  offset?: Point
}

/** A place's mark on the map. */
export interface MapPlaceSymbol {
  kind: 'stop' | 'interchange'
  /** Centre of the mark. */
  position: Point
  /** Drawing: outline as drawn; interchange marks vary in size and rotation. */
  geometry: string
  /** Drawing: outline width as drawn. */
  strokeWidth: number
}

export interface MapPlace {
  /** The place slug; empty until the label is matched, and always empty on an orientation label. */
  slug: string
  /**
   * An orientation label, such as a glacier or an island name: it helps
   * travellers see where they are and is not a place (Arnór, ticket 08).
   */
  orientation?: boolean
  /** Drawing: absent for a place drawn as a label only, such as a glacier. */
  symbol?: MapPlaceSymbol
  /** Drawing: further marks of the place, where it is drawn on parallel lines or at line ends. */
  marks?: MapPlaceSymbol[]
  /** Text is empty for a place drawn as an unlabelled mark, such as an airport beside its town. */
  label: MapLabel
}

export interface MapRouteBadge {
  /** The route slug; empty until assigned. */
  route: string
  text: string
  /** Centre of the badge. */
  position: Point
  /** Drawing: size as drawn. */
  width: number
  height: number
  /** Drawing: badge colour as drawn. */
  colour: string
}

/** Drawing: one shape of a symbol's artwork, as SVG path attributes. */
export interface MapSymbolPath {
  d: string
  fill?: string
  stroke?: string
  strokeWidth?: number
  evenOdd?: boolean
}

export interface MapSymbol {
  /** Drawing: "oneWay" is the arrow beside a one-way route. */
  kind: 'ferry' | 'carFerry' | 'airport' | 'oneWay'
  /** Centre of the symbol. */
  position: Point
  /** The route slug, where the symbol stands for a route. */
  route?: string
  /** Drawing: the symbol's artwork as drawn. */
  paths: MapSymbolPath[]
}

export interface MapNote {
  text: string
  position: Point
  style: TextStyle
  /** Drawing: as on a label. */
  alignment: 'start' | 'middle' | 'end'
  angle?: number
  lines?: MapTextLine[]
  /** Drawing: a box drawn behind the note. */
  box?: MapBox & { colour: string }
  /** Set by hand: as on a label; the box moves with the note. */
  offset?: Point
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
