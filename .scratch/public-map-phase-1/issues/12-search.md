# 12: Search

Status: done

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

A traveller types a name into the search field and picks a place or an operator from the matches. The map glides to a place; an operator opens its page.

## Acceptance criteria

- [x] Search matches places and operators as the traveller types
- [x] Matching ignores case and accents and treats þ, ð and æ as th, d and ae, so "Hofn" finds Höfn; this has unit tests
- [x] Picking a place selects it and moves the map to it; picking an operator opens its page
- [x] The match list is usable by keyboard and announced to screen readers
- [x] No match shows "No places or operators match '{query}'."
- [x] The search input is at least 16px on phones

## Blocked by

- 07: Place selection and the panel
- 10: Operators

## Comments

- Started while ticket 10 was still open in the tracker: 10's code was merged, and only its data change (carried out by ticket 08) was outstanding.
- Done in `3f55dac`, merged into `rebuild` at `851e0a3`. On the merged branch: `npm test` 56 passing, `npm run typecheck` clean, `npm run generate` passes. Seen in Chrome at 550px wide: typing "Hofn" lists Höfn, Höfn Airport, Landeyjahöfn, Raufarhöfn, Þorlákshöfn and Þórshöfn, each marked Place.
- Matching: `shared/utils/search.ts`. Ranking: the whole name, then names that start with the query, then names with a word that starts with it, then names that contain it; places before operators within a rank, then A to Z; at most 7 matches. The field is `app/components/SiteSearch.vue`, a WAI-ARIA combobox.
- Not tested for real, for the hand checks on ticket 17: a screen reader; the on-screen keyboard and focus zoom on a real phone; picking by touch.
