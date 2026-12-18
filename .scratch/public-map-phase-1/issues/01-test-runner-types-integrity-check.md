# 01: Test runner, dataset types and the integrity check

Status: done

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

The repo gets its first tests. A developer runs one command and sees Vitest pass. A shared typed shape describes the dataset and the map document. An integrity check takes a map document and a dataset and reports every broken link between segments, routes, places, operators and service types, each fault named.

## Acceptance criteria

- [x] Vitest is installed and a test command is listed in `docs/agents/commands.md`
- [x] The dataset and the map document have typed shapes that the site and the tests both use
- [x] The integrity check reports: a segment naming an unknown route, a route with no segment and no symbol, a place in the dataset with no place on the map and the reverse, a route whose place list names an unknown place, a route with no operator, an operator with no service type
- [x] Each fault kind has a test with a small hand-written fixture holding exactly that fault
- [x] A fixture with no faults reports none

## Blocked by

- None (can start immediately)

## Comments

- Done in `e670c4a`, merged into `rebuild`. `npm test`: 13 passing.
- `npm run typecheck` was added and fails on 5 errors in legacy files (`app/plugins/leaflet.client.ts`, `app/plugins/page-loader.client.ts`, `nuxt.config.ts`), none in this ticket's files. The Leaflet ones go away with ticket 05.
- The spec gives field lists, not key names. Chosen here, to be confirmed by Arnór: camelCase keys (`placeSlugs`, `operatorSlug`, `toursUrl`, `bookingUrl`, `oneWay`, `serviceType`); regions as `{ slug, name }`; ads without an active flag (the endpoint returns active ads only); options as `{ pdfLinks, pdfHeading, infoLink }`; mode as `bus | ferry | flight`; an unknown operator or service type is reported as the same fault as a missing one.
- Arnór, 16 Dec 2026: the build directory goes back to the default `.nuxt`. `tsconfig.json` now uses Nuxt 4's project references. The typecheck is down to one error, in `app/plugins/leaflet.client.ts`, which ticket 05 removes.
