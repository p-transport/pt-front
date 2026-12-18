# 13: Ads

Status: done

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

The maintainer creates an ad in WordPress for one place, one region or the whole site. A traveller sees one ad on the map and one in the panel, fitted to what they are looking at, and an ad they close stays closed for their visit.

## Acceptance criteria

- [x] An ad is a WordPress record with a title, a line of text, a link, an optional image, an optional region, an optional place and an active flag
- [x] The dataset returns active ads
- [x] One slot shows on the map and one in the panel, each marked as an ad
- [x] An ad for the selected place wins over one for its region, which wins over a general one; this rule has a unit test
- [x] A closed ad stays closed for the browser session
- [x] With no matching ad, the slot is absent and leaves no gap
- [x] The hardcoded airport-transfer ad is removed from the code and recreated as a record

## Blocked by

- 03: Plugin with `pt/v2/dataset` from today's content
- 07: Place selection and the panel

## Comments

- Done in `61c9e52`, merged into `rebuild` at `c16a9a4`. On the merged branch: `npm test` 65 passing, `npm run typecheck` clean, `npm run generate` passes; the live local endpoint equals the fixture (version `6bfa3e79114f`) and returns the one migrated ad; `pt/v1` answers.
- Rule (`shared/utils/ad-choice.ts`): with a panel open the panel gets the best ad and the map the next, so the two never repeat; anything that is not a place gets general ads only; an ad with a place is for that place only; ties go by title, A to Z; closing an ad leaves its slot empty. Ad images are decorative.
- `DatasetAd` gained a `slug` (a closed ad is remembered by it; ticket 15's `ad_click` needs it). The cookies page lists the `pt_closed_ads` session-storage entry.
- `AdBanner.vue` is gone; the airport-transfer ad is a record created by an idempotent migration (option `pt_migration_ads`). Local database dump from before: `~/Local Sites/pt/backups/pt-local-before-ticket13-20261216-224610.sql`.
- For Arnór: the ad's text line, "Flybus and Airport Direct between Keflavík Airport and Reykjavík", was written by the implementer (the old banner had only the title and a button); confirm or change it in WordPress. On a phone with the half-height panel open, the map ad sits just above the panel and covers part of the visible map; for the interface review.
- Not checked, for the hand checks on ticket 17: the wp-admin edit screen for ads; a real 320px window (measured in a 320×568 frame, where the cookie banner sits over the ad but its buttons stay clickable); touch; a screen reader.
- Arnór, 2026-12-16: Airport Direct (AD) is no longer in business. The seeded ad's text is now "Flybus between Keflavík Airport and Reykjavík" and its link searches TourDesk for "flybus" only (the page lists the same Flybus products as before). The local ad record and the saved fixture were updated to match (dataset version `b5243f597bff`).
