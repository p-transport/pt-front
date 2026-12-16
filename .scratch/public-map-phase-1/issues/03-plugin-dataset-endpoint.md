# 03: Plugin with `pt/v2/dataset` from today's content

Status: ready-for-agent

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

A developer requests one address on the local WordPress and gets everything the site needs in one consistent response, built from the content that exists today. The plugin's source is in this repo and linked into the Local site. The old `pt/v1` endpoints keep working.

## Acceptance criteria

- [ ] The plugin's source lives in this repo and is linked into the Local site at `~/Local Sites/pt`
- [ ] The plugin registers the `markers`, `routes`, `providers` and `regions` post types and their fields in code, with the existing content intact and editable
- [ ] The `tours` post type and its fields are removed
- [ ] `GET /pt/v2/dataset` returns a version string, places, routes, operators, service types, regions, ads (empty for now) and options, under the glossary's names
- [ ] Every list is a JSON array in every case, including when empty or holding one item
- [ ] A route with no colour of its own carries its operator's colour
- [ ] The response is cached, the cache clears when any of this content is saved, and the version string changes with it
- [ ] The endpoint has a public permission callback and sends cache headers
- [ ] `pt/v1` responses are unchanged
- [ ] A response saved from the local WordPress is stored as a fixture for the tests

## Blocked by

- None (can start immediately)
