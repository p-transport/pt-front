# 03: Propose route tickets and picked tours

Status: done

## Parent

`.scratch/tourdesk-tours/spec.md`

## What to build

An agent searches TourDesk read-only and proposes each route's ticket ids and the picked tours for places, regions and the site, as the spec's "Proposals and review" says, in `wordpress/publictransport/data/tourdesk-picks.json`.

## Acceptance criteria

- [x] Every route that links to TourDesk today, and every route whose operator sells on TourDesk, has proposed ticket ids or is listed as "no tickets found" with what was searched
- [x] Each proposed id was confirmed by a `TourSearch` with `activityIds` and carries one line of reasoning and `status: proposed`
- [x] Picks proposed for the places and regions where travellers most need them (at least the larger towns, the airports and the regions), and up to 6 site-wide; no list longer than 6
- [x] Only read-only calls were made; `TourBooking` was never called; the key was never printed or written to a file other than `.env`
- [x] A short summary on this ticket: routes with tickets, routes without, and the proposals that are least sure

## Blocked by

None

## Comments

Proposals are in `wordpress/publictransport/data/tourdesk-picks.json`, every id confirmed by `TourSearch` with `activityIds` on 2026-12-17. Only `TourSearch`, `GET Tour/{id}/en`, `GET Vendor` and `GET Region` were called.

- **Routes with tickets (4):** `kef-airport-reykjavik` (the four Flybus tickets, sold under "Icelandic Mountain Guides by Icelandia"), `stykkisholmur-flatey-brjanslaekur` (all six Baldur tickets, whole route and each leg both ways), `reykjavik-blue-lagoon-2` (1353-1, today's link, plus the two one-way Reykjavik Excursions transfers), `myvatn-herdubreidarlindir-askja` (25007-1 Askja Classic: today's id still works as `25007-1`).
- **Routes without (14), each with what was searched:** `husavik-flatey-skjalfandi`, `bolungarvik-hornstrandir`, `hb1-reykjavik-thorsmork`, `reykjavik-skogar`, `iceland-on-your-own-hiking-pass`, `kef-airport-blue-lagoon-2` (3190 is gone), `kef-airport-blue-lagoon`, `reykjavik-blue-lagoon`, `reykjavik-videy`, `isafjordur-hornstrandir`, `sca-hvolsvollur-thorsmork-skogar`, `brjanslaekur-patreksfjordur-latrabjarg`, `txth-reykjavik-thorsmork`, `reykjavik-landmannalaugar-txl`. Other sellers' Þórsmörk and Landmannalaugar buses (Nordur Travel 380191-1, 369604-1) were left out as not the route's operator.
- **Picks:** 31 places (the eleven towns, the Keflavík, Akureyri, Ísafjörður and Egilsstaðir airports, and other stops with tours), all 8 regions, and 6 site-wide bestsellers; no list over 6.
- **Least sure:** `reykjavik-blue-lagoon-2`'s 1353-1 is sold as Icelandia, not Reykjavik Excursions, and duplicates round trip 124-37; Höfn has only two thin picks (the glacier tours meet at Smyrlabjörg, 45 km away, so were left out); Keflavík airport's two picks are at the Blue Lagoon and Grindavík, not the airport; Stykkishólmur's picks are the Flatey ferry and two Grundarfjörður tours; the domestic airports reuse their town's picks; several Ísafjörður, Seyðisfjörður and Grundarfjörður tours are cruise-port shore excursions.
- **Commit:** 85c1158
