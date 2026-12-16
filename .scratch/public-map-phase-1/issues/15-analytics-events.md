# 15: Analytics events

Status: done

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

The site owner sees which places, routes and operators people open, what they search and filter, and which booking links, ads and PDFs they follow. Nothing is sent before consent.

## Acceptance criteria

- [x] `place_select`, `route_select`, `operator_select`, `search`, `filter`, `booking_click`, `ad_click` and `pdf_open` fire once per action, each with the slug of the item it concerns
- [x] No event and no analytics script loads before consent, and rejecting consent sends nothing
- [x] The measurement ID comes from the environment, with no fallback ID in the code
- [x] `ANALYTICS.md` documents every event and its parameters and nothing that no longer exists

## Blocked by

- 09: Route selection
- 10: Operators
- 11: Mode filter
- 12: Search
- 13: Ads

## Comments

- Built in `486b9f0`, merged into `rebuild` (2026-12-16). On the merged branch: `npm test` 77 passed, `npm run typecheck` clean, `npm run generate` succeeds; no fallback measurement ID in `app`, `nuxt.config.ts` or the generated site.
- The implementer checked the events in headless Chromium with a fake ID and every outside request aborted: each event queued once after consent; nothing loaded or queued before consent, after rejecting, or with no ID set. Real delivery to Google Analytics was not checked.
- No new tests: the spec agrees no seam for component wiring and no browser tests in phase 1.
- Implementer's calls, open for Arnór: `pdf_open` uses the PDF's file name without `.pdf` as its slug (the options endpoint gives PDFs no slug). `search` fires when a result is picked, not while typing, so a search with no match sends nothing. The select events also fire on a direct address and on back/forward; a search pick sends `search` and then the select event.
- For the code review: withdrawing consent stops the site's events, but the Google script loaded earlier in that visit stays on the page until reload.
- `.env.example` now has an empty ID (the old placeholder passed the ID check). `CLAUDE.md` still describes the old plugin; ticket 17 rewrites it.
