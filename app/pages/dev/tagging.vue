<!--
  Development only: the tagging page. Shows the map document over the
  background, lets a person assign routes to segments, confirm or correct each
  place match, and attach badges and symbols to routes, and saves the map
  document through `/api/dev/map-document` (modules/dev-tagging). Pages under
  /dev are removed from production builds in nuxt.config.ts.

  Review: select a segment (or press j / k for the next and previous one) and
  the map shows the whole run of each route on it, so a wrong route shows as a
  stray line. ⚑ marks a drafted assignment the drafter was unsure of; its note
  says why (data/map-review-notes.json).
-->
<template>
  <div v-if="doc" class="tag">
    <div class="tag__map">
      <div class="tag__mapbar">
        <label>Zoom <input v-model.number="zoom" type="range" min="1" max="4" step="0.25"></label>
        <span v-if="focus.size" class="tag__focus">
          Showing {{ [...focus].map(routeName).join(', ') }}
          <button type="button" @click="focus = new Set()">Show all</button>
        </span>
      </div>
      <div class="tag__scroll">
        <svg
          :viewBox="`${doc.box.x} ${doc.box.y} ${doc.box.width} ${doc.box.height}`"
          :style="{ width: `${zoom * 100}%` }"
          role="img"
          aria-label="Map document"
        >
          <image :href="doc.background" :x="doc.box.x" :y="doc.box.y" :width="doc.box.width" :height="doc.box.height" />
          <g fill="none">
            <path
              v-if="selected.type === 'segment'"
              :d="doc.segments[selected.index]!.geometry"
              stroke="#000"
              :stroke-width="doc.segments[selected.index]!.style.width + 4"
            />
            <path
              v-for="s in doc.segments"
              :key="s.id"
              :d="s.geometry"
              :stroke="s.style.colour === '#ffffff' ? '#c8c8c8' : s.style.colour"
              :stroke-width="s.style.width"
              :stroke-dasharray="s.style.dash?.join(' ')"
              :opacity="dimmed(s.routes) ? 0.12 : 1"
            />
            <path
              v-for="(s, i) in doc.segments"
              :key="`hit-${s.id}`"
              :d="s.geometry"
              stroke="transparent"
              stroke-width="7"
              class="tag__hit"
              @click="select('segment', i)"
            >
              <title>{{ s.id }}: {{ s.routes.map(routeName).join(', ') || 'no routes' }}</title>
            </path>
          </g>
          <g fill="#ffffff" stroke="#2c2e35">
            <template v-for="(p, i) in doc.places" :key="i">
              <path
                v-for="(m, j) in marksOf(p)"
                :key="j"
                :d="m.geometry"
                :stroke-width="m.strokeWidth"
                :fill="p.slug ? '#ffffff' : '#ff00cc'"
                class="tag__hit"
                @click="select('place', i)"
              />
            </template>
          </g>
          <g v-for="(s, i) in doc.symbols" :key="i" class="tag__hit" :opacity="dimmed(s.route ? [s.route] : []) ? 0.2 : 1" @click="select('symbol', i)">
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
          <g v-for="(b, i) in doc.routeBadges" :key="i" class="tag__hit" :opacity="dimmed(b.route ? [b.route] : []) ? 0.2 : 1" @click="select('badge', i)">
            <rect :x="b.position.x - b.width / 2" :y="b.position.y - b.height / 2" :width="b.width" :height="b.height" :fill="b.colour" :stroke="b.route ? 'none' : '#ff00cc'" stroke-width="2" />
            <text :x="b.position.x" :y="b.position.y + 3.8" text-anchor="middle" fill="#ffffff" v-bind="fontAttrs(badgeStyle)" font-size="10.76">{{ b.text }}</text>
          </g>
          <template v-for="(n, i) in doc.notes" :key="i">
            <rect v-if="n.box" :x="n.box.x" :y="n.box.y" :width="n.box.width" :height="n.box.height" :fill="n.box.colour" />
          </template>
          <template v-for="(t, i) in texts" :key="i">
            <text
              v-for="(l, j) in linesOf(t)"
              :key="j"
              :transform="`translate(${l.position.x} ${l.position.y}) rotate(${t.angle ?? 0}) scale(${l.style.scaleX ?? 1} 1)`"
              :text-anchor="t.alignment"
              :fill="l.style.colour"
              :font-size="l.style.size"
              :letter-spacing="l.style.letterSpacing"
              v-bind="fontAttrs(l.style)"
              pointer-events="none"
            >{{ l.text }}</text>
          </template>
          <circle v-if="ring" :cx="ring.x" :cy="ring.y" r="12" fill="none" stroke="#ff00cc" stroke-width="2.5" pointer-events="none" />
        </svg>
      </div>
    </div>

    <aside class="tag__panel">
      <header class="tag__head">
        <h1>Tagging</h1>
        <button type="button" class="tag__save" :disabled="!dirty || saving" @click="save">{{ saving ? 'Saving…' : 'Save map document' }}</button>
        <p class="tag__status" role="status">{{ status }}</p>
        <p :class="['tag__faults', unexpected.length || resolved.length ? 'is-bad' : '']">
          Integrity: {{ unexpected.length }} new fault(s), {{ known.length - resolved.length }} known
          <button type="button" class="tag__link" @click="tab = 'faults'">details</button>
        </p>
      </header>

      <nav class="tag__tabs">
        <button v-for="t in tabs" :key="t.id" type="button" :aria-pressed="tab === t.id" @click="tab = t.id">{{ t.label }}</button>
      </nav>

      <section v-if="tab === 'segments'" class="tag__section">
        <div v-if="selected.type === 'segment'" class="tag__editor">
          <h2>
            {{ doc.segments[selected.index]!.id }}
            <small>{{ doc.segments[selected.index]!.style.kind }}, {{ Math.round(length(doc.segments[selected.index]!.geometry)) }}pt</small>
          </h2>
          <div class="tag__step">
            <button type="button" @click="step(-1)">Previous (k)</button>
            <button type="button" @click="step(1)">Next (j)</button>
          </div>
          <p v-if="notes.segments[doc.segments[selected.index]!.id]" class="tag__note">⚑ {{ notes.segments[doc.segments[selected.index]!.id] }}</p>
          <ul class="tag__chips">
            <li v-for="r in doc.segments[selected.index]!.routes" :key="r" @mouseenter="hover = r" @mouseleave="hover = ''">
              <span class="tag__swatch" :style="{ background: routeColour(r) }" />{{ routeName(r) }}
              <button type="button" :aria-label="`Remove ${routeName(r)}`" @click="removeRoute(r)">×</button>
            </li>
            <li v-if="!doc.segments[selected.index]!.routes.length" class="tag__empty">No routes</li>
          </ul>
          <label class="tag__field">Add a route
            <select :value="''" @change="addRoute(($event.target as HTMLSelectElement).value); ($event.target as HTMLSelectElement).value = ''">
              <option value="">Choose…</option>
              <option v-for="r in routeOptions" :key="r.slug" :value="r.slug">{{ r.label }}</option>
            </select>
          </label>
        </div>
        <label class="tag__filter"><input v-model="onlyFlagged" type="checkbox"> Only flagged or empty</label>
        <ul class="tag__list">
          <li v-for="{ s, i } in segmentRows" :key="s.id">
            <button type="button" :aria-current="selected.type === 'segment' && selected.index === i" @click="select('segment', i)">
              <span class="tag__swatch" :style="{ background: s.style.colour }" />
              {{ s.id.replace('segment-', '') }}
              <span class="tag__muted">{{ s.routes.map(routeNumber).join(' ') || '—' }}</span>
              <span v-if="notes.segments[s.id]">⚑</span>
            </button>
          </li>
        </ul>
      </section>

      <section v-if="tab === 'routes'" class="tag__section">
        <p class="tag__hint">Select a route to see its whole run. Routes with nothing on the map come first.</p>
        <ul class="tag__list">
          <li v-for="r in routeRows" :key="r.slug">
            <button type="button" :aria-current="focus.has(r.slug)" @click="focus = new Set([r.slug])">
              <span class="tag__swatch" :style="{ background: r.colour }" />
              {{ r.label }}
              <span class="tag__muted">{{ r.segments }} seg, {{ r.symbols }} sym, {{ r.badges }} badge</span>
            </button>
          </li>
        </ul>
      </section>

      <section v-if="tab === 'places'" class="tag__section">
        <div v-if="selected.type === 'place'" class="tag__editor">
          <h2>{{ placeText(doc.places[selected.index]!) }}</h2>
          <p v-if="notes.places[doc.places[selected.index]!.slug]" class="tag__note">⚑ {{ notes.places[doc.places[selected.index]!.slug] }}</p>
          <label class="tag__field">Place
            <select v-model="doc.places[selected.index]!.slug" @change="dirty = true">
              <option value="">Not matched</option>
              <option v-for="p in placeOptions" :key="p.slug" :value="p.slug">{{ p.label }}</option>
            </select>
          </label>
          <p class="tag__muted">Routes that list it: {{ routesOfPlace(doc.places[selected.index]!.slug).map(routeName).join(', ') || 'none' }}</p>
        </div>
        <p v-if="unplacedPlaces.length" class="tag__hint">In the dataset but not on the map: {{ unplacedPlaces.join(', ') }}</p>
        <ul class="tag__list">
          <li v-for="{ p, i } in placeRows" :key="i">
            <button type="button" :aria-current="selected.type === 'place' && selected.index === i" @click="select('place', i)">
              {{ placeText(p) }} <span class="tag__muted">{{ p.slug || 'not matched' }}</span>
              <span v-if="notes.places[p.slug]">⚑</span>
            </button>
          </li>
        </ul>
      </section>

      <section v-if="tab === 'badges' || tab === 'symbols'" class="tag__section">
        <div v-if="selected.type === (tab === 'badges' ? 'badge' : 'symbol')" class="tag__editor">
          <h2>{{ tab === 'badges' ? `Badge "${doc.routeBadges[selected.index]!.text}"` : `${doc.symbols[selected.index]!.kind} symbol` }} <small>#{{ selected.index }}</small></h2>
          <p v-if="(tab === 'badges' ? notes.routeBadges : notes.symbols)[selected.index]" class="tag__note">⚑ {{ (tab === 'badges' ? notes.routeBadges : notes.symbols)[selected.index] }}</p>
          <label class="tag__field">Route
            <select v-if="tab === 'badges'" v-model="doc.routeBadges[selected.index]!.route" @change="dirty = true; focusOn([doc.routeBadges[selected.index]!.route])">
              <option value="">None</option>
              <option v-for="r in routeOptions" :key="r.slug" :value="r.slug">{{ r.label }}</option>
            </select>
            <select v-else :value="doc.symbols[selected.index]!.route ?? ''" @change="setSymbolRoute(($event.target as HTMLSelectElement).value)">
              <option value="">Stands for no route</option>
              <option v-for="r in routeOptions" :key="r.slug" :value="r.slug">{{ r.label }}</option>
            </select>
          </label>
        </div>
        <ul class="tag__list">
          <template v-if="tab === 'badges'">
            <li v-for="(b, i) in doc.routeBadges" :key="i">
              <button type="button" :aria-current="selected.type === 'badge' && selected.index === i" @click="select('badge', i)">
                <span class="tag__swatch" :style="{ background: b.colour }" />{{ b.text }} <span class="tag__muted">{{ b.route || 'none' }}</span>
                <span v-if="notes.routeBadges[i]">⚑</span>
              </button>
            </li>
          </template>
          <template v-else>
            <li v-for="(s, i) in doc.symbols" :key="i">
              <button type="button" :aria-current="selected.type === 'symbol' && selected.index === i" @click="select('symbol', i)">
                {{ s.kind }} #{{ i }} <span class="tag__muted">{{ s.route || 'none' }}</span>
                <span v-if="notes.symbols[i]">⚑</span>
              </button>
            </li>
          </template>
        </ul>
      </section>

      <section v-if="tab === 'faults'" class="tag__section">
        <h2>New faults</h2>
        <ul class="tag__plain">
          <li v-for="f in unexpected" :key="f.kind + f.subject">{{ f.kind }}: {{ f.message }}</li>
          <li v-if="!unexpected.length">None.</li>
        </ul>
        <h2>Known faults that no longer occur</h2>
        <ul class="tag__plain">
          <li v-for="k in resolved" :key="k.kind + k.subject">{{ k.kind }}: {{ k.subject }} (remove it from data/known-integrity-faults.json)</li>
          <li v-if="!resolved.length">None.</li>
        </ul>
        <h2>Known faults</h2>
        <ul class="tag__plain">
          <li v-for="k in known" :key="k.kind + k.subject"><strong>{{ k.kind }}: {{ k.subject }}</strong> {{ k.reason }}</li>
        </ul>
      </section>
    </aside>
  </div>
  <p v-else class="tag__loading">{{ status || 'Loading the map document…' }}</p>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Dataset } from '~~/shared/types/dataset'
import type { MapDocument, MapLabel, MapNote, MapPlace, MapPlaceSymbol, TextStyle } from '~~/shared/types/map-document'
import { checkDatasetIntegrity, compareWithKnownFaults, type KnownFault } from '~~/shared/utils/dataset-integrity'
import savedDataset from '~~/tests/fixtures/dataset.json'
import knownFaults from '~~/data/known-integrity-faults.json'
import reviewNotes from '~~/data/map-review-notes.json'
import { definePageMeta, useHead } from '#imports'

type Notes = { segments: Record<string, string>, places: Record<string, string>, routeBadges: Record<string, string>, symbols: Record<string, string> }
type Selection = { type: 'none' | 'segment' | 'place' | 'badge' | 'symbol', index: number }

const dataset = savedDataset as Dataset
const known = knownFaults as KnownFault[]
const notes = reviewNotes as Notes

const doc = ref<MapDocument>()
const dirty = ref(false)
const saving = ref(false)
const status = ref('')
const zoom = ref(1.5)
const tab = ref<'segments' | 'routes' | 'places' | 'badges' | 'symbols' | 'faults'>('segments')
const tabs = [
  { id: 'segments', label: 'Segments' }, { id: 'routes', label: 'Routes' }, { id: 'places', label: 'Places' },
  { id: 'badges', label: 'Badges' }, { id: 'symbols', label: 'Symbols' }, { id: 'faults', label: 'Faults' },
] as const
const selected = ref<Selection>({ type: 'none', index: -1 })
const focus = ref(new Set<string>())
const hover = ref('')
const onlyFlagged = ref(false)

// ---- Dataset lookups (route titles carry their number)

const decode = (s: string) => s
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;/g, '\'')
const routes = new Map(dataset.routes.map(r => [r.slug, r]))
const routeNumber = (slug: string) => routes.get(slug)?.number || slug
const routeName = (slug: string) => {
  const r = routes.get(slug)
  return r ? decode(r.title) : `${slug} (not in the dataset)`
}
const routeColour = (slug: string) => routes.get(slug)?.colour ?? '#999'
const routeOptions = [...dataset.routes]
  .sort((a, b) => (a.number || '~').localeCompare(b.number || '~', 'en', { numeric: true }) || a.slug.localeCompare(b.slug))
  .map(r => ({ slug: r.slug, label: `${decode(r.title)} (${r.slug})` }))
const placeOptions = [...dataset.places]
  .sort((a, b) => decode(a.title).localeCompare(decode(b.title), 'is'))
  .map(p => ({ slug: p.slug, label: `${decode(p.title)} (${p.slug})` }))
const routesOfPlace = (slug: string) => dataset.routes.filter(r => r.placeSlugs.includes(slug)).map(r => r.slug)

// ---- Drawing (from pages/dev/map-import.vue)

const texts = computed<(MapLabel | MapNote)[]>(() => doc.value ? [...doc.value.places.map(p => p.label).filter(l => l.text), ...doc.value.notes] : [])
const marksOf = (p: MapPlace): MapPlaceSymbol[] => [...(p.symbol ? [p.symbol] : []), ...(p.marks ?? [])]
const linesOf = (t: MapLabel | MapNote) => (t.lines ?? [{ text: t.text, position: t.position }])
  .map(l => ({ ...l, style: ('style' in l && l.style) ? l.style : t.style }))
const badgeStyle: TextStyle = { font: 'Myriad Pro', size: 10.76, weight: '700', italic: false, colour: '#ffffff' }
function fontAttrs(style: TextStyle) {
  const franklin = style.font === 'Franklin Gothic'
  return {
    'font-family': franklin ? '\'Libre Franklin\', sans-serif' : style.condensed ? '\'Open Sans\', sans-serif' : '\'Source Sans 3\', sans-serif',
    'font-weight': style.weight,
    'font-style': style.italic ? 'italic' : 'normal',
    'font-stretch': style.condensed ? '75%' : '100%',
  }
}
const length = (d: string) => {
  const n = d.match(/-?\d+(\.\d+)?/g)!.map(Number)
  let total = 0
  for (let i = 2; i + 1 < n.length; i += 2) total += Math.hypot(n[i]! - n[i - 2]!, n[i + 1]! - n[i - 1]!)
  return total
}

// A segment, badge or symbol is dimmed when routes are in focus and it carries none of them.
const shown = computed(() => hover.value ? new Set([hover.value]) : focus.value)
const dimmed = (list: string[]) => shown.value.size > 0 && !list.some(r => shown.value.has(r))
const focusOn = (list: string[]) => { focus.value = new Set(list.filter(Boolean)) }

const ring = computed(() => {
  const d = doc.value
  const s = selected.value
  if (!d) return undefined
  if (s.type === 'place') {
    const p = d.places[s.index]!
    return p.symbol?.position ?? p.label.position
  }
  if (s.type === 'badge') return d.routeBadges[s.index]!.position
  if (s.type === 'symbol') return d.symbols[s.index]!.position
  return undefined
})

// ---- Lists

const segmentRows = computed(() => doc.value!.segments.map((s, i) => ({ s, i }))
  .filter(({ s }) => !onlyFlagged.value || notes.segments[s.id] || !s.routes.length))
const routeRows = computed(() => {
  const d = doc.value!
  return routeOptions.map((o) => {
    const r = routes.get(o.slug)!
    return {
      ...o,
      colour: r.colour,
      segments: d.segments.filter(s => s.routes.includes(o.slug)).length,
      symbols: d.symbols.filter(s => s.route === o.slug).length,
      badges: d.routeBadges.filter(b => b.route === o.slug).length,
    }
  }).sort((a, b) => Number(a.segments + a.symbols > 0) - Number(b.segments + b.symbols > 0))
})
const placeText = (p: MapPlace) => p.label.text.replace(/\n/g, ' ') || `(unlabelled mark: ${p.slug || 'not matched'})`
const placeRows = computed(() => doc.value!.places.map((p, i) => ({ p, i }))
  .sort((a, b) => Number(!!a.p.slug) - Number(!!b.p.slug) || Number(!notes.places[a.p.slug]) - Number(!notes.places[b.p.slug]) || placeText(a.p).localeCompare(placeText(b.p), 'is')))
const unplacedPlaces = computed(() => {
  const onMap = new Set(doc.value!.places.map(p => p.slug))
  return dataset.places.filter(p => !onMap.has(p.slug)).map(p => decode(p.title))
})

const comparison = computed(() => compareWithKnownFaults(checkDatasetIntegrity(doc.value!, dataset), known))
const unexpected = computed(() => doc.value ? comparison.value.unexpected : [])
const resolved = computed(() => doc.value ? comparison.value.resolved : [])

// ---- Editing

function select(type: Selection['type'], index: number) {
  const d = doc.value!
  selected.value = { type, index }
  if (type === 'segment') {
    tab.value = 'segments'
    focusOn(d.segments[index]!.routes)
  }
  if (type === 'place') {
    tab.value = 'places'
    focusOn(routesOfPlace(d.places[index]!.slug))
  }
  if (type === 'badge') {
    tab.value = 'badges'
    focusOn([d.routeBadges[index]!.route])
  }
  if (type === 'symbol') {
    tab.value = 'symbols'
    focusOn([d.symbols[index]!.route ?? ''])
  }
}
function step(by: number) {
  const n = doc.value!.segments.length
  const from = selected.value.type === 'segment' ? selected.value.index : -1
  select('segment', (from + by + n) % n)
}
function addRoute(slug: string) {
  const s = doc.value!.segments[selected.value.index]!
  if (!slug || s.routes.includes(slug)) return
  s.routes.push(slug)
  dirty.value = true
  focusOn(s.routes)
}
function removeRoute(slug: string) {
  const s = doc.value!.segments[selected.value.index]!
  s.routes = s.routes.filter(r => r !== slug)
  dirty.value = true
  hover.value = ''
  focusOn(s.routes)
}
function setSymbolRoute(slug: string) {
  const s = doc.value!.symbols[selected.value.index]!
  if (slug) s.route = slug
  else delete s.route
  dirty.value = true
  focusOn([slug])
}

async function save() {
  saving.value = true
  try {
    await $fetch('/api/dev/map-document', { method: 'POST', body: doc.value })
    dirty.value = false
    status.value = `Saved data/map-document.json at ${new Date().toLocaleTimeString('en-GB')}.`
  }
  catch (e) {
    status.value = `Not saved: ${(e as Error).message}`
  }
  finally {
    saving.value = false
  }
}

function onKey(e: KeyboardEvent) {
  if (!doc.value || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
  if (e.key === 'j') step(1)
  if (e.key === 'k') step(-1)
}
const warnUnsaved = (e: BeforeUnloadEvent) => { if (dirty.value) e.preventDefault() }

onMounted(async () => {
  window.addEventListener('keydown', onKey)
  window.addEventListener('beforeunload', warnUnsaved)
  try {
    doc.value = await $fetch<MapDocument>('/api/dev/map-document')
  }
  catch (e) {
    status.value = `Could not load the map document: ${(e as Error).message}`
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('beforeunload', warnUnsaved)
})

definePageMeta({ layout: false })
useHead({ title: 'Tagging (development)' })
</script>

<style scoped>
.tag {
  display: flex;
  height: 100vh;
  font: 14px/1.4 'Source Sans 3', sans-serif;
  color: #1a1a1a;
}
.tag__map {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: #e3e3e3;
}
.tag__mapbar {
  display: flex;
  gap: 16px;
  align-items: center;
  padding: 8px 12px;
  background: #fff;
  border-bottom: 1px solid #d4d4d4;
}
.tag__scroll {
  flex: 1;
  overflow: auto;
}
.tag__scroll svg {
  display: block;
  height: auto;
}
.tag__hit {
  cursor: pointer;
}
.tag__panel {
  width: 400px;
  display: flex;
  flex-direction: column;
  border-left: 1px solid #d4d4d4;
  background: #fff;
}
.tag__head {
  padding: 12px 16px;
  border-bottom: 1px solid #e5e5e5;
}
.tag__head h1 {
  display: inline;
  margin: 0 12px 0 0;
  font-size: 18px;
}
.tag__save {
  padding: 4px 12px;
  border-radius: 4px;
  background: #1a1a1a;
  color: #fff;
}
.tag__save:disabled {
  background: #a3a3a3;
}
.tag__status,
.tag__faults {
  margin: 4px 0 0;
}
.tag__faults.is-bad {
  color: #b00020;
  font-weight: 600;
}
.tag__tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 8px 16px;
  border-bottom: 1px solid #e5e5e5;
}
.tag__tabs button {
  padding: 2px 8px;
  border-radius: 4px;
}
.tag__tabs button[aria-pressed='true'] {
  background: #1a1a1a;
  color: #fff;
}
.tag__section {
  flex: 1;
  overflow: auto;
  padding: 8px 16px 16px;
}
.tag__section h2 {
  margin: 12px 0 4px;
  font-size: 16px;
}
.tag__editor {
  padding-bottom: 12px;
  margin-bottom: 8px;
  border-bottom: 1px solid #e5e5e5;
}
.tag__step {
  display: flex;
  gap: 8px;
}
.tag__step button,
.tag__chips button,
.tag__link,
.tag__mapbar button {
  text-decoration: underline;
}
.tag__note {
  margin: 8px 0;
  padding: 8px;
  background: #fff6d6;
  border-radius: 4px;
}
.tag__chips {
  margin: 8px 0;
  padding: 0;
  list-style: none;
}
.tag__chips li {
  display: flex;
  gap: 6px;
  align-items: center;
}
.tag__field {
  display: block;
  margin-top: 8px;
}
.tag__field select {
  display: block;
  width: 100%;
  margin-top: 2px;
  border: 1px solid #a3a3a3;
  border-radius: 4px;
}
.tag__list,
.tag__plain {
  margin: 0;
  padding: 0;
  list-style: none;
}
.tag__plain li {
  margin-bottom: 6px;
}
.tag__list button {
  display: flex;
  gap: 6px;
  align-items: center;
  width: 100%;
  padding: 2px 4px;
  text-align: left;
  border-radius: 4px;
}
.tag__list button:hover,
.tag__list button[aria-current='true'] {
  background: #ececec;
}
.tag__swatch {
  display: inline-block;
  flex: none;
  width: 12px;
  height: 12px;
  border-radius: 2px;
}
.tag__muted,
.tag__empty,
.tag__hint {
  color: #5c5c5c;
}
.tag__loading {
  padding: 16px;
}
</style>
