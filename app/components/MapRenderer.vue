<!--
  Map renderer (spec, "Site"): draws the background and the map document as
  live SVG (ADR-0002), one element per segment, place, badge, symbol and note.

  Props:
  - `document`: the map document.
  - `view`: the part of the drawing to show, in drawing coordinates. Without
    it the whole drawing is shown. Give it the aspect ratio of the element the
    renderer fills, as the pan and zoom module does.
  - `highlight`: segment ids and place slugs to highlight. While it holds
    anything, each segment and place carries `data-highlight="on"` or
    `data-highlight="off"` for the page to style.

  Emits `activate` with `{ kind, index }` when an element is clicked, where
  `index` is the element's position in its list in the document.
-->
<template>
  <svg
    class="map-renderer"
    :viewBox="`${shown.x} ${shown.y} ${shown.width} ${shown.height}`"
    preserveAspectRatio="xMidYMid meet"
    @click="onClick"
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
        :d="s.geometry"
        :stroke="s.style.colour"
        :stroke-width="s.style.width"
        :stroke-dasharray="s.style.dash?.join(' ')"
      />
    </g>
    <g v-for="(s, i) in document.symbols" :key="`symbol-${i}`" data-kind="symbol" :data-index="i">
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
    <g v-for="(b, i) in document.routeBadges" :key="`badge-${i}`" data-kind="badge" :data-index="i">
      <rect :x="b.position.x - b.width / 2" :y="b.position.y - b.height / 2" :width="b.width" :height="b.height" :fill="b.colour" />
      <text :x="b.position.x" :y="b.position.y + 3.8" text-anchor="middle" fill="#ffffff" :style="fontStyle(badgeStyle)" font-size="10.76">{{ b.text }}</text>
    </g>
    <g v-for="(n, i) in document.notes" :key="`note-${i}`" data-kind="note" :data-index="i">
      <rect v-if="n.box" :x="n.box.x" :y="n.box.y" :width="n.box.width" :height="n.box.height" :fill="n.box.colour" />
      <text v-for="(l, j) in linesOf(n)" :key="j" v-bind="textAttrs(n, l)">{{ l.text }}</text>
    </g>
    <g
      v-for="(p, i) in document.places"
      :key="`place-${i}`"
      data-kind="place"
      :data-index="i"
      :data-highlight="highlightOf(placeSet, p.slug)"
    >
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
    </g>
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
import { computed } from 'vue'
import type { MapBox, MapDocument, MapLabel, MapNote, MapPlace, MapPlaceSymbol, MapTextLine, TextStyle } from '~~/shared/types/map-document'

const props = defineProps<{
  document: MapDocument
  view?: MapBox
  highlight?: { segments?: string[], places?: string[] }
}>()

const emit = defineEmits<{ activate: [activation: MapActivation] }>()

const shown = computed(() => props.view ?? props.document.box)

const segmentSet = computed(() => new Set(props.highlight?.segments ?? []))
const placeSet = computed(() => new Set(props.highlight?.places ?? []))
const highlighting = computed(() => segmentSet.value.size > 0 || placeSet.value.size > 0)
const highlightOf = (set: Set<string>, key: string) =>
  highlighting.value ? (set.has(key) ? 'on' : 'off') : undefined

const marksOf = (p: MapPlace): MapPlaceSymbol[] => [...(p.symbol ? [p.symbol] : []), ...(p.marks ?? [])]
const linesOf = (t: MapLabel | MapNote): MapTextLine[] => t.lines ?? [{ text: t.text, position: t.position }]

const badgeStyle: TextStyle = { font: 'Myriad Pro', size: 10.76, weight: '700', italic: false, colour: '#ffffff' }

// Stand-in open fonts for the source cuts (spec, "Fonts"); locked in ticket 16.
function fontStyle(style: TextStyle) {
  const family = style.font === 'Franklin Gothic'
    ? 'var(--font-map-franklin)'
    : style.condensed ? 'var(--font-map-condensed)' : 'var(--font-map)'
  return {
    fontFamily: family,
    fontWeight: style.weight,
    fontStyle: style.italic ? 'italic' : 'normal',
    fontStretch: style.condensed ? 'var(--font-map-condensed-stretch)' : '100%',
  }
}

function textAttrs(t: MapLabel | MapNote, line: MapTextLine) {
  const style = line.style ?? t.style
  return {
    'transform': `translate(${line.position.x} ${line.position.y}) rotate(${t.angle ?? 0}) scale(${style.scaleX ?? 1} 1)`,
    'text-anchor': t.alignment,
    'fill': style.colour,
    'font-size': style.size,
    'letter-spacing': style.letterSpacing,
    'style': fontStyle(style),
  }
}

function onClick(event: MouseEvent) {
  const el = (event.target as Element).closest('[data-kind]')
  if (!el) return
  emit('activate', { kind: el.getAttribute('data-kind') as MapElementKind, index: Number(el.getAttribute('data-index')) })
}
</script>

<style scoped>
.map-renderer {
  display: block;
}
</style>
