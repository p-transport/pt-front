# 03: Plugin with `pt/v2/dataset` from today's content

Status: done

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

A developer requests one address on the local WordPress and gets everything the site needs in one consistent response, built from the content that exists today. The plugin's source is in this repo and linked into the Local site. The old `pt/v1` endpoints keep working.

## Acceptance criteria

- [x] The plugin's source lives in this repo and is linked into the Local site at `~/Local Sites/pt`
- [x] The plugin registers the `markers`, `routes`, `providers` and `regions` post types and their fields in code, with the existing content intact and editable
- [x] The `tours` post type and its fields are removed
- [x] `GET /pt/v2/dataset` returns a version string, places, routes, operators, service types, regions, ads (empty for now) and options, under the glossary's names
- [x] Every list is a JSON array in every case, including when empty or holding one item
- [x] A route with no colour of its own carries its operator's colour
- [x] The response is cached, the cache clears when any of this content is saved, and the version string changes with it
- [x] The endpoint has a public permission callback and sends cache headers
- [x] `pt/v1` responses are unchanged
- [x] A response saved from the local WordPress is stored as a fixture for the tests

## Blocked by

- None (can start immediately)

## Comments

- Done in `32e5007` and `c4e5a0c`, merged into `rebuild`, with a follow-up in `e49468b` (the info link keeps its title; the cached response is tied to the plugin code). Fixture: `tests/fixtures/dataset.json`, version `72b632e4c503`, type-checked against `shared/types/dataset.ts`.
- Plugin folder: `wordpress/publictransport/`, linked into the Local site. The local site answers on `http://localhost:10024`. After moving the link, PHP's opcode cache has to be reset or the site restarted, or it keeps running the old path.
- Local database changes: Custom Post Type UI deactivated and its definitions emptied; the 5 database-stored field groups (38 fields, including Tour Properties) deleted. Dump from before: `~/Local Sites/pt/backups/pt-local-before-ticket03-20261216-174144.sql`.
- Not verified: the wp-admin edit screens in a browser (wp-admin forces https; only http on port 10024 is reachable). Fields were checked through ACF in PHP.
- Provisional until later tickets: `placeSlugs` in slug order and three routes with none (08); `season`, `prebooking` and `position` on service types (10); `ads` always empty (13).
- Data gaps, for ticket 08's cleanup: place `dettifoss` has no region; route `bl-kef-airport-blue-lagoon-ad` points at a deleted operator; five routes have no number.
- For Arnór: the five car-ferry routes come back as mode `ferry`. "Uncategorized" is listed as a service type and covers 6 operators. The ACF options page is still added by the theme, not the plugin.
- Arnór, 16 Dec 2026: a car ferry is different from a ferry. `mode` is now `bus | ferry | carFerry | flight`; a route ticked as both ferry and car ferry is a car ferry. Five routes are car ferries. Fixture version `c2356894c038`.
