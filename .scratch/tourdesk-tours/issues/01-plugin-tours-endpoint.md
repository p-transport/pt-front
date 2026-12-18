# 01: Plugin fields and the tours endpoint

Status: done

## Parent

`.scratch/tourdesk-tours/spec.md`

## What to build

The plugin holds the TourDesk key, has the new ticket-id and coordinate fields, and serves `GET /pt/v2/tours` for a route or a place as the spec's "Which cards a panel gets" and "The tours endpoint" say, with caching, the failure path and photo copies. The dataset gains `hasTickets` on routes.

## Acceptance criteria

- [x] Place: latitude, longitude and picked ticket ids fields; route: ticket ids field; region: picked ticket ids field; site-wide picks on the plugin's options. Registered in code like the other fields
- [x] The key is read only from `PT_TOURDESK_API_KEY`; without it the endpoint answers empty lists and makes no outside call. The key is never logged or returned
- [x] `?route=` answers the route's tickets (only ids of the right form, only those TourDesk returns, at most 8) and its tours (first and last place's tours merged, no repeats, none of its tickets, at most 12)
- [x] `?place=` follows the order: picks, then 10, 30 and 60 km rings (skipped without coordinates), then region picks, then site picks
- [x] Unknown or missing slug answers 404; cards carry only `id, title, vendor, price, duration, url, photo`; a card whose url is not https on `tourdesk.is` is dropped
- [x] Searches cached for an hour by request; answers cached for an hour and cleared on save of the route, place, region or site picks; on TourDesk failure or an 8-second timeout, 200 with what could be built, cached 5 minutes
- [x] Photos copied by a background job only, from `cdn.tourdesk.io`, JPEG/PNG/WebP up to 5 MB, scaled to 480 px wide, under `uploads/pt-tours/`, named by id and source hash; a daily job removes copies unused for 30 days; `photo: null` until a copy exists
- [x] Dataset routes have `hasTickets`; `shared/types/dataset.ts` and `tests/fixtures/dataset.json` are updated; `npm test` and `npm run typecheck` pass
- [x] Checked against the local WordPress with `curl`: a route with ticket ids, a route without, a place with coordinates, a place without, an unknown slug, the endpoint with the key constant removed; results noted on this ticket
- [x] `POST /TourBooking` appears nowhere in the code

## Blocked by

None

## Comments

Built in `wordpress/publictransport/includes/tours.php` (commit 318e485). Fields: place `latitude`, `longitude`, `tour_picks`; route `ticket_ids`; region `tour_picks`; options `site_tour_picks` (all registered in code, groups titled "TourDesk"). Saves of places, routes, regions or the site picks (options page or `options_site_tour_picks` written directly) move a generation number that is part of every answer's cache key. After one failed TourDesk call a request makes no more, so an outage costs one 8-second timeout. Photo copies are JPEG, `{id}-{12-char md5 of source}.jpg`; "used" is the file's mtime, touched when an answer is built. TourDesk's thumbnails are 408 px wide, so copies are scaled down only, never up.

curl against http://localhost:10024, 2026-12-17, with temporary test values set through a temp PHP file and removed afterwards (all test fields empty again, `hasTickets` false everywhere):

- `?route=myvatn-herdubreidarlindir-askja` with `ticket_ids` "25007-1, bogus, 15501\n99999999-1": 200, tickets `[25007-1]` (bad forms ignored, unknown id not returned), 11 tours from Mývatn (with coordinates), 25007-1 not repeated among them; askja-2 (no coordinates) added none. Dataset showed `hasTickets: true` for it only.
- `?route=reykjavik-skogar` (no ids, ends without coordinates): 200, `{"tickets":[],"tours":[]}`.
- `?place=myvatn` (65.6039, -16.9961): 200, 12 tours from the 10 km ring.
- `?place=askja-2` (no coordinates, no picks): 200, empty; with site picks "15501-1" set: tours `[15501-1]`, the cached answer cleared by the option write.
- `?place=nope`, `?route=nope`, no parameter: 404 `pt_tours_not_found`.
- Key off (temporary change in `pt_tourdesk_key()`, reverted): route and place 200 `{"tickets":[],"tours":[]}`, unknown slug still 404.
- TourDesk unreachable (temporary URL to an unroutable address, reverted): route 200 empty after one 8.35 s timeout, answer cached 300 s.
- Photo job via wp-cron: 13 copies written to `uploads/pt-tours/`, served as image/jpeg; the next answer had a `photo` on all 12 cards. Daily job run by hand removed the one copy aged past 30 days.
- Card shape: `{"id":"25007-1","title":"Askja Classic","vendor":"Mývatn Tours","price":"34.900 ISK","duration":"12 hours","url":"https://publictransport.tourdesk.is/Tour/Item/25007/1/askja-classic","photo":null}`. Headers: `Cache-Control: public, max-age=60` and WordPress's REST CORS headers, as the dataset.
- `grep -r TourBooking wordpress/` finds nothing. `npm test` 103 passed; `npm run typecheck` exit 0.
