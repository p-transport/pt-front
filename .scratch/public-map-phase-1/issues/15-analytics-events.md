# 15: Analytics events

Status: ready-for-agent

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

The site owner sees which places, routes and operators people open, what they search and filter, and which booking links, ads and PDFs they follow. Nothing is sent before consent.

## Acceptance criteria

- [ ] `place_select`, `route_select`, `operator_select`, `search`, `filter`, `booking_click`, `ad_click` and `pdf_open` fire once per action, each with the slug of the item it concerns
- [ ] No event and no analytics script loads before consent, and rejecting consent sends nothing
- [ ] The measurement ID comes from the environment, with no fallback ID in the code
- [ ] `ANALYTICS.md` documents every event and its parameters and nothing that no longer exists

## Blocked by

- 09: Route selection
- 10: Operators
- 11: Mode filter
- 12: Search
- 13: Ads
