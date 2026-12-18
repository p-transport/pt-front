# 07: Place selection and the panel

Status: done

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

A traveller taps a place, or opens its address, and sees it ringed on the map with its routes highlighted and the rest dimmed. A panel lists every route that serves it with number, end points, operator and mode, and offers booking and tours links.

## Acceptance criteria

- [x] `/place/{slug}` opens the map with that place selected, and tapping a place goes to its address
- [x] The selected place has a ring, its routes' segments keep full colour with a white casing, and everything else dims
- [x] Below 840px the panel is a bottom sheet with a half and a full height and the map stays visible above the half height; from 840px it is a 400px side panel
- [x] Each route row shows its badge, end points, operator and whether it is a bus, ferry or flight
- [x] Badge text is near-black or white, whichever has the higher contrast against the operator colour, and that choice has a unit test
- [x] A route with a booking link shows "Book now", and a place with a tours link shows it; both open in a new tab
- [x] A place with no routes shows "No scheduled routes stop here." and the tours link when it has one
- [x] Opening a selection moves focus to the panel heading, Escape clears the selection, and places are reachable and selectable by keyboard
- [x] Each place has an accessible name, and the panel is announced when it opens
- [x] The browser's back button undoes the last selection
- [x] Places respond to hover on hover-capable pointers only
- [x] Selection logic is tested for: a place, a place with no routes, and an unknown slug

## Blocked by

- 02: Tokens, fonts and the app shell
- 03: Plugin with `pt/v2/dataset` from today's content
- 05: Map on the home page with pan and zoom
- 06: Tag segments and places

## Comments

- Started before Arnór's review of ticket 06 finished, on the orchestrator's call: it builds on code, not on the exact assignments.
- Done in `05a236d`, merged into `rebuild` at `546b289`. On the merged branch: `npm test` 28 passing, `npm run typecheck` clean, `npm run generate` passes. Seen in Chrome at 1430px on `/place/selfoss`: side panel, ring, highlighted routes, dimmed rest, Book now and tours links.
- Selection logic: `shared/utils/selection.ts` (`selectionView(dataset, map, selection)`). Dataset access: `app/composables/useDataset.ts`, seeded from `tests/fixtures/dataset.json`. Panel: `app/components/SelectionPanel.vue`. `/place/:slug` is an alias of the home page, so the map is not remounted.
- Left to ticket 14: server rendering, generated pages, the live dataset and the refresh, the site-wide not-found page. Until then `/place/{slug}` is client-rendered through the fallback page, and deep links will not work on the production host (no rewrite in `.htaccess`).
- Until their tickets: the operator name is plain text (10) and route rows link nowhere (09).
- Not tested for real, for the hand checks on ticket 17: dragging the sheet and pinch on a touch screen; reduced motion with the system setting on; a screen reader; 200% zoom (simulated at 720×400, where the half sheet shows about one row); 840 and 1440px were seen in scaled frames by the implementer.
- The cookie settings button sits over the sheet's lower-left corner; the list has bottom padding to scroll clear of it. For the interface review.
- For Arnór: routes in a place's list are sorted by `priority` ascending, then by number (the spec does not say). Badges take the route's colour, which is the operator's colour unless the route has its own.
- Arnór, 16 Dec 2026: confirmed, routes in a place's list are ordered by priority, lowest first, then by number.
