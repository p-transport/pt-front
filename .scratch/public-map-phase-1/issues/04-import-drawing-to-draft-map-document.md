# 04: Import the drawing into a draft map document

Status: done

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

A developer runs one command on the 5 June 2026 map PDF and gets a draft map document and a background SVG. A development-only page draws them, so the imported map can be compared with today's web map.

## Acceptance criteria

- [x] A copy of `PT2026kort_EN_05jun2026.pdf` is kept in the repo as the import source
- [x] The command reads the network layer, the English text layer and the background layers, and skips `Unused_routes`, `DE_texts` and `IS_texts`
- [x] The background SVG holds the coastline, glaciers and other non-network artwork
- [x] The draft map document holds segments (id, geometry as drawn, line style), places (symbol kind, position, label text, position and style), route badges, symbols and notes
- [x] Labels are stored as text with their style, not as outlines
- [x] The command matches each place label to a place in the saved dataset by its text and prints the labels it could not match
- [x] A development-only page draws the background and the draft, and it is absent from the production build
- [x] Re-running the command on the same file gives the same output

## Blocked by

- None (can start immediately)

## Comments

- Done in `90d83ca` and `9a94e13`, merged into `rebuild` at `1a68970`. `npm run import-map` reads `map-source/PT2026kort_EN_05jun2026.pdf` and `tests/fixtures/dataset.json` and writes `data/map-document.json` and `public/map/background.svg`. Re-run after the merge: identical output. The dev page `/dev/map-import` is absent from `npm run generate`.
- Counts: 125 segments (14 are stubs 1–4pt long at the ends of dashed lines), 155 places (11 label only), 84 route badges (2 are black "ASK" badges), 33 symbols (13 airport, 9 ferry, 5 car ferry, 6 one-way arrows), 10 notes.
- The map document type gained fields the drawing forces, each marked "Drawing:" in `shared/types/map-document.ts`: line width and dash; text font, weight, italic, condensed, horizontal scale and letter spacing; label angle and lines; an optional place symbol with geometry; further place marks; badge size and colour; a one-way symbol kind with paths; note alignment, angle, lines and box.
- The background leaves out two raster drop-shadow images; the live web SVG has no shadow either.
- Re-running the import overwrites the map document, including route assignments made later (ticket 06 has to deal with this).
- Unmatched labels, for ticket 06: two "Flatey", two "Grímsey" and two "Reykholt" labels (the dataset has Flatey / Flatey N, Grímsey / Grímsey V, Reykholt S / Reykholt V); "Hofsjökull" and "Papey" (not in the dataset); "Litli Árskógssandur crossroads" (the dataset spells it "Ársskógs"). 15 dataset places have no matched label, among them the three airport places, the Grindavík and Vogar crossroads, Skeiða- og Þjórsárdalsvegur, Þóroddsstaðir and Þrastalundur.
