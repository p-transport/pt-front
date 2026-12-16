<template>
  <div class="map-home" :class="{ 'map-home--panel': selected.panel }">
    <ModeFilter class="map-filter" :filter="filter" @toggle="toggleMode" />
    <div
      ref="viewport"
      class="map-viewport"
      tabindex="0"
      role="region"
      aria-label="Map"
      aria-describedby="map-keys"
      @focusin="onPlaceFocus"
    >
      <MapRenderer
        :document="doc"
        :view="view"
        :highlight="selected.highlight"
        :dimmed="selected.dimmed"
        :place-links="placeLinks"
        class="map-drawing"
        @activate="onActivate"
      />
    </div>
    <p id="map-keys" class="sr-only">Use the arrow keys to pan and plus and minus to zoom. Press Tab to move between places.</p>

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

    <AdSlot
      class="floating-ad-container"
      placement="map"
      :place="selection.kind === 'place' ? selection.slug : null"
      :panel="Boolean(selected.panel)"
    />

    <p class="map-credit">
      &copy; 2026 Cartography: Hugarflug ehf / Ingi Gunnar Jóhannsson. Published by
      <a href="https://www.hjolafaerni.is" target="_blank" rel="noopener">Hjólafærni á Íslandi</a>. All rights reserved.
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
import { useDataset } from '~/composables/useDataset'
import type { MapDocument } from '~~/shared/types/map-document'
import { modeFilterValue, parseModeFilter, selectionView, type FilterChoice, type Selection } from '~~/shared/utils/selection'
import mapDocument from '~~/data/map-document.json'

// One page for the map and every selection on it, so the map, its view and
// focus survive a change of selection. The address is the selection.
definePageMeta({ alias: ['/place/:slug', '/operators', '/operator/:slug'], key: 'map' })

const doc = mapDocument as MapDocument
const dataset = useDataset()
const route = useRoute()
const router = useRouter()

const selection = computed<Selection>(() => {
  const slug = route.params.slug
  if (/^\/operators\/?$/.test(route.path)) return { kind: 'operators' }
  if (typeof slug === 'string' && slug && route.path.startsWith('/operator/')) return { kind: 'operator', slug }
  return typeof slug === 'string' && slug ? { kind: 'place', slug } : { kind: 'none' }
})
// The filter is in the address, so a reload or a shared link keeps it.
const filter = computed(() => parseModeFilter(route.query.modes))
const selected = computed(() => selectionView(dataset.value, doc, selection.value, filter.value))

function toggleMode(choice: FilterChoice) {
  const next = { ...filter.value, [choice]: !filter.value[choice] }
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

useHead(() => ({
  title: selected.value.panel?.kind === 'place' || selected.value.panel?.kind === 'operator'
    ? `${selected.value.panel.title} | PublicTransport.is`
    : selected.value.panel?.kind === 'operators' ? 'Operators | PublicTransport.is' : undefined,
}))

function onActivate(activation: MapActivation) {
  if (activation.kind !== 'place') return
  const slug = doc.places[activation.index]?.slug
  if (slug && placeLinks.value[slug]) router.push(placeHref(slug))
}

function clearSelection() {
  const slug = selection.value.kind === 'place' ? selection.value.slug : null
  router.push(withFilter('/'))
  // Back to where the selection was made.
  nextTick(() => {
    const link = slug ? viewport.value?.querySelector<HTMLElement>(`[data-slug="${CSS.escape(slug)}"]`) : null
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
onBeforeUnmount(() => window.removeEventListener('keydown', onKeyDown))
const wholeMap = { x: doc.box.x + doc.box.width / 2, y: doc.box.y + doc.box.height / 2 }

// Start view (spec, "Interface decisions"): below 840px about twice whole-map,
// centred on Reykjavík and Keflavík; from 840px the whole map.
const startPlaces = ['reykjavik', 'keflavik-international-airport']
const startPoints = doc.places
  .filter(p => startPlaces.includes(p.slug))
  .map(p => p.symbol?.position ?? p.label.position)
const phoneCenter = startPoints.length
  ? {
      x: startPoints.reduce((sum, p) => sum + p.x, 0) / startPoints.length,
      y: startPoints.reduce((sum, p) => sum + p.y, 0) / startPoints.length,
    }
  : wholeMap

const viewport = ref<HTMLElement | null>(null)
const { view, zoomIn, zoomOut, showWholeMap, reveal, isWholeMap, isMaxZoom } = usePanZoom(viewport, doc.box, {
  start: width => width < 840 ? { center: phoneCenter, zoom: 2 } : { center: wholeMap, zoom: 1 },
  onStart: () => revealSelection(true),
})

const panel = ref<InstanceType<typeof SelectionPanel> | null>(null)

/** A place reached by keyboard is brought into view. */
function onPlaceFocus(e: FocusEvent) {
  const slug = (e.target as Element).getAttribute('data-slug')
  const place = slug ? doc.places.find(p => p.slug === slug) : undefined
  if (place && (e.target as Element).matches(':focus-visible')) reveal(place.symbol?.position ?? place.label.position)
}

/** Keeps the selected place, or the middle of an operator's places, in sight. */
function revealSelection(instant = false) {
  const panel = selected.value.panel
  const slugs = panel?.kind === 'operator'
    ? dataset.value.routes.filter(r => r.operatorSlug === panel.slug).flatMap(r => r.placeSlugs)
    : selected.value.highlight.places.slice(0, 1)
  const points = doc.places.filter(p => slugs.includes(p.slug)).map(p => p.symbol?.position ?? p.label.position)
  if (!points.length) return
  reveal({
    x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
    y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
  }, { instant })
}

// Opening a selection moves focus to the panel heading.
watch(() => route.path, async () => {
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

.map-button:hover:not(:disabled) {
  background: var(--color-surface-hover);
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
  /* Above the credit and the cookie settings button */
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
  /* Clear of the cookie settings button in the bottom left corner */
  max-width: calc(100% - 5rem);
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
