# 05: Review page for coordinates, tickets and picks

Status: done

## Parent

`.scratch/tourdesk-tours/spec.md`

## What to build

`/dev/tourdesk`, a development-only page where Arnór checks the agent's proposals as the spec's "Review page" says, and saves his choices into the two data files.

## Acceptance criteria

- [x] Shows each route's proposed tickets and each picked list as the cards the site shows (`TourCards.vue`), fetched read-only through the local plugin
- [x] Shows each place's proposed point with a link to it on openstreetmap.org, low and medium confidence first
- [x] Keep or drop per proposal; correct a coordinate; add a ticket id; save writes `status: approved` or `rejected` into the files through a dev-only save handler
- [x] Absent from `npm run generate` output, like the other dev pages
- [x] Progress is kept between visits, so Arnór can stop and continue

## Blocked by

- 02: Propose place coordinates
- 03: Propose route tickets and picked tours
- 04: Ticket and tour cards in the panels

## Comments

`/dev/tourdesk` (`app/pages/dev/tourdesk.vue`) with the dev-only module `modules/dev-tourdesk/`: `/api/dev/tourdesk-proposals` reads both data files and writes one choice at a time (queued, so quick clicks lose nothing), and `/api/dev/tourdesk-cards` asks TourDesk's `TourSearch` with `activityIds` for the cards, as the lead asked, rather than through the plugin, since the proposed ids are not in WordPress yet. The key is read from `.env` on the dev server only, never sent to the browser or logged; answers are cached in memory; nothing else is called. Writes keep the files' key order (numeric place slugs such as `266` stay in place) and five-decimal coordinates, so a choice changes only its own lines.

The page goes routes, places, regions, site, then coordinates (low, medium, high), with a counter of what is left per section, "Next to decide", and a remembered "Hide decided". Routes with no tickets show what was searched and take an id; an added id must be one TourDesk sells, and picked lists stop at 6.

Checked in Chrome: kept and dropped a route ticket, dropped a place pick, kept a region and a site pick, added `1292-1` to `reykjavik-videy`, refused `999999-9`, corrected and kept one point, dropped another; the two files changed in those lines only, a reload kept the progress, no console errors. Test edits reverted with `git checkout`. `npm test` (111 passed), `npm run typecheck` and `NUXT_PUBLIC_API_BASE_URL=http://localhost:10024/wp-json npm run generate` pass; `.output` has no `dev/` page and no handler.

Commit: e0078b0
