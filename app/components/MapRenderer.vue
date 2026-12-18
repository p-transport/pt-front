<!--
  Map renderer (spec, "Site"): draws the background and the map document as
  live SVG (ADR-0002), one element per segment, place, badge, symbol and note.

  Props:
  - `document`: the map document.
  - `view`: the part of the drawing to show, in drawing coordinates. Without
    it the whole drawing is shown. Give it the aspect ratio of the element the
    renderer fills, as the pan and zoom module does.
  - `highlight`: segment ids, place slugs and route slugs to highlight. While
    it holds anything, each segment, place, badge and symbol carries
    `data-highlight="on"` or `data-highlight="off"` for the page to style
    (badges and symbols by their route). Highlighted segments are drawn again
    on top with a white casing, and highlighted places get a ring.
  - `dimmed`: segment ids and route slugs the mode filter switches off. Those
    segments, and the badges and symbols of those routes, carry
    `data-filtered="off"` for the page to style. It is independent of
    `highlight`.
  - `placeLinks`: for each place slug that can be selected, its accessible
    name and address. Those places become links, reachable by keyboard in
    reading order (top to bottom, then left to right), with a ring that shows
    on keyboard focus and, for the page to style, on hover.
  - `segmentLinks`: the lines that can be selected, each with its segment ids
    (the first is the one its activation names), its accessible name and its
    address. Each line gets a tap target wider than the drawn line, under the
    places so a place wins where they overlap, and a link reachable by keyboard
    after the places, in reading order. The segments of a line under a mouse
    carry `data-hover="on"` and get a lighter casing. Without it, every
    segment is a target of its own, as the tagging page needs.

  Emits `activate` with `{ kind, index }` when an element is clicked, where
  `index` is the element's position in its list in the document. A place
  link's own navigation is prevented: the page decides what activating means.
-->
<template>
  <svg
    class="map-renderer"
    :viewBox="`${shown.x} ${shown.y} ${shown.width} ${shown.height}`"
    preserveAspectRatio="xMidYMid meet"
    @click="onClick"
    @pointerover="onPointerOver"
    @pointerout="onPointerOut"
  >
    <image
      :href="document.background"
      :x="document.box.x"
      :y="document.box.y"
      :width="document.box.width"
      :height="document.box.height"
    />
    <g fill="none">
      <path
        v-for="(s, i) in document.segments"
        :key="s.id"
        data-kind="segment"
        :data-index="i"
        :data-highlight="highlightOf(segmentSet, s.id)"
        :data-filtered="filteredOf(dimmedSegmentSet, s.id)"
        :data-hover="hoveredSegments.has(s.id) ? 'on' : undefined"
        :d="s.geometry"
        :stroke="s.style.colour"
        :stroke-width="s.style.width"
        :stroke-dasharray="s.style.dash?.join(' ')"
      />
    </g>
    <g v-if="cased.length || hoverCased.length" class="map-casing" fill="none" aria-hidden="true">
      <template v-for="s in hoverCased" :key="`hover-${s.id}`">
        <path class="map-casing-hover" :d="s.geometry" stroke="#ffffff" :stroke-width="s.style.width + CASING * 2" stroke-linecap="round" stroke-linejoin="round" />
        <path :d="s.geometry" :stroke="s.style.colour" :stroke-width="s.style.width" :stroke-dasharray="s.style.dash?.join(' ')" />
      </template>
      <template v-for="s in cased" :key="s.id">
        <path :d="s.geometry" stroke="#ffffff" :stroke-width="s.style.width + CASING * 2" stroke-linecap="round" stroke-linejoin="round" />
        <path :d="s.geometry" :stroke="s.style.colour" :stroke-width="s.style.width" :stroke-dasharray="s.style.dash?.join(' ')" />
      </template>
    </g>
    <g v-if="lines.length" class="map-hits" aria-hidden="true">
      <path
        v-for="(l, i) in lines"
        :key="l.id"
        class="map-hit"
        data-kind="segment"
        :data-index="l.index"
        :data-line="i"
        :d="l.geometry"
      />
    </g>
    <g v-for="(s, i) in document.symbols" :key="`symbol-${i}`" data-kind="symbol" :data-index="i" :data-highlight="s.route ? highlightOf(routeSet, s.route) : highlightOf(routeSet, '')" :data-filtered="s.route ? filteredOf(dimmedRouteSet, s.route) : undefined">
      <path
        v-for="(q, j) in s.paths"
        :key="j"
        :d="q.d"
        :fill="q.fill ?? 'none'"
        :stroke="q.stroke"
        :stroke-width="q.strokeWidth"
        :fill-rule="q.evenOdd ? 'evenodd' : undefined"
      />
    </g>
    <g v-for="(b, i) in document.routeBadges" :key="`badge-${i}`" data-kind="badge" :data-index="i" :data-highlight="highlightOf(routeSet, b.route)" :data-filtered="filteredOf(dimmedRouteSet, b.route)">
      <rect :x="b.position.x - b.width / 2" :y="b.position.y - b.height / 2" :width="b.width" :height="b.height" :fill="b.colour" />
      <text :x="b.position.x" :y="b.position.y + 3.8" text-anchor="middle" :fill="badgeTextColour(b.colour)" :style="fontStyle(badgeStyle)" font-size="10.76">{{ b.text }}</text>
    </g>
    <g v-for="(n, i) in document.notes" :key="`note-${i}`" data-kind="note" :data-index="i">
      <rect v-if="n.box" :x="n.box.x + (n.offset?.x ?? 0)" :y="n.box.y + (n.offset?.y ?? 0)" :width="n.box.width" :height="n.box.height" :fill="n.box.colour" />
      <text v-for="(l, j) in linesOf(n)" :key="j" v-bind="textAttrs(n, l)">{{ l.text }}</text>
    </g>
    <component
      :is="link ? 'a' : 'g'"
      v-for="{ place: p, index: i, link } in placesInOrder"
      :key="`place-${i}`"
      data-kind="place"
      :data-index="i"
      :data-slug="p.slug || undefined"
      :data-highlight="highlightOf(placeSet, p.slug)"
      :href="link?.href"
      :aria-label="link?.name"
    >
      <rect v-if="link || placeSet.has(p.slug)" class="map-ring" v-bind="ringOf(p)" aria-hidden="true" />
      <path
        v-for="(m, j) in marksOf(p)"
        :key="j"
        :d="m.geometry"
        :stroke-width="m.strokeWidth"
        fill="#ffffff"
        stroke="#2c2e35"
      />
      <template v-if="p.label.text">
        <text v-for="(l, j) in linesOf(p.label)" :key="`l${j}`" v-bind="textAttrs(p.label, l)">{{ l.text }}</text>
      </template>
    </component>
    <a
      v-for="l in linesInOrder"
      :key="`line-${l.id}`"
      class="map-line-link"
      data-kind="segment"
      :data-index="l.index"
      :data-line-id="l.id"
      :href="l.href"
      :aria-label="l.name"
    >
      <path class="map-line-focus" :d="l.geometry" aria-hidden="true" />
    </a>
  </svg>
</template>

<script lang="ts">
export type MapElementKind = 'segment' | 'place' | 'badge' | 'symbol' | 'note'

/** What was activated: the kind of element and its index in the document's list. */
export interface MapActivation {
  kind: MapElementKind
  index: number
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { MapBox, MapDocument, MapLabel, MapNote, MapPlace, MapPlaceSymbol, MapTextLine, Point, TextStyle } from '~~/shared/types/map-document'
import { MAP_FONT_STAND_INS, standInFor } from '~~/shared/utils/map-fonts'
import { badgeTextColour } from '~~/shared/utils/badge-contrast'

const props = defineProps<{
  document: MapDocument
  view?: MapBox
  highlight?: { segments?: string[], places?: string[], routes?: string[] }
  dimmed?: { segments?: string[], routes?: string[] }
  placeLinks?: Record<string, { name: string, href: string }>
  segmentLinks?: { segments: string[], name: string, href: string }[]
}>()

const emit = defineEmits<{ activate: [activation: MapActivation] }>()

const shown = computed(() => props.view ?? props.document.box)

const segmentSet = computed(() => new Set(props.highlight?.segments ?? []))
const placeSet = computed(() => new Set(props.highlight?.places ?? []))
const routeSet = computed(() => new Set(props.highlight?.routes ?? []))
const dimmedSegmentSet = computed(() => new Set(props.dimmed?.segments ?? []))
const dimmedRouteSet = computed(() => new Set(props.dimmed?.routes ?? []))
const highlighting = computed(() => segmentSet.value.size > 0 || placeSet.value.size > 0 || routeSet.value.size > 0)

/** Width of the white casing on each side of a highlighted segment, in drawing units. */
const CASING = 1.5
const cased = computed(() => props.document.segments.filter(s => segmentSet.value.has(s.id)))

/** The selectable lines, each with its segments' paths joined into one. */
const lines = computed(() => {
  const segments = new Map(props.document.segments.map((s, i) => [s.id, { s, i }]))
  return (props.segmentLinks ?? []).map((link) => {
    const members = link.segments.map(id => segments.get(id)).filter(m => m !== undefined)
    return {
      ...link,
      id: link.segments[0] ?? '',
      index: members[0]?.i ?? -1,
      geometry: members.map(m => m.s.geometry).join(' '),
    }
  }).filter(l => l.index >= 0)
})

/** Lines in reading order by the middle of each, after the places. */
const linesInOrder = computed(() => {
  const band = 24
  const middle = (d: string): Point => {
    const box = pathBox(d) ?? { x: 0, y: 0, width: 0, height: 0 }
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }
  return lines.value
    .map(l => ({ ...l, middle: middle(l.geometry) }))
    .sort((a, b) => Math.floor(a.middle.y / band) - Math.floor(b.middle.y / band) || a.middle.x - b.middle.x)
})

// Hover, for a mouse only: touch has no hover.
const hoveredLine = ref<number | null>(null)
const hoveredSegments = computed(() => new Set(hoveredLine.value === null ? [] : lines.value[hoveredLine.value]?.segments ?? []))
const hoverCased = computed(() => props.document.segments.filter(s => hoveredSegments.value.has(s.id) && !segmentSet.value.has(s.id)))

function onPointerOver(event: PointerEvent) {
  const hit = (event.target as Element).closest('.map-hit')
  hoveredLine.value = hit && event.pointerType === 'mouse' ? Number(hit.getAttribute('data-line')) : null
}

function onPointerOut(event: PointerEvent) {
  if ((event.target as Element).closest('.map-hit')) hoveredLine.value = null
}

const anchorOf = (p: MapPlace): Point => p.symbol?.position ?? p.label.position
/** Places in reading order, so the keyboard reaches them top to bottom, then left to right. */
const placesInOrder = computed(() => {
  const band = 24 // drawing units: places this close in height read as one row
  return props.document.places
    .map((place, index) => ({ place, index, link: place.slug ? props.placeLinks?.[place.slug] : undefined }))
    .sort((a, b) => {
      const pa = anchorOf(a.place)
      const pb = anchorOf(b.place)
      return Math.floor(pa.y / band) - Math.floor(pb.y / band) || pa.x - pb.x
    })
})

/** Bounding box of the numbers in SVG path data written with absolute coordinates. */
function pathBox(d: string): MapBox | null {
  const n = (d.match(/-?\d*\.?\d+(?:e-?\d+)?/gi) ?? []).map(Number)
  if (n.length < 2) return null
  const xs = n.filter((_, i) => i % 2 === 0)
  const ys = n.filter((_, i) => i % 2 === 1)
  const x = Math.min(...xs)
  const y = Math.min(...ys)
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y }
}

/** The ring around a place: around its marks, or around its label when it has none. */
function ringOf(p: MapPlace) {
  const pad = 4
  const boxes = marksOf(p).map(m => pathBox(m.geometry)).filter((b): b is MapBox => b !== null)
  let box: MapBox
  if (boxes.length) {
    const x = Math.min(...boxes.map(b => b.x))
    const y = Math.min(...boxes.map(b => b.y))
    box = { x, y, width: Math.max(...boxes.map(b => b.x + b.width)) - x, height: Math.max(...boxes.map(b => b.y + b.height)) - y }
    const side = Math.max(box.width, box.height)
    box = { x: box.x + box.width / 2 - side / 2, y: box.y + box.height / 2 - side / 2, width: side, height: side }
  }
  else {
    // Label only: an estimate of the label's extent from its text and size.
    const lines = linesOf(p.label)
    const size = p.label.style.size
    const width = Math.max(...lines.map(l => l.text.length)) * size * (p.label.style.condensed ? 0.42 : 0.52)
    const start = p.label.alignment === 'start' ? 0 : p.label.alignment === 'middle' ? width / 2 : width
    const offset = p.label.offset ?? { x: 0, y: 0 }
    const top = Math.min(...lines.map(l => l.position.y)) + offset.y - size * 0.8
    const bottom = Math.max(...lines.map(l => l.position.y)) + offset.y + size * 0.25
    box = { x: p.label.position.x + offset.x - start, y: top, width, height: bottom - top }
  }
  const width = box.width + pad * 2
  const height = box.height + pad * 2
  return { x: box.x - pad, y: box.y - pad, width, height, rx: Math.min(width, height) / 2 }
}
const highlightOf = (set: Set<string>, key: string) =>
  highlighting.value ? (set.has(key) ? 'on' : 'off') : undefined

const filteredOf = (set: Set<string>, key: string) => (set.has(key) ? 'off' : undefined)

const marksOf = (p: MapPlace): MapPlaceSymbol[] => [...(p.symbol ? [p.symbol] : []), ...(p.marks ?? [])]
const linesOf = (t: MapLabel | MapNote): MapTextLine[] => t.lines ?? [{ text: t.text, position: t.position }]

// Badge text is white or near-black, whichever passes on the badge colour.
const badgeStyle: TextStyle = { font: 'Myriad Pro', size: 10.76, weight: '700', italic: false, colour: '#ffffff' }

// Each source cut is drawn in its open stand-in (shared/utils/map-fonts.ts).
function fontStyle(style: TextStyle) {
  const standIn = standInFor(style) ?? MAP_FONT_STAND_INS['Myriad Pro Regular']!
  return {
    fontFamily: standIn.family,
    fontWeight: standIn.weight,
    fontStyle: standIn.italic ? 'italic' : 'normal',
    fontStretch: standIn.stretch,
  }
}

function textAttrs(t: MapLabel | MapNote, line: MapTextLine) {
  const style = line.style ?? t.style
  const offset = t.offset ?? { x: 0, y: 0 }
  return {
    'transform': `translate(${line.position.x + offset.x} ${line.position.y + offset.y}) rotate(${t.angle ?? 0}) scale(${style.scaleX ?? 1} 1)`,
    'text-anchor': t.alignment,
    'fill': style.colour,
    'font-size': style.size,
    'letter-spacing': style.letterSpacing,
    'style': fontStyle(style),
  }
}

/**
 * Lines' tap targets are wider than the lines and overlap where lines run
 * close together: of the targets under the pointer, the nearest line wins.
 */
function nearestHit(event: MouseEvent, fallback: Element): Element {
  const hits = document.elementsFromPoint(event.clientX, event.clientY)
    .filter((e): e is SVGPathElement => e instanceof SVGPathElement && e.classList.contains('map-hit'))
  const matrix = hits[0]?.getScreenCTM()?.inverse()
  if (hits.length < 2 || !matrix) return fallback
  const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix)
  const distance = (path: SVGPathElement) => {
    const length = path.getTotalLength()
    let best = Infinity
    for (let d = 0; d <= length; d += 1) {
      const p = path.getPointAtLength(d)
      best = Math.min(best, Math.hypot(p.x - at.x, p.y - at.y))
    }
    return best
  }
  return hits.map(h => ({ h, d: distance(h) })).sort((a, b) => a.d - b.d)[0]!.h
}

function onClick(event: MouseEvent) {
  let el = (event.target as Element).closest('[data-kind]')
  if (!el) return
  if (el.classList.contains('map-hit')) el = nearestHit(event, el)
  // Let a modified click on a place link open it as a link (new tab, window).
  if (el.tagName === 'a' && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)) return
  event.preventDefault()
  emit('activate', { kind: el.getAttribute('data-kind') as MapElementKind, index: Number(el.getAttribute('data-index')) })
}
</script>

<style scoped>
.map-renderer {
  display: block;
}

.map-casing {
  pointer-events: none;
}

/* Hover is the lighter version of the selection's casing. */
.map-casing-hover {
  opacity: 0.6;
}

/* A line's tap target: wide enough for a finger at any zoom, drawn under the
   places so a place wins where they overlap. */
.map-hit {
  fill: none;
  stroke: transparent;
  stroke-width: 24px;
  stroke-linecap: round;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
  pointer-events: stroke;
  cursor: pointer;
}

/* A place link catches taps over its whole ring, above the lines' targets. */
a[data-kind='place'] > .map-ring {
  pointer-events: all;
}

.map-line-link {
  outline: none;
  pointer-events: none;
}

.map-line-focus {
  fill: none;
  stroke: var(--color-focus);
  stroke-width: 4px;
  stroke-dasharray: 6 3;
  vector-effect: non-scaling-stroke;
  opacity: 0;
  filter: drop-shadow(0 0 1px #ffffff) drop-shadow(0 0 1px #ffffff);
}

.map-line-link:focus-visible > .map-line-focus {
  opacity: 1;
}

/* The ring: near-black on a white halo, so it reads on the map's colours. */
.map-ring {
  fill: none;
  stroke: var(--color-focus);
  stroke-width: 2.5;
  paint-order: stroke;
  opacity: 0;
  transition: opacity var(--duration-fast) var(--ease-standard);
  filter: drop-shadow(0 0 1px #ffffff) drop-shadow(0 0 1px #ffffff);
}

[data-kind='place'][data-highlight='on'] > .map-ring {
  opacity: 1;
}

a[data-kind='place'] {
  cursor: pointer;
  outline: none;
}

a[data-kind='place']:focus-visible > .map-ring {
  opacity: 1;
  stroke-dasharray: 4 2;
}
</style>
