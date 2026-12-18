<template>
  <div class="map-home" :class="{ 'map-home--panel': selected.panel }">
    <ModeFilter class="map-filter" :filter="filter" @toggle="toggleMode" />
    <!-- Before the map in the tab order, beside the filter, not after its 245 stops. -->
    <div class="map-controls">
      <button type="button" class="map-button map-button--text" @click="showWholeMap">
        Show whole map
      </button>
      <div class="map-zoom">
        <button type="button" class="map-button" aria-label="Zoom in" :disabled="isMaxZoom" @click="zoomIn">
          <Plus :size="20" aria-hidden="true" />
        </button>
        <button type="button" class="map-button" aria-label="Zoom out" :disabled="isWholeMap" @click="zoomOut">
          <Minus :size="20" aria-hidden="true" />
        </button>
      </div>
    </div>

    <div
      ref="viewport"
      class="map-viewport"
      tabindex="0"
      role="region"
      aria-label="Map"
      aria-describedby="map-keys"
      @focusin="onPlaceFocus"
    >
      <!-- The map renders in the browser; the panel and navigation work before it does. -->
      <ClientOnly>
        <MapRenderer
          :document="doc"
          :view="view"
          :highlight="selected.highlight"
          :dimmed="selected.dimmed"
          :place-links="placeLinks"
          :segment-links="segmentLinks"
          class="map-drawing"
          @activate="onActivate"
        />
      </ClientOnly>
    </div>
    <p id="map-keys" class="sr-only">Use the arrow keys to pan and plus and minus to zoom. Press Tab to move between places, then between route lines.</p>

    <AdSlot
      class="floating-ad-container"
      placement="map"
      :place="selection.kind === 'place' ? selection.slug : null"
      :panel="Boolean(selected.panel)"
      @closed="onMapAdClosed"
    />

    <p class="map-credit">
      &copy; 2026 Cartography: Hugarflug ehf / Ingi Gunnar Jóhannsson. Published by
      <a href="https://www.hjolafaerni.is" target="_blank" rel="noopener">Hjólafærni á Íslandi<span class="sr-only"> (opens in a new tab)</span></a>. All rights reserved.
      <span aria-hidden="true">·</span>{{ ' ' }}<NuxtLink to="/cookies">Cookie settings</NuxtLink>
    </p>

    <SelectionPanel v-if="selected.panel" ref="panel" :panel="selected.panel" @close="clearSelection" />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Minus, Plus } from '@lucide/vue'
import MapRenderer, { type MapActivation } from '~/components/MapRenderer.vue'
import AdSlot from '~/components/AdSlot.vue'
import ModeFilter from '~/components/ModeFilter.vue'
import SelectionPanel from '~/components/SelectionPanel.vue'
import { usePanZoom } from '~/composables/usePanZoom'
import { useDataset, useDatasetRefreshed } from '~/composables/useDataset'
import { pageMeta } from '~/utils/page-meta'
import type { MapDocument } from '~~/shared/types/map-document'
import { mapLines, modeFilterValue, parseModeFilter, segmentSelection, selectionView, type FilterChoice, type Selection } from '~~/shared/utils/selection'
import mapDocument from '~~/data/map-document.json'

// One page for the map and every selection on it, so the map, its view and
// focus survive a change of selection. The address is the selection.
// A stretch shared by several routes has no address of its own in the spec:
// it is `/?stretch={segment id}`, so back, reload and a shared link keep it.
definePageMeta({ alias: ['/place/:slug', '/route/:slug', '/operators', '/operator/:slug'], key: 'map' })

const doc = mapDocument as MapDocument
const dataset = useDataset()
const route = useRoute()
const router = useRouter()
const { $track } = useNuxtApp()

const selection = computed<Selection>(() => {
  const slug = route.params.slug
  if (/^\/operators\/?$/.test(route.path)) return { kind: 'operators' }
  if (typeof slug === 'string' && slug && route.path.startsWith('/operator/')) return { kind: 'operator', slug }
  if (typeof slug === 'string' && slug && route.path.startsWith('/route/')) return { kind: 'route', slug }
  const stretch = Array.isArray(route.query.stretch) ? route.query.stretch[0] : route.query.stretch
  if (!slug && typeof stretch === 'string' && stretch) return { kind: 'stretch', segment: stretch }
  return typeof slug === 'string' && slug ? { kind: 'place', slug } : { kind: 'none' }
})
// The filter is in the address, so a reload or a shared link keeps it.
const filter = computed(() => parseModeFilter(route.query.modes))
const refreshed = useDatasetRefreshed()
const selected = computed(() => {
  const view = selectionView(dataset.value, doc, selection.value, filter.value)
  // An address with no generated page may name something newer than the
  // embedded dataset: wait for the fresh one before saying it doesn't exist.
  return view.panel?.kind === 'notFound' && !refreshed.value ? { ...view, panel: null } : view
})

function toggleMode(choice: FilterChoice) {
  const next = { ...filter.value, [choice]: !filter.value[choice] }
  $track('filter', { slug: choice, on: next[choice] })
  router.replace({ path: route.path, query: { ...route.query, modes: modeFilterValue(next) } })
}

// A selection keeps the filter in the address.
const withFilter = (path: string) => {
  const value = modeFilterValue(filter.value)
  return value ? `${path}?modes=${value}` : path
}
const placeHref = (slug: string) => withFilter(`/place/${encodeURIComponent(slug)}`)
const placeLinks = computed(() =>
  Object.fromEntries(dataset.value.places.map(p => [p.slug, { name: p.title, href: placeHref(p.slug) }])))

/** The address of a selection made on the map. */
function selectionHref(target: Selection): string {
  if (target.kind === 'route') return withFilter(`/route/${encodeURIComponent(target.slug)}`)
  if (target.kind !== 'stretch') return withFilter('/')
  const value = modeFilterValue(filter.value)
  return `/?stretch=${encodeURIComponent(target.segment)}${value ? `&modes=${value}` : ''}`
}

// Each line the traveller can tap, named by the routes on it. A stub at the
// end of a dashed line is part of that line, not a target of its own.
const lines = mapLines(doc)
const routeName = (slug: string) => {
  const r = dataset.value.routes.find(x => x.slug === slug)
  return r ? `${r.number ? `${r.number} ` : ''}${r.start} – ${r.end}` : null
}
const segmentLinks = computed(() => lines.map((line) => {
  const names = line.routes.map(routeName).filter(n => n !== null)
  const name = names.length === 1
    ? `Route ${names[0]}`
    : `Stretch with ${names.length} routes: ${names.join('; ')}`
  return { segments: line.segments, name, href: selectionHref(segmentSelection(dataset.value, doc, line.id, filter.value)) }
}))

const meta = computed(() => pageMeta(selected.value.panel, route.path))
useSeoMeta({
  title: () => meta.value.title,
  description: () => meta.value.description,
  ogTitle: () => meta.value.title,
  ogDescription: () => meta.value.description,
  ogUrl: () => meta.value.url,
  twitterTitle: () => meta.value.title,
  twitterDescription: () => meta.value.description,
})
useHead({ link: [{ rel: 'canonical', href: () => meta.value.url }] })

function onActivate(activation: MapActivation) {
  if (activation.kind === 'segment') {
    const id = doc.segments[activation.index]?.id
    const target = id ? segmentSelection(dataset.value, doc, id, filter.value) : null
    if (target && target.kind !== 'none') router.push(selectionHref(target))
    return
  }
  if (activation.kind === 'badge') {
    const slug = doc.routeBadges[activation.index]?.route
    if (slug && dataset.value.routes.some(r => r.slug === slug)) router.push(selectionHref({ kind: 'route', slug }))
    return
  }
  if (activation.kind !== 'place') return
  const slug = doc.places[activation.index]?.slug
  if (slug && placeLinks.value[slug]) router.push(placeHref(slug))
}

function clearSelection() {
  const current = selection.value
  const line = current.kind === 'stretch' ? lines.find(l => l.segments.includes(current.segment))?.id : undefined
  router.push(withFilter('/'))
  // Back to where the selection was made.
  nextTick(() => {
    const selector = current.kind === 'place'
      ? `[data-slug="${CSS.escape(current.slug)}"]`
      : line
        ? `[data-line-id="${CSS.escape(line)}"]`
        : current.kind === 'route' ? `.map-line-link[href="${CSS.escape(selectionHref(current))}"]` : null
    const link = selector ? viewport.value?.querySelector<HTMLElement>(selector) : null
    ;(link ?? viewport.value)?.focus({ preventScroll: true })
  })
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key !== 'Escape' || selection.value.kind === 'none' || e.defaultPrevented) return
  // The navigation's menus use Escape to close themselves.
  if ((e.target as Element | null)?.closest?.('.nav')) return
  clearSelection()
}
onMounted(() => window.addEventListener('keydown', onKeyDown))

// One event each time a place, route or operator opens, however it was
// opened: on the map, from the panel, from search or from an address. A
// filter change keeps the selection, so it sends no second event.
const opened = computed(() => {
  const panel = selected.value.panel
  return panel?.kind === 'place' || panel?.kind === 'route' || panel?.kind === 'operator'
    ? { kind: panel.kind, slug: panel.slug }
    : null
})
onMounted(() => watch(() => opened.value && `${opened.value.kind}/${opened.value.slug}`, () => {
  if (opened.value) $track(`${opened.value.kind}_select`, { slug: opened.value.slug })
}, { immediate: true }))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeyDown))
const wholeMap = { x: doc.box.x + doc.box.width / 2, y: doc.box.y + doc.box.height / 2 }

// Start view (spec, "Interface decisions"): below 840px about twice whole-map,
// centred on Reykjavík and Keflavík; from 840px the whole map.
const startPlaces = ['reykjavik', 'keflavik-international-airport']
const startPoints = doc.places
  .filter(p => startPlaces.includes(p.slug))
  .map(p => p.symbol?.position ?? p.label.position)
// On a phone the map ad covers the bottom of the map: its top sits about
// 185px above the map's bottom edge (88px up, about 96px tall). The start
// places sit in the part above it, zoomed in further where the map's bottom
// edge would otherwise hold them behind the ad.
const PHONE_AD_CLEARANCE = 200
const LABEL_DEPTH = 8 // drawing units a label reaches below its position
const startLowest = Math.max(...doc.places
  .filter(p => startPlaces.includes(p.slug))
  .flatMap(p => [p.symbol?.position.y ?? -Infinity, p.label.position.y + LABEL_DEPTH]))
function phoneStart(width: number, height: number) {
  // A window too short to hold the places above the ad (a phone on its side) keeps the plain start.
  if (height - PHONE_AD_CLEARANCE < 160) return { center: phoneCenter, zoom: 2 }
  const fit = Math.min(width / doc.box.width, height / doc.box.height)
  const below = doc.box.y + doc.box.height - startLowest
  const zoom = Math.min(4, Math.max(2, PHONE_AD_CLEARANCE / (below * fit)))
  return { zoom, center: { x: phoneCenter.x, y: phoneCenter.y + PHONE_AD_CLEARANCE / 2 / (fit * zoom) } }
}
const phoneCenter = startPoints.length
  ? {
      x: startPoints.reduce((sum, p) => sum + p.x, 0) / startPoints.length,
      y: startPoints.reduce((sum, p) => sum + p.y, 0) / startPoints.length,
    }
  : wholeMap

const viewport = ref<HTMLElement | null>(null)
const { view, zoomIn, zoomOut, showWholeMap, reveal, revealArea, isWholeMap, isMaxZoom } = usePanZoom(viewport, doc.box, {
  start: (width, height) => width < 840 ? phoneStart(width, height) : { center: wholeMap, zoom: 1 },
  // Once with the places' positions, then again with their labels as drawn,
  // which the map renders a frame later.
  onStart: () => {
    revealSelection(true)
    requestAnimationFrame(() => requestAnimationFrame(() => revealSelection(true)))
  },
})

const panel = ref<InstanceType<typeof SelectionPanel> | null>(null)

/** Closing the map's ad leaves focus on the panel heading, or on the map. */
function onMapAdClosed() {
  if (panel.value) panel.value.focusHeading()
  else viewport.value?.focus({ preventScroll: true })
}

/** The middle of a segment's path, for bringing a line into view. */
function segmentMiddle(index: number) {
  const n = (doc.segments[index]?.geometry.match(/-?\d*\.?\d+(?:e-?\d+)?/gi) ?? []).map(Number)
  const xs = n.filter((_, i) => i % 2 === 0)
  const ys = n.filter((_, i) => i % 2 === 1)
  return xs.length ? { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 } : null
}

/** A place or a line reached by keyboard is brought into view. */
function onPlaceFocus(e: FocusEvent) {
  const target = e.target as Element
  if (!target.matches(':focus-visible')) return
  const slug = target.getAttribute('data-slug')
  const place = slug ? doc.places.find(p => p.slug === slug) : undefined
  if (place) return reveal(place.symbol?.position ?? place.label.position)
  const middle = target.getAttribute('data-kind') === 'segment' ? segmentMiddle(Number(target.getAttribute('data-index'))) : null
  if (middle) reveal(middle)
}

/** Keeps the selected place, all of a route's or an operator's places with their labels, or a stretch in sight. */
function revealSelection(instant = false) {
  const panel = selected.value.panel
  if (panel?.kind === 'stretch') {
    const middle = segmentMiddle(doc.segments.findIndex(s => s.id === panel.segment))
    if (middle) reveal(middle, { instant })
    return
  }
  const slugs = panel?.kind === 'operator'
    ? dataset.value.routes.filter(r => r.operatorSlug === panel.slug).flatMap(r => r.placeSlugs)
    : panel?.kind === 'route' ? panel.places.map(p => p.slug) : selected.value.highlight.places.slice(0, 1)
  // Each place's mark and label as drawn (the map's units are the drawing's),
  // or its position before the map has rendered.
  const boxes = doc.places.filter(p => slugs.includes(p.slug)).map((p) => {
    const drawn = viewport.value?.querySelector<SVGGraphicsElement>(`[data-slug="${CSS.escape(p.slug)}"]`)?.getBBox()
    const at = p.symbol?.position ?? p.label.position
    return drawn ?? { x: at.x, y: at.y, width: 0, height: 0 }
  })
  if (!boxes.length) return
  const x = Math.min(...boxes.map(b => b.x))
  const y = Math.min(...boxes.map(b => b.y))
  revealArea({
    x,
    y,
    width: Math.max(...boxes.map(b => b.x + b.width)) - x,
    height: Math.max(...boxes.map(b => b.y + b.height)) - y,
  }, { instant })
}

// Opening a selection moves focus to the panel heading. On an address with
// no generated page the panel appears only once the refresh has answered,
// with the selection unchanged, so its appearing counts as opening too.
watch(() => `${JSON.stringify(selection.value)} ${selected.value.panel?.kind ?? ''}`, async () => {
  await nextTick()
  if (selected.value.panel) panel.value?.focusHeading()
  // After the map has taken its new size beside or above the panel.
  requestAnimationFrame(() => requestAnimationFrame(() => revealSelection()))
})
onMounted(async () => {
  await nextTick()
  if (selected.value.panel) panel.value?.focusHeading()
})
</script>

<style>
/* The map page fills the window below the navigation and does not scroll. */
.app-shell:has(.map-home) {
  height: 100vh;
  height: 100dvh;
  min-height: 0;
  overflow: hidden;
}

.app-main:has(.map-home) {
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 0;
}
</style>

<style scoped>
.map-home {
  position: relative;
  flex: 1;
  min-height: 0;
}

.map-viewport {
  position: absolute;
  inset: 0;
  /* Dimming and the hover ring (spec, "Selection on the map"). */
  --dim-lines: 0.2;
  --dim-marks: 0.4;
  overflow: hidden;
  background: var(--color-canvas);
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  cursor: grab;
}

.map-viewport:active {
  cursor: grabbing;
}

.map-viewport:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: -2px;
}

.map-drawing {
  width: 100%;
  height: 100%;
}

.map-drawing :deep([data-highlight]) {
  transition: opacity var(--duration-fast) var(--ease-standard);
}

.map-drawing :deep([data-kind='segment'][data-highlight='off']) {
  opacity: var(--dim-lines);
}

.map-drawing :deep(:is([data-kind='segment'], [data-kind='badge'], [data-kind='symbol'])[data-filtered='off']) {
  opacity: var(--dim-lines);
}

.map-drawing :deep(:is([data-kind='place'], [data-kind='badge'], [data-kind='symbol'])[data-highlight='off']) {
  opacity: var(--dim-marks);
}

/* Hover gives a lighter ring, on pointers that can hover only. */
@media (hover: hover) {
  .map-drawing :deep(a[data-kind='place']:hover) {
    opacity: 1;
  }

  .map-drawing :deep(a[data-kind='place']:hover > .map-ring) {
    opacity: 0.45;
  }

  .map-drawing :deep(a[data-kind='place'][data-highlight='on']:hover > .map-ring) {
    opacity: 1;
  }
}

/* Below 840px the map fills the space above the sheet's half height; the
   sheet at full height covers it. From 840px the side panel sits beside it. */
@media (max-width: 839.98px) {
  .map-home--panel .map-viewport {
    bottom: 50%;
  }
}

@media (min-width: 840px) {
  .map-home--panel .map-viewport {
    left: 400px;
  }

  .map-home--panel .floating-ad-container {
    left: calc(50% + 200px);
  }

  /* The credit wraps within the map beside the panel, not under it. */
  .map-home--panel .map-credit {
    max-width: calc(100% - 400px);
  }
}

.map-filter {
  position: absolute;
  z-index: 1;
  top: var(--space-3);
  left: calc(var(--space-3) + env(safe-area-inset-left, 0px));
}

/* Top left of the map, beside the side panel rather than under it. */
@media (min-width: 840px) {
  .map-home--panel .map-filter {
    left: calc(400px + var(--space-3));
  }
}

.map-controls {
  position: absolute;
  z-index: 1;
  top: var(--space-3);
  right: calc(var(--space-3) + env(safe-area-inset-right, 0px));
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--space-2);
}

.map-zoom {
  display: none;
  flex-direction: column;
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-panel);
}

@media (min-width: 840px) {
  .map-zoom {
    display: flex;
  }
}

.map-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 44px;
  padding: 0;
  border: 1px solid var(--color-border-strong);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  cursor: pointer;
  transition: background-color var(--duration-fast) var(--ease-standard);
}

@media (hover: hover) {
  .map-button:hover:not(:disabled) {
    background: var(--color-surface-hover);
  }
}

.map-button:active:not(:disabled) {
  background: var(--color-surface-pressed);
}

.map-button:disabled {
  color: var(--color-text-muted);
  cursor: default;
}

.map-button--text {
  padding: 0 var(--space-4);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-panel);
}

.map-zoom .map-button:first-child {
  border-radius: var(--radius-md) var(--radius-md) 0 0;
}

.map-zoom .map-button:last-child {
  margin-top: -1px;
  border-radius: 0 0 var(--radius-md) var(--radius-md);
}

.floating-ad-container {
  position: absolute;
  /* Above the credit */
  bottom: calc(var(--space-8) + var(--space-5) + env(safe-area-inset-bottom, 0px));
  left: 50%;
  transform: translateX(-50%);
  width: min(24rem, calc(100% - 2 * var(--space-3)));
}

/* Below 840px, above the sheet's half height rather than under it. */
@media (max-width: 839.98px) {
  .map-home--panel .floating-ad-container {
    bottom: calc(50% + var(--space-3));
  }
}

.map-credit {
  position: absolute;
  right: 0;
  bottom: env(safe-area-inset-bottom, 0px);
  max-width: 100%;
  margin: 0;
  padding: var(--space-1) var(--space-2);
  background: var(--color-surface);
  color: var(--color-text-secondary);
  font-size: var(--text-xs);
  line-height: var(--leading-snug);
}

.map-credit a {
  color: inherit;
  text-decoration: underline;
}
</style>
