<!--
  Development only: the font check (ticket 16). The source drawing
  (map-source/PT2026kort_EN_05jun2026.pdf, English text only) and the map as
  the site draws it from data/map-document.json, side by side or one over the
  other, at the same view, so the open fonts can be judged against the
  source's fonts with the real place names.

  "Find overlaps" measures every label and note as the browser draws it and
  lists those that overlap another label, a symbol, a place mark or a route
  badge. Pages under /dev are removed from production builds in
  nuxt.config.ts.
-->
<template>
  <div class="fonts">
    <header class="fonts__top">
      <h1>Font check: the print map and the website map</h1>
      <p class="fonts__intro">
        <strong>Print map</strong> is the June 2026 drawing in its own fonts.
        <strong>Website map</strong> is the same map as the website draws it, in the open fonts listed below.
        Click either map to zoom in on that spot. Nothing on this page changes the map.
      </p>
      <div class="fonts__bar">
        <span class="fonts__group" role="group" aria-label="View">
          <button type="button" :aria-pressed="isWholeMap" @click="view = doc.box">Whole map</button>
          <button v-for="r in regions" :key="r.name" type="button" :aria-pressed="view === r.view" @click="view = r.view">{{ r.name }}</button>
        </span>
      </div>
      <div class="fonts__bar">
        <span class="fonts__group" role="group" aria-label="Layout">
          <button type="button" :aria-pressed="layout === 'side'" @click="layout = 'side'">Side by side</button>
          <button type="button" :aria-pressed="layout === 'over'" @click="layout = 'over'">One over the other</button>
        </span>
        <label v-if="layout === 'over'" class="fonts__fade">
          Print map
          <input v-model.number="fade" type="range" min="0" max="100" step="5">
          Website map
        </label>
        <button type="button" @click="findOverlaps">Find overlaps</button>
        <label v-if="overlaps"><input v-model="showOverlaps" type="checkbox"> Mark them on the website map</label>
      </div>
    </header>

    <div class="fonts__panes" :class="`fonts__panes--${layout}`">
      <figure class="fonts__pane">
        <figcaption>Print map</figcaption>
        <div class="fonts__frame" :style="frameStyle" @click="zoomAt">
          <canvas ref="canvas" class="fonts__layer" />
          <p v-if="pdfStatus" class="fonts__status" role="status">{{ pdfStatus }}</p>
          <div v-if="layout === 'over'" class="fonts__layer" :style="{ opacity: fade / 100 }">
            <MapRenderer :document="doc" :view="view" class="fonts__layer" role="img" aria-label="Website map" />
          </div>
        </div>
      </figure>
      <figure v-if="layout === 'side'" class="fonts__pane">
        <figcaption>Website map</figcaption>
        <div class="fonts__frame" :style="frameStyle" @click="zoomAt">
          <MapRenderer ref="site" :document="doc" :view="view" class="fonts__layer" role="img" aria-label="Website map" />
          <svg v-if="overlaps && showOverlaps" class="fonts__layer fonts__marks" :viewBox="`${view.x} ${view.y} ${view.width} ${view.height}`" aria-hidden="true">
            <template v-for="(o, i) in overlaps" :key="i">
              <polygon :points="pointsOf(o.a.quad)" />
              <polygon :points="pointsOf(o.b.quad)" />
            </template>
          </svg>
        </div>
      </figure>
    </div>

    <section class="fonts__notes">
      <h2>Fonts</h2>
      <table>
        <thead>
          <tr><th>Print map font</th><th>Website font</th><th>Used for</th></tr>
        </thead>
        <tbody>
          <tr v-for="c in cuts" :key="c.cut">
            <td>{{ c.cut }}</td>
            <td>{{ c.standIn }}</td>
            <td>{{ c.usedFor }}</td>
          </tr>
        </tbody>
      </table>

      <h2>Overlaps</h2>
      <p v-if="!overlaps">Press “Find overlaps” to measure the website map.</p>
      <template v-else>
        <p role="status">
          {{ overlaps.length }} {{ overlaps.length === 1 ? 'overlap' : 'overlaps' }} on the website map
          ({{ measured }} labels and notes measured).
        </p>
        <ul class="fonts__list">
          <li v-for="(o, i) in overlaps" :key="i">
            <button type="button" @click="view = around(o)">
              {{ o.a.name }} overlaps {{ o.b.name }} by {{ o.depth.toFixed(1) }} pt
            </button>
          </li>
        </ul>
        <p>{{ closeCalls.length }} more {{ closeCalls.length === 1 ? 'pair is' : 'pairs are' }} less than {{ CLEARANCE }} pt apart without touching.</p>
        <ul class="fonts__list fonts__list--close">
          <li v-for="(o, i) in closeCalls" :key="i">
            <button type="button" @click="view = around(o)">
              {{ o.a.name }} is {{ o.depth.toFixed(1) }} pt from {{ o.b.name }}
            </button>
          </li>
        </ul>
      </template>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import type { MapBox, MapDocument, Point } from '~~/shared/types/map-document'
import { MAP_FONT_STAND_INS } from '~~/shared/utils/map-fonts'
import draft from '~~/data/map-document.json'
import pdfUrl from '~~/map-source/PT2026kort_EN_05jun2026.pdf?url'
import MapRenderer from '~/components/MapRenderer.vue'
import { definePageMeta, useHead } from '#imports'

definePageMeta({ layout: false })
useHead({ title: 'Font check (development)' })

const doc = draft as MapDocument

// ---------------------------------------------------------------------------
// The view: the whole map, nine regions, or a spot zoomed in on.

const view = ref<MapBox>(doc.box)
const isWholeMap = computed(() => view.value === doc.box)
const layout = ref<'side' | 'over'>('side')
const fade = ref(50)
const frameStyle = computed(() => ({ aspectRatio: `${view.value.width} / ${view.value.height}` }))

const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max)
/** A view a third of the map wide, centred on a point as far as the map allows. */
function viewAround(at: Point, width = doc.box.width / 3): MapBox {
  const height = width * (doc.box.height / doc.box.width)
  return {
    x: clamp(at.x - width / 2, doc.box.x, doc.box.x + doc.box.width - width),
    y: clamp(at.y - height / 2, doc.box.y, doc.box.y + doc.box.height - height),
    width,
    height,
  }
}

// Zoomed-in views, each centred on a place with many names around it.
const regionCentres: [string, string][] = [
  ['Reykjavík and Reykjanes', 'reykjavik'],
  ['South', 'hella'],
  ['West', 'borgarnes'],
  ['Westfjords', 'isafjordur'],
  ['North', 'akureyri'],
  ['Northeast', 'husavik'],
  ['East', 'egilsstadir'],
  ['Southeast', 'hofn'],
]
const regions = regionCentres.flatMap(([name, slug]) => {
  const place = doc.places.find(p => p.slug === slug)
  return place ? [{ name, view: viewAround(place.symbol?.position ?? place.label.position) }] : []
})

const ZOOM = 3
/** Zoom in three times on the clicked spot. */
function zoomAt(event: MouseEvent) {
  const frame = event.currentTarget as HTMLElement
  const rect = frame.getBoundingClientRect()
  const v = view.value
  const at = { x: v.x + ((event.clientX - rect.left) / rect.width) * v.width, y: v.y + ((event.clientY - rect.top) / rect.height) * v.height }
  view.value = viewAround(at, Math.max(v.width / ZOOM, doc.box.width / 27))
}

// ---------------------------------------------------------------------------
// The print map: the PDF drawn with pdf.js, English text only.

const canvas = ref<HTMLCanvasElement>()
const pdfStatus = ref('Loading the print map…')
const HIDDEN_LAYERS = ['Unused_routes', 'DE_texts', 'IS_texts']
let drawPdf: (() => Promise<void>) | undefined

onMounted(async () => {
  try {
    const pdfjs = await import('pdfjs-dist')
    const { default: workerUrl } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
    const pdf = await pdfjs.getDocument({ url: pdfUrl }).promise
    const page = await pdf.getPage(1)
    const layers = await pdf.getOptionalContentConfig()
    for (const [id, group] of layers) if (HIDDEN_LAYERS.includes(group.name ?? '')) layers.setVisibility(id, false)
    let task: ReturnType<typeof page.render> | undefined
    drawPdf = async () => {
      const el = canvas.value
      if (!el) return
      task?.cancel()
      const v = view.value
      // Drawing coordinates are page points with y down: scale and shift.
      const pixels = el.clientWidth * window.devicePixelRatio
      const scale = pixels / v.width
      el.width = Math.round(pixels)
      el.height = Math.round(v.height * scale)
      const viewport = page.getViewport({ scale, offsetX: -v.x * scale, offsetY: -v.y * scale })
      task = page.render({ canvas: el, canvasContext: el.getContext('2d')!, viewport, optionalContentConfigPromise: Promise.resolve(layers) })
      try {
        await task.promise
        pdfStatus.value = ''
      }
      catch (e) {
        if ((e as Error).name !== 'RenderingCancelledException') throw e
      }
    }
    await drawPdf()
  }
  catch (e) {
    pdfStatus.value = `The print map could not be drawn: ${(e as Error).message}`
  }
})
watch([view, layout], async () => {
  await nextTick()
  await drawPdf?.()
})

// ---------------------------------------------------------------------------
// The font table: each source cut, its stand-in, and what is set in it.

const usedFor: Record<string, string> = {
  'Myriad Pro Regular': 'Route numbers on unused routes (not on the website map)',
  'Myriad Pro Bold': 'Route numbers in badges; Reykjavík and Akureyri',
  'Myriad Pro Condensed': 'Skaftafell',
  'Myriad Pro Bold Condensed': 'Larger towns and destinations, in bold',
  'Myriad Pro Semibold Italic': 'Glaciers, islands and areas',
  'Franklin Gothic Book': 'Place names; some notes',
  'Franklin Gothic Medium Italic': 'Notes such as “(Summer only)”',
}
const cuts = Object.entries(MAP_FONT_STAND_INS).map(([cut, s]) => ({ cut, standIn: s.name, usedFor: usedFor[cut] ?? '' }))

// ---------------------------------------------------------------------------
// Overlaps, measured on the website map as the browser draws it.

type Quad = [Point, Point, Point, Point]
interface Shape {
  name: string
  owner: string
  text: boolean
  quad: Quad
  /** A text's glyphs; a text overlaps only where a glyph does. */
  glyphs?: Quad[]
  /** For a mark or symbol, whether a point is on its artwork: its box is looser than its shape. */
  covers?: (p: Point) => boolean
}
/** Two shapes that overlap by `depth`, or, when `close`, are only `depth` apart. */
interface Overlap { a: Shape, b: Shape, depth: number, close: boolean }

const site = ref<{ $el: SVGSVGElement }>()
const overlaps = ref<Overlap[]>()
const closeCalls = ref<Overlap[]>([])
const measured = ref(0)
const showOverlaps = ref(true)
const pointsOf = (q: Quad) => q.map(p => `${p.x},${p.y}`).join(' ')

/** Corners of a box in an element's own coordinates, in drawing coordinates. */
function quadOf(el: SVGGraphicsElement, x0: number, y0: number, x1: number, y1: number): Quad {
  const m = el.transform.baseVal.consolidate()?.matrix ?? new DOMMatrix()
  return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => {
    const p = new DOMPoint(x, y).matrixTransform(m)
    return { x: p.x, y: p.y }
  }) as Quad
}

/** How deep two convex shapes overlap (separating axis test); 0 when apart. */
function depthOf(a: Quad, b: Quad): number {
  let depth = Infinity
  for (const q of [a, b]) {
    for (let i = 0; i < 4; i++) {
      const p = q[i]!
      const n = q[(i + 1) % 4]!
      const len = Math.hypot(n.x - p.x, n.y - p.y)
      if (!len) continue
      const axis = { x: -(n.y - p.y) / len, y: (n.x - p.x) / len }
      const span = (s: Quad) => s.map(v => v.x * axis.x + v.y * axis.y)
      const sa = span(a)
      const sb = span(b)
      const d = Math.min(Math.max(...sa), Math.max(...sb)) - Math.max(Math.min(...sa), Math.min(...sb))
      if (d <= 0) return 0
      depth = Math.min(depth, d)
    }
  }
  return depth
}

/**
 * The glyphs of a text element, each as a box around its ink in drawing
 * coordinates: placed where the browser lays the glyph out, sized as a canvas
 * measures the glyph in the same font.
 */
function glyphsOf(el: SVGTextElement, ctx: CanvasRenderingContext2D): Quad[] {
  const s = getComputedStyle(el)
  ctx.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`
  ctx.fontStretch = s.fontStretch === '75%' ? 'condensed' : 'normal'
  const text = el.textContent ?? ''
  const quads: Quad[] = []
  for (let i = 0; i < text.length; i++) {
    if (!text[i]!.trim()) continue
    const cell = el.getExtentOfChar(i)
    const m = ctx.measureText(text[i]!)
    quads.push(quadOf(el, cell.x - m.actualBoundingBoxLeft, -m.actualBoundingBoxAscent, cell.x + m.actualBoundingBoxRight, m.actualBoundingBoxDescent))
  }
  return quads
}

/** Whether a point is on the painted fill or stroke of any of the paths. */
const coversOf = (paths: SVGPathElement[]) => (p: Point) => {
  const at = new DOMPoint(p.x, p.y)
  return paths.some(path => (path.getAttribute('fill') !== 'none' && path.isPointInFill(at)) || (path.hasAttribute('stroke') && path.isPointInStroke(at)))
}

/** Points over a glyph's box, a quarter point apart. */
function pointsIn([p0, p1, , p3]: Quad): Point[] {
  const step = 0.25
  const nu = Math.ceil(Math.hypot(p1.x - p0.x, p1.y - p0.y) / step)
  const nv = Math.ceil(Math.hypot(p3.x - p0.x, p3.y - p0.y) / step)
  const points: Point[] = []
  for (let i = 0; i <= nu; i++) {
    for (let j = 0; j <= nv; j++) {
      points.push({ x: p0.x + (p1.x - p0.x) * (i / nu) + (p3.x - p0.x) * (j / nv), y: p0.y + (p1.y - p0.y) * (i / nu) + (p3.y - p0.y) * (j / nv) })
    }
  }
  return points
}

/** Texts closer than this to their neighbours, in points, are listed as too close. */
const CLEARANCE = 0.75

/** A box grown by `m` on every side, along its own edges. */
function grow([p0, p1, p2, p3]: Quad, m: number): Quad {
  const unit = (a: Point, b: Point) => {
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
    return { x: ((b.x - a.x) / len) * m, y: ((b.y - a.y) / len) * m }
  }
  const u = unit(p0, p1)
  const v = unit(p0, p3)
  return [
    { x: p0.x - u.x - v.x, y: p0.y - u.y - v.y },
    { x: p1.x + u.x - v.x, y: p1.y + u.y - v.y },
    { x: p2.x + u.x + v.x, y: p2.y + u.y + v.y },
    { x: p3.x - u.x + v.x, y: p3.y - u.y + v.y },
  ]
}

/** Ignore overlaps shallower than this, in points (rounding in the drawing). */
const TOLERANCE = 0.1

async function findOverlaps() {
  layout.value = 'side'
  await nextTick()
  await document.fonts.ready
  const svg = site.value?.$el
  if (!svg) return
  const ctx = document.createElement('canvas').getContext('2d')!
  const shapes: Shape[] = []
  const labelOf = (g: Element) => [...g.querySelectorAll('text')].map(t => t.textContent).join(' ')
  for (const g of svg.querySelectorAll('[data-kind="place"], [data-kind="note"]')) {
    const kind = g.getAttribute('data-kind')!
    const owner = `${kind}-${g.getAttribute('data-index')}`
    const text = labelOf(g)
    for (const t of g.querySelectorAll('text')) {
      const glyphs = glyphsOf(t, ctx)
      if (!glyphs.length) continue
      const pts = glyphs.flat()
      const [x0, x1] = [Math.min(...pts.map(p => p.x)), Math.max(...pts.map(p => p.x))]
      const [y0, y1] = [Math.min(...pts.map(p => p.y)), Math.max(...pts.map(p => p.y))]
      shapes.push({ name: `${kind === 'note' ? 'note' : 'label'} “${text}”`, owner, text: true, quad: [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }], glyphs })
    }
    for (const r of g.querySelectorAll(':scope > rect:not(.map-ring)')) {
      const box = (r as SVGRectElement).getBBox()
      shapes.push({ name: `the box of note “${text}”`, owner, text: false, quad: quadOf(r as SVGRectElement, box.x, box.y, box.x + box.width, box.y + box.height) })
    }
    if (kind === 'place') {
      for (const path of g.querySelectorAll(':scope > path')) {
        const box = (path as SVGPathElement).getBBox()
        const w = Number(path.getAttribute('stroke-width') ?? 0) / 2
        // A label must clear its own place's marks too.
        shapes.push({ name: `the place mark of “${text || g.getAttribute('data-slug')}”`, owner: `${owner}-mark`, text: false, quad: quadOf(path as SVGPathElement, box.x - w, box.y - w, box.x + box.width + w, box.y + box.height + w), covers: coversOf([path as SVGPathElement]) })
      }
    }
  }
  for (const g of svg.querySelectorAll('[data-kind="badge"]')) {
    const r = g.querySelector('rect')!
    shapes.push({ name: `the ${g.textContent?.trim()} badge`, owner: `badge-${g.getAttribute('data-index')}`, text: false, quad: quadOf(r, r.x.baseVal.value, r.y.baseVal.value, r.x.baseVal.value + r.width.baseVal.value, r.y.baseVal.value + r.height.baseVal.value) })
  }
  for (const g of svg.querySelectorAll('[data-kind="symbol"]')) {
    const box = (g as SVGGElement).getBBox()
    const kind = doc.symbols[Number(g.getAttribute('data-index'))]!.kind
    shapes.push({ name: { ferry: 'a ferry symbol', carFerry: 'a car ferry symbol', airport: 'an airport symbol', oneWay: 'a one-way arrow' }[kind], owner: `symbol-${g.getAttribute('data-index')}`, text: false, quad: quadOf(g as SVGGElement, box.x, box.y, box.x + box.width, box.y + box.height), covers: coversOf([...g.querySelectorAll('path')]) })
  }
  const found: Overlap[] = []
  const texts = shapes.filter(s => s.text)
  for (const a of texts) {
    const grown = a.glyphs!.map(g => grow(g, CLEARANCE))
    for (const b of shapes) {
      if (a.owner === b.owner || (b.text && shapes.indexOf(b) <= shapes.indexOf(a))) continue
      if (!depthOf(grow(a.quad, CLEARANCE), b.quad)) continue
      const others = b.glyphs ?? [b.quad]
      const deepest = (gs: Quad[]) => Math.max(0, ...gs.flatMap(g => others.map(h => depthOf(g, h))))
      const touches = (gs: Quad[]) => !b.covers || gs.some(g => pointsIn(g).some(b.covers!))
      const depth = deepest(a.glyphs!)
      if (depth > TOLERANCE && touches(a.glyphs!)) found.push({ a, b, depth, close: false })
      else if (deepest(grown) > 0 && touches(grown)) found.push({ a, b, depth: Math.max(0, CLEARANCE - deepest(grown)), close: true })
    }
  }
  measured.value = new Set(texts.map(t => t.owner)).size
  overlaps.value = found.filter(o => !o.close).sort((x, y) => y.depth - x.depth)
  closeCalls.value = found.filter(o => o.close).sort((x, y) => x.depth - y.depth)
  showOverlaps.value = true
}

/** A view around an overlap, a ninth of the map wide. */
function around(o: Overlap): MapBox {
  const pts = [...o.a.quad, ...o.b.quad]
  const x = (Math.min(...pts.map(p => p.x)) + Math.max(...pts.map(p => p.x))) / 2
  const y = (Math.min(...pts.map(p => p.y)) + Math.max(...pts.map(p => p.y))) / 2
  return viewAround({ x, y }, doc.box.width / 9)
}
</script>

<style scoped>
.fonts {
  padding: 16px;
  background: var(--color-canvas);
  font-family: var(--font-sans);
  color: var(--color-text);
}
.fonts h1 {
  margin: 0 0 4px;
  font-size: var(--text-xl);
}
.fonts h2 {
  margin: 24px 0 8px;
  font-size: var(--text-lg);
}
.fonts__intro {
  margin: 0 0 12px;
  max-width: var(--measure);
}
.fonts__bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
  margin-bottom: 8px;
}
.fonts__group {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.fonts button {
  padding: 4px 10px;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  font: inherit;
  cursor: pointer;
}
.fonts button[aria-pressed='true'] {
  background: var(--color-action);
  color: var(--color-on-action);
}
.fonts__fade {
  display: flex;
  align-items: center;
  gap: 8px;
}
.fonts__panes {
  display: grid;
  gap: 16px;
}
.fonts__panes--side {
  grid-template-columns: repeat(auto-fit, minmax(560px, 1fr));
}
.fonts__pane {
  margin: 0;
}
.fonts__pane figcaption {
  font-weight: var(--weight-semibold);
  margin-bottom: 4px;
}
.fonts__frame {
  position: relative;
  width: 100%;
  background: #e2e2e3;
  cursor: zoom-in;
  overflow: hidden;
}
.fonts__layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.fonts__status {
  position: absolute;
  inset: auto 0 0;
  margin: 0;
  padding: 8px;
}
.fonts__marks polygon {
  fill: rgb(220 0 0 / 0.25);
  stroke: #dc0000;
  stroke-width: 0.6;
}
.fonts__notes {
  max-width: 960px;
}
.fonts__notes table {
  border-collapse: collapse;
  background: var(--color-surface);
}
.fonts__notes th,
.fonts__notes td {
  padding: 6px 12px;
  border: 1px solid var(--color-border);
  text-align: left;
}
.fonts__list button {
  border: none;
  background: none;
  padding: 2px 0;
  text-align: left;
  text-decoration: underline;
}
</style>
