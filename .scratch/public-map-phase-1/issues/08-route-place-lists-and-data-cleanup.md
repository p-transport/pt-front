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
- Arnór, 16 Dec 2026, further decisions for the cleanup. All of it goes in the migration so production gets it too.
  - Places: Hvammstangi stays as a place with no routes. Þóroddsstaðir, Þrastalundur and Skeiða- og Þjórsárdalsvegur are no longer stops: remove them from WordPress and from routes 72 and 73.
  - Routes: route 61 does not run; there is no Drangsnes–Grímsey V ferry; the Blue Lagoon "(AD)" route has no operator any more. Delete all three (with route 83, decided earlier).
  - Glacier names and Papey are on the map to help travellers see where they are; they are not places. Hofsjökull and Papey stay as labels on the map without a place in WordPress, and the integrity check must not count an orientation label as a fault. The glaciers that are places in WordPress today (Langjökull, Mýrdalsjökull, Vatnajökull, Drangajökull) are the same kind of label; ask Arnór before removing those places.
  - Duplicate routes are merged into one: SCA and HÞS (keep SCA); TXL in both directions (one two-way route); the two TXÞ entries (keep Reykjavík–Þórsmörk–Reykjavík); Flybus in both directions (one two-way route). Arnór: "We just wanted to make sure people can book one direction." Check each pair's booking link before merging; if the two directions have different booking links, stop and ask Arnór how a merged route should offer them.
  - The four Blue Lagoon routes stay: two operators run each stretch, and a BL line lists both.
  - Operators with no routes: delete Grímsey - Dalvík, Hrísey - Dalvík, Ísafjörður - Hólmavík, Patreksfjörður - Ísafjörður, Patreksfjörður - Bíldudalur and Patreksfjörður - Bíldudalur airport. Brjánslækur - Patreksfjörður - Látrabjarg becomes a bus route under Westfjords Adventures (no line on the map). Akranesstrætó stays, with no routes.
