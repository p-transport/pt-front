# 06: Tag segments and places

Status: done

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

Arnór opens a development-only tagging page, sees the draft map, and reviews which routes run on each segment and which place each label is. Claude has drafted the assignments from badges and line colours. The result is a map document that passes the integrity check against the real dataset, and a build that fails when a link breaks.

## Acceptance criteria

- [x] The tagging page lets a person assign routes to a segment, confirm or correct a place match, and attach badges and symbols to routes, and it writes the map document
- [x] The tagging page is absent from the production build
- [x] Every segment has a drafted route assignment before review
- [x] Arnór has reviewed the assignments
- [x] The integrity check runs over the real map document and the saved dataset in the test suite and reports no faults, or each remaining fault is listed on this ticket with the reason
- [x] The integrity check runs in the build and fails it, naming each fault

## Blocked by

- 01: Test runner, dataset types and the integrity check
- 03: Plugin with `pt/v2/dataset` from today's content
- 04: Import the drawing into a draft map document

## Comments

- Built in `7f4da40`, `1b48269`, `b730375` and `f30a226`, merged into `rebuild`. Not finished: a follow-up is fixing one typecheck error and moving the tagging page onto the shared map renderer, and Arnór's review of the assignments is outstanding.
- Open the page with `TMPDIR=/tmp npm run dev`, then `/dev/tagging`. (`nuxt dev` fails without `TMPDIR=/tmp`: the default temp path is too long for a unix socket.)
- Known faults are listed with reasons in `data/known-integrity-faults.json` (10). The tests and the build fail on a new fault and on a listed fault that no longer occurs.
- The 14 stub segments are kept and carry the routes of the dashed line they end. `segment-015` (an invisible white line at Geysir) and `segment-118` (a brown line from Akureyri to its airport) have no routes on purpose.
- Re-import keeps the tagging: routes, place matches and mark splits carry over by geometry or position.
- Arnór, 16 Dec 2026: the drawing's route numbers are current (50, 51, 52, 53); routes 61, 83 and Drangsnes–Grímsey are deleted. Both are carried out in ticket 08.
- Arnór, 16 Dec 2026, on the tagging page: "I don't know how to review this." It lists segments by id, which is an editing tool, not a review. Added `/dev/review` (`c6bd7b7`, merged at `8e7d9e6`): one route at a time with its run on the map, the places it is listed at and the drafter's note, and three answers (Looks right, Something is wrong, Not sure), then 22 other items (place labels, badges with no route, the two segments with no route). Answers are saved to `data/map-review-answers.json`, keyed by route slug. The review happens after ticket 08's cleanup, so he is not asked about routes that are being deleted, merged or renumbered.
- The tagging page follow-up (`cbbf3ba`): it draws through the shared renderer, and the typecheck is clean.
- Arnór finished the route review on 2026-12-17 (answers in `data/map-review-answers.json`, commit `83ff94d`): 57 routes right, 18 wrong, 1 not sure, 1 unanswered (95, `borgarfjordur-egilsstadir`); 14 of 17 other items wrong. Fixed in `3456838`, `50d5e0e`, `6d88ecc`, `b2f5c15`: Akureyri Airport and Egilsstaðir Airport are new places (migration `includes/route-review.php`) with their own marks on the map, so Egilsstaðir and Fellabær no longer meet at the airport; flights AAG, AAV, AAÞ, ARA, ARE list the airport and ARÍ, ERH list only the airport; 93 and EF run on to Egilsstaðir Airport; Akranes is out of 57's list and Laugar out of 79's; `segment-015` is gone; the "Ársskógssandur" spelling is fixed; the review page's second ring on a place is removed (the public map never had duplicate links). Already right: Flatey/Flatey N, Grímsey/Grímsey V, Reykholt S/V, the Ísafjörður, Höfn and Bíldudalur airports, Vogar and Grindavík crossroads (separate stops on 87 and 88), SCA.
- After the fixes: `npm test` 100 passed, typecheck clean, generate with no new integrity faults, re-import changes nothing, live endpoint equals the fixture (version `3639db39f933`, 160 places). Database dump before the migration: `backups/pt-local-before-review-fixes-20261217-003648.sql`.
- Open with Arnór after the review: what is still wrong on Bláfjöll (number TRB, drawn badge "SKI") and on the two Blue Lagoon routes; whether 91 lists Egilsstaðir Airport; EF's place order; `segment-118` (Akureyri to its airport, no route); 63's arrow (Andreas); 79 against Strætó's data; route 95 unanswered; 57's highlight still curls through Akranes because segments 050 and 106 include that branch; other flights (Húsavík, Vestmannaeyjar, Gjögur and others) have no separate airport place.
- Arnór, 2026-12-17: route 91 lists Egilsstaðir Airport (built in `369d2cf`: 91 starts at the airport, then Egilsstaðir, as drawn); EF's order is Egilsstaðir, Airport, Fellabær; `segment-118` stays drawn with no route; other airports get their own place only where the drawing shows a separate mark. None of Húsavík, Vestmannaeyjar, Gjögur, Grímsey, Vopnafjörður, Þórshöfn or Reykjavík has one, so those flights keep the town. After it: 102 tests pass, typecheck clean, generate with no new faults, re-import unchanged, fixture version `734df40039bc`.
- Not fixed: route 57's highlight still curls through the Akranes branch. Segments 050 and 106 are single paths in the drawing; splitting them in the import needs hard-coded cut points or a rule that would renumber segments across the map. The clean fix is in the drawing.
- Arnór, 2026-12-17: Bláfjöll's number is SKI (built in `302b870`, through the route-review migration); route 95 is right as shown. On the two Blue Lagoon routes he marked wrong he could not say what was wrong ("I don't know"), so they stay as decided earlier: four routes, both operators on both lines. Final checks: 103 tests pass, typecheck clean, generate with no new faults, re-import unchanged, live endpoint equals the fixture (`af6381601056`).
- Closed with these left open, none blocking: 63's one-way arrow (Arnór asks Andreas); 79 against Strætó's own data; 57's highlight through the Akranes branch (fix in the drawing); Látrabjarg has no line (accepted fault).
