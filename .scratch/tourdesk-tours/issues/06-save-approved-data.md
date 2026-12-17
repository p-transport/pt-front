# 06: Save the approved data to WordPress

Status: claimed

## Parent

`.scratch/tourdesk-tours/spec.md`

## What to build

A claimed, idempotent migration writes the approved coordinates, route ticket ids and picks from the two data files to WordPress, as the spec's "Migration" says.

## Acceptance criteria

- [x] Arnór has finished the review on `/dev/tourdesk` (a hand step before this ticket starts)
- [ ] Migration `pt_migration_tourdesk_data` writes approved entries only, fills empty fields only, and lists what it wrote
- [ ] A local database dump is taken first, in `~/Local Sites/pt/backups/`
- [ ] After it runs: the dataset's `hasTickets` matches the approved routes; `pt/v2/tours` answers cards for three approved routes and three places checked with `curl`; the fixture is refreshed

## Blocked by

- 01: Plugin fields and the tours endpoint
- 05: Review page for coordinates, tickets and picks

## Comments
- Arnór, 2026-12-17: "just keep it all". Every proposal approved: 160 place points, all route tickets and picks (330 entries); nothing rejected or corrected.
