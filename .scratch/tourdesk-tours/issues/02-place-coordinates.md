# 02: Propose place coordinates

Status: done

## Parent

`.scratch/tourdesk-tours/spec.md`

## What to build

An agent proposes a latitude and longitude for every place in the dataset, as the spec's "Proposals and review" says, and writes them to `wordpress/publictransport/data/place-coordinates.json`.

## Acceptance criteria

- [x] Every place slug in `tests/fixtures/dataset.json` has an entry with `lat`, `lng`, `source`, `confidence` and `status: proposed`, or an entry saying why none was found
- [x] Every point lies inside Iceland's bounding box (63.2–66.6 N, 13.4–24.6 W) or the entry explains why not
- [x] Places that share a name, crossroads and farm stops carry a note on how the point was chosen; their confidence is not `high` unless a source names the stop itself
- [x] Nominatim was called at most once a second with a generic user agent, and no personal details were sent
- [x] A short summary on this ticket: counts per confidence, and the places Arnór should look at first

## Blocked by

None

## Comments

Proposed in `wordpress/publictransport/data/place-coordinates.json`: all 160 places have a point, none is null, and all lie inside the bounding box. Confidence: 132 high, 26 medium, 2 low.

Sources: Nominatim (153 queries, at most one a second, user agent `pt-place-lookup/1.0`, nothing personal sent); one Overpass extract of OSM bus stops, ferry terminals, airfields and settlements, plus three small Overpass queries for road junctions; the National Land Survey's IS 50V place names (WFS at gis.lmi.is) to cross-check every name. Where OSM has a stop, ferry terminal or airfield for the place, that is the point. Every route leg was measured against its neighbours: all bus and ferry legs are between 1 and 83 km straight-line, which fits the roads.

Look at these first:

1. `sandvik` (low): no stop named Sandvík anywhere; Litla-Sandvík south-west of Selfoss chosen from the neighbours.
2. `hornstrandir-area` (low): an area; centroid of the reserve. A landing bay may serve better.
3. `bru` (medium): OSM stop "Brú" on the Þórsmörk road, 5 km from the farm Brú; which one the route means.
4. `hjalteyri-crossroads`, `litli-arsskogssandur-crossroads`, `hvammstangavegur-crossroads` (medium): road junctions from OSM, no named stop.
5. `heydalur-crossroads` (medium): OSM stop "Heydalur" at Mjóifjörður, 11 km from Heydalur itself.
6. `adaldalsvegur`, `nordausturvegur` (medium): road names; OSM stops with those names, check where the bus stops.
7. `baula` (medium): the Baulan service station, not the mountain.
8. `jokulsa-a-fjollum` (medium): the Ring Road bridge.
9. `grimsey-v`, `flatey-n`, `reykjanes`, `reykjarfjordur` (medium): shared names, chosen from region and neighbours (Grímsey in Steingrímsfjörður, Flatey á Skjálfanda, Reykjanes in Ísafjarðardjúp, Reykjarfjörður nyrðri).
10. `gjogur` (medium): the airfield, since its only route is a flight.
11. `kjolur`, `sprengisandur` (medium): area centres from the Land Survey.
12. `thorsmork`, `askja-2` (medium): Langidalur hut and the caldera; buses stop nearby.

Glaciers (Vatnajökull, Langjökull, Mýrdalsjökull, Drangajökull, Snæfellsjökull) are medium with their centre as a representative point. `keflavik-international-airport` uses the terminal stop, not the airfield centre.

Commit: 551e335
