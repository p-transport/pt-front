# 05: Review page for coordinates, tickets and picks

Status: ready-for-agent

## Parent

`.scratch/tourdesk-tours/spec.md`

## What to build

`/dev/tourdesk`, a development-only page where Arnór checks the agent's proposals as the spec's "Review page" says, and saves his choices into the two data files.

## Acceptance criteria

- [ ] Shows each route's proposed tickets and each picked list as the cards the site shows (`TourCards.vue`), fetched read-only through the local plugin
- [ ] Shows each place's proposed point with a link to it on openstreetmap.org, low and medium confidence first
- [ ] Keep or drop per proposal; correct a coordinate; add a ticket id; save writes `status: approved` or `rejected` into the files through a dev-only save handler
- [ ] Absent from `npm run generate` output, like the other dev pages
- [ ] Progress is kept between visits, so Arnór can stop and continue

## Blocked by

- 02: Propose place coordinates
- 03: Propose route tickets and picked tours
- 04: Ticket and tour cards in the panels

## Comments
