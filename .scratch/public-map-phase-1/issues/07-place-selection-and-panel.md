# 07: Place selection and the panel

Status: ready-for-agent

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

A traveller taps a place, or opens its address, and sees it ringed on the map with its routes highlighted and the rest dimmed. A panel lists every route that serves it with number, end points, operator and mode, and offers booking and tours links.

## Acceptance criteria

- [ ] `/place/{slug}` opens the map with that place selected, and tapping a place goes to its address
- [ ] The selected place has a ring, its routes' segments keep full colour with a white casing, and everything else dims
- [ ] Below 840px the panel is a bottom sheet with a half and a full height and the map stays visible above the half height; from 840px it is a 400px side panel
- [ ] Each route row shows its badge, end points, operator and whether it is a bus, ferry or flight
- [ ] Badge text is near-black or white, whichever has the higher contrast against the operator colour, and that choice has a unit test
- [ ] A route with a booking link shows "Book now", and a place with a tours link shows it; both open in a new tab
- [ ] A place with no routes shows "No scheduled routes stop here." and the tours link when it has one
- [ ] Opening a selection moves focus to the panel heading, Escape clears the selection, and places are reachable and selectable by keyboard
- [ ] Each place has an accessible name, and the panel is announced when it opens
- [ ] The browser's back button undoes the last selection
- [ ] Places respond to hover on hover-capable pointers only
- [ ] Selection logic is tested for: a place, a place with no routes, and an unknown slug

## Blocked by

- 02: Tokens, fonts and the app shell
- 03: Plugin with `pt/v2/dataset` from today's content
- 05: Map on the home page with pan and zoom
- 06: Tag segments and places
