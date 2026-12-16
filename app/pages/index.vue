<template>
  <div class="map-home">
    <div
      ref="viewport"
      class="map-viewport"
      tabindex="0"
      role="region"
      aria-label="Map"
      aria-describedby="map-keys"
    >
      <MapRenderer :document="doc" :view="view" class="map-drawing" />
    </div>
    <p id="map-keys" class="sr-only">Use the arrow keys to pan and plus and minus to zoom.</p>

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

    <div class="floating-ad-container">
      <AdBanner />
    </div>

    <p class="map-credit">
      &copy; 2026 Cartography: Hugarflug ehf / Ingi Gunnar Jóhannsson. Published by
      <a href="https://www.hjolafaerni.is" target="_blank" rel="noopener">Hjólafærni á Íslandi</a>. All rights reserved.
    </p>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { Minus, Plus } from '@lucide/vue'
import MapRenderer from '~/components/MapRenderer.vue'
import AdBanner from '~/components/AdBanner.vue'
import { usePanZoom } from '~/composables/usePanZoom'
import type { MapDocument } from '~~/shared/types/map-document'
import mapDocument from '~~/data/map-document.json'

const doc = mapDocument as MapDocument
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
const { view, zoomIn, zoomOut, showWholeMap, isWholeMap, isMaxZoom } = usePanZoom(viewport, doc.box, {
  start: width => width < 840 ? { center: phoneCenter, zoom: 2 } : { center: wholeMap, zoom: 1 },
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
  max-width: 100%;
  padding: 0 var(--space-3);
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
