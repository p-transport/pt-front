# 08: Route place lists and data cleanup

Status: ready-for-agent

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

The maintainer opens a route in WordPress and sees the places it serves, in order, and can reorder them. The lists are drafted from the order in which each route's segments pass its places, and Arnór reviews them. The dataset carries the lists, and the loose ends in today's data are gone.

## Acceptance criteria

- [ ] A route has an ordered place list field in WordPress
- [ ] A one-time migration fills each route's list from the places that listed it, ordered by the route's segments
- [ ] Arnór has reviewed the drafted order
- [ ] A place's routes are derived from the routes' lists, and the old field on the place is no longer edited
- [ ] The five references to deleted routes are removed, and the three routes on no place are attached or deleted, each on Arnór's word
- [ ] Routes missing mode flags or priority have them
- [ ] The dataset returns each route's ordered place slugs, and the saved fixture is refreshed
- [ ] The integrity check still reports no faults

## Blocked by

- 03: Plugin with `pt/v2/dataset` from today's content
- 06: Tag segments and places

## Comments

- Arnór, 16 Dec 2026, decisions for the cleanup (from ticket 06's findings):
  - The June drawing's Strætó numbering is current and WordPress is behind. Renumber Reykjavík–Höfn from 51 to 52 and Reykjavík–Landeyjahöfn from 52 to 53. Add route 50 (Reykjavík–Akranes–Borgarnes) and route 51 (Reykjavík–Selfoss), and assign the five unassigned 50 and 51 badges and their segments to them.
  - Delete route 61 Ísafjörður–Hólmavík, route 83 Hvammstangi–Hvammstangavegur and the Drangsnes–Grímsey ferry. Their entries leave `data/known-integrity-faults.json`.
  - Still open from ticket 06's known faults: `bl-kef-airport-blue-lagoon-ad` (deleted operator); the stops `skeida-og-thjorsardalsvegur`, `thoroddsstadir` and `thrastalundur`, which the drawing does not show; the labels Hofsjökull and Papey, which have no place in WordPress.
  - The changes go in the migration so production gets them too.
