# 01: Test runner, dataset types and the integrity check

Status: ready-for-agent

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

The repo gets its first tests. A developer runs one command and sees Vitest pass. A shared typed shape describes the dataset and the map document. An integrity check takes a map document and a dataset and reports every broken link between segments, routes, places, operators and service types, each fault named.

## Acceptance criteria

- [ ] Vitest is installed and a test command is listed in `docs/agents/commands.md`
- [ ] The dataset and the map document have typed shapes that the site and the tests both use
- [ ] The integrity check reports: a segment naming an unknown route, a route with no segment and no symbol, a place in the dataset with no place on the map and the reverse, a route whose place list names an unknown place, a route with no operator, an operator with no service type
- [ ] Each fault kind has a test with a small hand-written fixture holding exactly that fault
- [ ] A fixture with no faults reports none

## Blocked by

- None (can start immediately)
