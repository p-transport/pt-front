# 10: Operators

Status: ready-for-agent

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

A traveller opens Operators and sees every operator grouped by service type, each group saying when it runs and whether to book ahead. Opening an operator shows its description, phone, website and routes, with all its lines highlighted on the map.

## Acceptance criteria

- [ ] Each service type has a season text, a pre-booking flag and a position in WordPress, and the dataset returns them
- [ ] `/operators` lists operators grouped by service type in the set order, each group headed by its name, season and pre-booking line
- [ ] Each operator row shows its line colour and its number of routes
- [ ] `/operator/{slug}` shows the description, phone, website, logo when one exists, and the operator's routes
- [ ] All the operator's segments are highlighted and the rest dims
- [ ] An operator with no routes shows its details and "No routes listed."
- [ ] The operator page links back to the operator list
- [ ] The operator's name in a place or route panel links to its page
- [ ] Arnór has decided, for each zero-route entry in the operator list, whether it becomes a route, stays an operator or is deleted, and the data reflects it
- [ ] Selection logic is tested for: an operator and an operator with no routes

## Blocked by

- 07: Place selection and the panel
