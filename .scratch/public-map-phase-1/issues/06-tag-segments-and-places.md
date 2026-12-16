# 06: Tag segments and places

Status: ready-for-agent

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

Arnór opens a development-only tagging page, sees the draft map, and reviews which routes run on each segment and which place each label is. Claude has drafted the assignments from badges and line colours. The result is a map document that passes the integrity check against the real dataset, and a build that fails when a link breaks.

## Acceptance criteria

- [ ] The tagging page lets a person assign routes to a segment, confirm or correct a place match, and attach badges and symbols to routes, and it writes the map document
- [ ] The tagging page is absent from the production build
- [ ] Every segment has a drafted route assignment before review
- [ ] Arnór has reviewed the assignments
- [ ] The integrity check runs over the real map document and the saved dataset in the test suite and reports no faults, or each remaining fault is listed on this ticket with the reason
- [ ] The integrity check runs in the build and fails it, naming each fault

## Blocked by

- 01: Test runner, dataset types and the integrity check
- 03: Plugin with `pt/v2/dataset` from today's content
- 04: Import the drawing into a draft map document
