# 05: Map on the home page with pan and zoom

Status: done

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

A traveller opens the home page and sees the imported map, sharp at every zoom level. They drag to pan, and pinch, scroll or double-tap to zoom. On a phone the map opens zoomed on the southwest; on a desktop it opens showing all of Iceland.

## Acceptance criteria

- [x] The home page draws the background and the map document as SVG, with one element per segment, place, badge, symbol and note
- [x] Drag pans; pinch, wheel and double-tap zoom; zoom is limited to between whole-map and eight times whole-map, and the drawing cannot be panned off screen
- [x] Below 840px the map opens at about twice whole-map width centred on Reykjavík and Keflavík; from 840px it opens showing the whole map
- [x] "Show whole map" is on every size, and zoom buttons appear from 840px
- [x] Arrow keys pan and plus and minus zoom when the map has focus
- [x] Page pinch-zoom is not disabled
- [x] View changes glide, and cross-fade under reduced motion
- [x] Leaflet, vue-leaflet and their styles are removed from the project

## Blocked by

- 04: Import the drawing into a draft map document

## Comments

- Done in `64ae457`, merged into `rebuild` at `76cb5a6`. On the merged branch: `npm test` 13 passing, `npm run typecheck` clean (the first time), `npm run generate` passes with no `/dev` page in the output. Leaflet, vue-leaflet and axios are gone from the project.
- Renderer: `app/components/MapRenderer.vue` (props `document`, optional `view`, optional `highlight`; emits `activate` with the element's kind and index). Pan and zoom: `app/composables/usePanZoom.ts`.
- Checked by the implementer from the generated site in Chrome at 320, 390, 840 and 1440px (in iframes): start views, drag, wheel, double-click, the limits, the buttons and the keys. Seen again at 1430px after the merge.
- Not tested for real, for the hand checks on ticket 17: pinch and double-tap on a touch screen (simulated events only), and reduced motion with the system setting on (imitated in code).
- The old tap-a-place modal went with Leaflet; ticket 07 brings place selection back.
- Kept from the old map: the cartography credit line at the bottom.
- For Arnór: at twice whole-map width on a portrait phone the map is wider than the screen and much shorter, so grey shows above and below it. That is what the spec's start view gives.
