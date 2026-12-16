<!--
  Development only: draws the background and the draft map document from
  `npm run import-map` through the map renderer, to compare with today's web
  map. Removed from production builds in nuxt.config.ts.
-->
<template>
  <div class="dev-map">
    <p class="dev-map__caption">
      Draft map document: {{ doc.segments.length }} segments, {{ doc.places.length }} places,
      {{ doc.routeBadges.length }} route badges, {{ doc.symbols.length }} symbols, {{ doc.notes.length }} notes.
    </p>
    <MapRenderer :document="doc" role="img" aria-label="Imported map drawing" class="dev-map__svg" />
  </div>
</template>

<script setup lang="ts">
import type { MapDocument } from '~~/shared/types/map-document'
import draft from '~~/data/map-document.json'
import MapRenderer from '~/components/MapRenderer.vue'
import { definePageMeta, useHead } from '#imports'

const doc = draft as MapDocument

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
  width: 100%;
  height: auto;
}
</style>
