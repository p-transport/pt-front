# 05: Map on the home page with pan and zoom

Status: ready-for-agent

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

A traveller opens the home page and sees the imported map, sharp at every zoom level. They drag to pan, and pinch, scroll or double-tap to zoom. On a phone the map opens zoomed on the southwest; on a desktop it opens showing all of Iceland.

## Acceptance criteria

- [ ] The home page draws the background and the map document as SVG, with one element per segment, place, badge, symbol and note
- [ ] Drag pans; pinch, wheel and double-tap zoom; zoom is limited to between whole-map and eight times whole-map, and the drawing cannot be panned off screen
- [ ] Below 840px the map opens at about twice whole-map width centred on Reykjavík and Keflavík; from 840px it opens showing the whole map
- [ ] "Show whole map" is on every size, and zoom buttons appear from 840px
- [ ] Arrow keys pan and plus and minus zoom when the map has focus
- [ ] Page pinch-zoom is not disabled
- [ ] View changes glide, and cross-fade under reduced motion
- [ ] Leaflet, vue-leaflet and their styles are removed from the project

## Blocked by

- 04: Import the drawing into a draft map document
