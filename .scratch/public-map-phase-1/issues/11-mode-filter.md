# 11: Mode filter

Status: done

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

A traveller switches bus, ferry or flight off and on. The map dims the segments that do not match and the lists drop the entries that do not match.

## Acceptance criteria

- [x] Three toggles filter by bus, ferry and flight, and each shows its pressed state
- [x] Segments and symbols of a switched-off mode dim on the map
- [x] Route lists in every panel hide routes of a switched-off mode
- [x] The filter state is kept in the address and survives a reload and a shared link
- [x] Selection logic is tested with the filter on for each selection kind that exists when this ticket is built

## Blocked by

- 07: Place selection and the panel

## Comments

- Arnór, 16 Dec 2026: a car ferry is different from a ferry, and the dataset now has `carFerry` as its own mode. The spec's filter has three choices (bus, ferry, flight). Open for Arnór before this ticket starts: does the ferry choice cover car ferries, or does the filter get a fourth choice?
- Arnór, 16 Dec 2026: answered. The filter keeps three choices and "Ferry" covers passenger ferries and car ferries. Route lists still label a car ferry as a car ferry.
- Done in `456734c`, merged into `rebuild` at `5d7f2f2`. On the merged branch: `npm test` 37 passing, `npm run typecheck` clean, `npm run generate` passes. Seen in Chrome at 1430px on `/place/grimsey?modes=ferry`: Ferry pressed, the list shows only the car ferry, the bus and flight lines dim.
- The address carries `?modes=bus,flight` (the choices that are on); `?modes=none` is all off; no value is all on. Selecting and closing keep it.
- A place whose routes are all switched off keeps its title and tours link and says "8 routes stop here, but the filter on the map hides them."
- Places do not dim with the filter; the spec does not say they should. Toggling the filter leaves focus on the toggle.
- The filter applies to operator lists once ticket 10 merges; ticket 10's follow-up covers it. Route selection (09) has to add its own filter cases.
- Not tested for real, for the hand checks on ticket 17: exact 320, 390 and 840px viewports (checked in frames of 318, 388 and 838px), Space and Enter on a focused toggle, the toggles with the cookie banner open, iOS.
