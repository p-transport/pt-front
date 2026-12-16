# 04: Import the drawing into a draft map document

Status: ready-for-agent

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

A developer runs one command on the 5 June 2026 map PDF and gets a draft map document and a background SVG. A development-only page draws them, so the imported map can be compared with today's web map.

## Acceptance criteria

- [ ] A copy of `PT2026kort_EN_05jun2026.pdf` is kept in the repo as the import source
- [ ] The command reads the network layer, the English text layer and the background layers, and skips `Unused_routes`, `DE_texts` and `IS_texts`
- [ ] The background SVG holds the coastline, glaciers and other non-network artwork
- [ ] The draft map document holds segments (id, geometry as drawn, line style), places (symbol kind, position, label text, position and style), route badges, symbols and notes
- [ ] Labels are stored as text with their style, not as outlines
- [ ] The command matches each place label to a place in the saved dataset by its text and prints the labels it could not match
- [ ] A development-only page draws the background and the draft, and it is absent from the production build
- [ ] Re-running the command on the same file gives the same output

## Blocked by

- None (can start immediately)
