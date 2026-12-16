# 13: Ads

Status: ready-for-agent

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

The maintainer creates an ad in WordPress for one place, one region or the whole site. A traveller sees one ad on the map and one in the panel, fitted to what they are looking at, and an ad they close stays closed for their visit.

## Acceptance criteria

- [ ] An ad is a WordPress record with a title, a line of text, a link, an optional image, an optional region, an optional place and an active flag
- [ ] The dataset returns active ads
- [ ] One slot shows on the map and one in the panel, each marked as an ad
- [ ] An ad for the selected place wins over one for its region, which wins over a general one; this rule has a unit test
- [ ] A closed ad stays closed for the browser session
- [ ] With no matching ad, the slot is absent and leaves no gap
- [ ] The hardcoded airport-transfer ad is removed from the code and recreated as a record

## Blocked by

- 03: Plugin with `pt/v2/dataset` from today's content
- 07: Place selection and the panel
