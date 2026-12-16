<!--
  Development only: draws the background and the draft map document from
  `npm run import-map`, to compare with today's web map. Removed from
  production builds in nuxt.config.ts.
-->
<template>
  <div class="dev-map">
    <p class="dev-map__caption">
      Draft map document: {{ doc.segments.length }} segments, {{ doc.places.length }} places,
      {{ doc.badges.length }} route badges, {{ doc.symbols.length }} symbols, {{ doc.notes.length }} notes.
    </p>
    <svg
      :viewBox="`${doc.box.x} ${doc.box.y} ${doc.box.width} ${doc.box.height}`"
      role="img"
      aria-label="Imported map drawing"
      class="dev-map__svg"
    >
      <image :href="doc.background" :x="doc.box.x" :y="doc.box.y" :width="doc.box.width" :height="doc.box.height" />
      <g fill="none">
        <path
          v-for="s in doc.segments"
          :key="s.id"
          :d="s.d"
          :stroke="s.style.color"
          :stroke-width="s.style.width"
          :stroke-dasharray="s.style.dash?.join(' ')"
        />
      </g>
      <g fill="#ffffff" stroke="#2c2e35">
        <template v-for="(p, i) in doc.places" :key="i">
          <path v-for="(m, j) in marksOf(p)" :key="j" :d="m.d" :stroke-width="m.strokeWidth" />
        </template>
      </g>
      <g v-for="(s, i) in doc.symbols" :key="i">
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
      <g v-for="(b, i) in doc.badges" :key="i">
        <rect :x="b.x - b.width / 2" :y="b.y - b.height / 2" :width="b.width" :height="b.height" :fill="b.color" />
        <text :x="b.x" :y="b.y + 3.8" text-anchor="middle" fill="#ffffff" v-bind="fontAttrs('MyriadPro-Bold')" font-size="10.76">{{ b.text }}</text>
      </g>
      <template v-for="(n, i) in doc.notes" :key="i">
        <rect v-if="n.box" :x="n.box.x" :y="n.box.y" :width="n.box.width" :height="n.box.height" :fill="n.box.color" />
      </template>
      <template v-for="(t, i) in texts" :key="i">
        <text
          v-for="(l, j) in linesOf(t)"
          :key="j"
          :transform="`translate(${l.x} ${l.y}) rotate(${t.angle ?? 0}) scale(${l.style.scaleX ?? 1} 1)`"
          :text-anchor="t.align"
          :fill="l.style.color"
          :font-size="l.style.size"
          :letter-spacing="l.style.letterSpacing"
          v-bind="fontAttrs(l.style.font)"
        >{{ l.text }}</text>
      </template>
    </svg>
  </div>
</template>

<script setup lang="ts">
import type { Label, MapDocument, MapPlace, PlaceSymbol, TextStyle } from '~~/shared/types/map-document'
import draft from '~~/data/map-document.json'

const doc = draft as MapDocument
const texts: Label[] = [...doc.places.map(p => p.label).filter(l => l.text), ...doc.notes]

const marksOf = (p: MapPlace): PlaceSymbol[] => [...(p.symbol ? [p.symbol] : []), ...(p.marks ?? [])]
const linesOf = (t: Label) => (t.lines ?? [{ text: t.text, x: t.x, y: t.y }])
  .map(l => ({ ...l, style: ('style' in l && l.style) ? l.style as TextStyle : t.style }))

// Stand-in open fonts for the source cuts (spec, "Fonts"); locked in ticket 16.
function fontAttrs(font: string) {
  const franklin = font.startsWith('FranklinGothic')
  const condensed = /Cond/.test(font)
  return {
    'font-family': franklin ? '\'Libre Franklin\', sans-serif' : condensed ? '\'Open Sans\', sans-serif' : '\'Source Sans 3\', sans-serif',
    'font-weight': /Bold/.test(font) ? 700 : /Semibold|Medium/.test(font) ? 600 : 400,
    'font-style': /Italic|It$/.test(font) ? 'italic' : 'normal',
    'font-stretch': condensed ? '75%' : '100%',
  }
}

definePageMeta({ layout: false })
useHead({ title: 'Imported map (development)' })
</script>

<style scoped>
.dev-map {
  padding: 16px;
  background: #e3e3e3;
}
.dev-map__caption {
  margin: 0 0 8px;
  font-size: 14px;
}
.dev-map__svg {
  display: block;
  width: 100%;
  height: auto;
}
</style>
