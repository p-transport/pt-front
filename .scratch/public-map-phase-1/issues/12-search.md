# 12: Search

Status: ready-for-agent

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

A traveller types a name into the search field and picks a place or an operator from the matches. The map glides to a place; an operator opens its page.

## Acceptance criteria

- [ ] Search matches places and operators as the traveller types
- [ ] Matching ignores case and accents and treats þ, ð and æ as th, d and ae, so "Hofn" finds Höfn; this has unit tests
- [ ] Picking a place selects it and moves the map to it; picking an operator opens its page
- [ ] The match list is usable by keyboard and announced to screen readers
- [ ] No match shows "No places or operators match '{query}'."
- [ ] The search input is at least 16px on phones

## Blocked by

- 07: Place selection and the panel
- 10: Operators
