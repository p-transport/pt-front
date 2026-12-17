# 01: Plugin fields and the tours endpoint

Status: ready-for-agent

## Parent

`.scratch/tourdesk-tours/spec.md`

## What to build

The plugin holds the TourDesk key, has the new ticket-id and coordinate fields, and serves `GET /pt/v2/tours` for a route or a place as the spec's "Which cards a panel gets" and "The tours endpoint" say, with caching, the failure path and photo copies. The dataset gains `hasTickets` on routes.

## Acceptance criteria

- [ ] Place: latitude, longitude and picked ticket ids fields; route: ticket ids field; region: picked ticket ids field; site-wide picks on the plugin's options. Registered in code like the other fields
- [ ] The key is read only from `PT_TOURDESK_API_KEY`; without it the endpoint answers empty lists and makes no outside call. The key is never logged or returned
- [ ] `?route=` answers the route's tickets (only ids of the right form, only those TourDesk returns, at most 8) and its tours (first and last place's tours merged, no repeats, none of its tickets, at most 12)
- [ ] `?place=` follows the order: picks, then 10, 30 and 60 km rings (skipped without coordinates), then region picks, then site picks
- [ ] Unknown or missing slug answers 404; cards carry only `id, title, vendor, price, duration, url, photo`; a card whose url is not https on `tourdesk.is` is dropped
- [ ] Searches cached for an hour by request; answers cached for an hour and cleared on save of the route, place, region or site picks; on TourDesk failure or an 8-second timeout, 200 with what could be built, cached 5 minutes
- [ ] Photos copied by a background job only, from `cdn.tourdesk.io`, JPEG/PNG/WebP up to 5 MB, scaled to 480 px wide, under `uploads/pt-tours/`, named by id and source hash; a daily job removes copies unused for 30 days; `photo: null` until a copy exists
- [ ] Dataset routes have `hasTickets`; `shared/types/dataset.ts` and `tests/fixtures/dataset.json` are updated; `npm test` and `npm run typecheck` pass
- [ ] Checked against the local WordPress with `curl`: a route with ticket ids, a route without, a place with coordinates, a place without, an unknown slug, the endpoint with the key constant removed; results noted on this ticket
- [ ] `POST /TourBooking` appears nowhere in the code

## Blocked by

None

## Comments
