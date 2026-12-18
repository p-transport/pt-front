# 08: Route place lists and data cleanup

Status: done

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

The maintainer opens a route in WordPress and sees the places it serves, in order, and can reorder them. The lists are drafted from the order in which each route's segments pass its places, and Arnór reviews them. The dataset carries the lists, and the loose ends in today's data are gone.

## Acceptance criteria

- [x] A route has an ordered place list field in WordPress
- [x] A one-time migration fills each route's list from the places that listed it, ordered by the route's segments
- [x] Arnór has reviewed the drafted order
- [x] A place's routes are derived from the routes' lists, and the old field on the place is no longer edited
- [x] The five references to deleted routes are removed, and the three routes on no place are attached or deleted, each on Arnór's word
- [x] Routes missing mode flags or priority have them
- [x] The dataset returns each route's ordered place slugs, and the saved fixture is refreshed
- [x] The integrity check still reports no faults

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
- Built in `a397bad` and `9d7552a`, merged into `rebuild` at `eda261d`. On the merged branch: `npm test` 57 passing, `npm run typecheck` clean, `npm run generate` passes with one known fault. The local endpoint equals the fixture (version `51d8aed1872f`): 158 places, 77 routes, 34 operators.
- Still open, so the ticket is not done: Arnór's review of the drafted place orders (it happens on `/dev/review`).
- The migration is `wordpress/publictransport/includes/cleanup.php` (option `pt_migration_cleanup`). Proved on production-shaped data: the pre-ticket-03 dump, loaded into a scratch database, came out at the same dataset version, and a second run changed nothing. Deletions are in the trash, not erased.
- Mishap during that proof: the old dump contains `USE local`, so the first scratch import overwrote the working local database. It was restored at once from `~/Local Sites/pt/backups/pt-local-before-ticket08-20261216-223237.sql`, taken minutes earlier, and the migration re-run gave the same dataset version. Checked after the merge: service types, pre-booking values and counts are as expected.
- `pt/v1` before and after: options unchanged; providers and markers lose only the trashed entries; 42 `marker-routes` differ only by the removed, merged and renumbered routes, `oneway` going false on the merged survivors, and `priority` filled on 11 routes. Routes 50, 51 and Látrabjarg do not appear in `pt/v1`.
- One-way pairs: booking links were the same in both directions for TXL, Flybus and TXÞ, so all three were merged. Kept: `reykjavik-landmannalaugar-txl`, `kef-airport-reykjavik`, `txth-reykjavik-thorsmork`. The migration skips a merge on production if the links differ there.
- The one known fault: the Látrabjarg route has no line on the map, as decided.
- Place orders set by hand because the segments could not settle them, for Arnór to check: 91, 56, 57, 58, 59, HB2, Norðurfjörður–Hornvík, SCA and the flights.
- Questions for Arnór: does 57 stop at Sauðárkrókur, and should Akranes leave 57's list now that 50 serves it; where Þórsmörk goes in HB2's list; whether HB1 "Reykjavík–Þórsmörk" should list Þórsmörk; the titles and place lists of the new routes 50 and 51; whether Malarhorn stays now that it has no routes; Dettifoss has no region and five routes have no number.
- Arnór finished the route review on 2026-12-17 (answers in `data/map-review-answers.json`, commit `83ff94d`): 57 routes right, 18 wrong, 1 not sure, 1 unanswered (95, `borgarfjordur-egilsstadir`); 14 of 17 other items wrong. Fixed in `3456838`, `50d5e0e`, `6d88ecc`, `b2f5c15`: Akureyri Airport and Egilsstaðir Airport are new places (migration `includes/route-review.php`) with their own marks on the map, so Egilsstaðir and Fellabær no longer meet at the airport; flights AAG, AAV, AAÞ, ARA, ARE list the airport and ARÍ, ERH list only the airport; 93 and EF run on to Egilsstaðir Airport; Akranes is out of 57's list and Laugar out of 79's; `segment-015` is gone; the "Ársskógssandur" spelling is fixed; the review page's second ring on a place is removed (the public map never had duplicate links). Already right: Flatey/Flatey N, Grímsey/Grímsey V, Reykholt S/V, the Ísafjörður, Höfn and Bíldudalur airports, Vogar and Grindavík crossroads (separate stops on 87 and 88), SCA.
- After the fixes: `npm test` 100 passed, typecheck clean, generate with no new integrity faults, re-import changes nothing, live endpoint equals the fixture (version `3639db39f933`, 160 places). Database dump before the migration: `backups/pt-local-before-review-fixes-20261217-003648.sql`.
- Open with Arnór after the review: what is still wrong on Bláfjöll (number TRB, drawn badge "SKI") and on the two Blue Lagoon routes; whether 91 lists Egilsstaðir Airport; EF's place order; `segment-118` (Akureyri to its airport, no route); 63's arrow (Andreas); 79 against Strætó's data; route 95 unanswered; 57's highlight still curls through Akranes because segments 050 and 106 include that branch; other flights (Húsavík, Vestmannaeyjar, Gjögur and others) have no separate airport place.
- Arnór, 2026-12-17: route 91 lists Egilsstaðir Airport (built in `369d2cf`: 91 starts at the airport, then Egilsstaðir, as drawn); EF's order is Egilsstaðir, Airport, Fellabær; `segment-118` stays drawn with no route; other airports get their own place only where the drawing shows a separate mark. None of Húsavík, Vestmannaeyjar, Gjögur, Grímsey, Vopnafjörður, Þórshöfn or Reykjavík has one, so those flights keep the town. After it: 102 tests pass, typecheck clean, generate with no new faults, re-import unchanged, fixture version `734df40039bc`.
- Not fixed: route 57's highlight still curls through the Akranes branch. Segments 050 and 106 are single paths in the drawing; splitting them in the import needs hard-coded cut points or a rule that would renumber segments across the map. The clean fix is in the drawing.
- Arnór, 2026-12-17: Bláfjöll's number is SKI (built in `302b870`, through the route-review migration); route 95 is right as shown. On the two Blue Lagoon routes he marked wrong he could not say what was wrong ("I don't know"), so they stay as decided earlier: four routes, both operators on both lines. Final checks: 103 tests pass, typecheck clean, generate with no new faults, re-import unchanged, live endpoint equals the fixture (`af6381601056`).
- Closed with these left open, none blocking: 63's one-way arrow (Arnór asks Andreas); 79 against Strætó's own data; 57's highlight through the Akranes branch (fix in the drawing); Látrabjarg has no line (accepted fault).
