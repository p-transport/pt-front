# 06: Save the approved data to WordPress

Status: done

## Parent

`.scratch/tourdesk-tours/spec.md`

## What to build

A claimed, idempotent migration writes the approved coordinates, route ticket ids and picks from the two data files to WordPress, as the spec's "Migration" says.

## Acceptance criteria

- [x] Arnór has finished the review on `/dev/tourdesk` (a hand step before this ticket starts)
- [x] Migration `pt_migration_tourdesk_data` writes approved entries only, fills empty fields only, and lists what it wrote
- [x] A local database dump is taken first, in `~/Local Sites/pt/backups/`
- [x] After it runs: the dataset's `hasTickets` matches the approved routes; `pt/v2/tours` answers cards for three approved routes and three places checked with `curl`; the fixture is refreshed

## Blocked by

- 01: Plugin fields and the tours endpoint
- 05: Review page for coordinates, tickets and picks

## Comments
- Arnór, 2026-12-17: "just keep it all". Every proposal approved: 160 place points, all route tickets and picks (330 entries); nothing rejected or corrected.
- Done 2026-12-17. Migration `pt_migration_tourdesk_data` in `wordpress/publictransport/includes/tourdesk-data.php` (init, priority 24, after the route review). It wrote 361 fields, listed in the option `pt_tourdesk_data_written` and summed in the PHP error log: latitude and longitude for 160 places, `ticket_ids` for 4 routes, `tour_picks` for 28 places and 8 regions, and the site's picks. Id lists are one id per line.
- Before it ran, the hand-set test values (route `kef-airport-reykjavik` tickets, place `akureyri` coordinates) were emptied so the approved values went in.
- Database dump from before: `~/Local Sites/pt/backups/pt-local-before-tourdesk-data-20261217-013443.sql`.
- Dataset: `hasTickets` is true for exactly the four routes with approved tickets: `kef-airport-reykjavik`, `stykkisholmur-flatey-brjanslaekur`, `reykjavik-blue-lagoon-2`, `myvatn-herdubreidarlindir-askja`. Version `638c40fe5514`; the fixture is refreshed.
- `curl pt/v2/tours` after wp-cron copied the photos (69 copies): route `kef-airport-reykjavik` 4 tickets, 8 tours; `stykkisholmur-flatey-brjanslaekur` 6 tickets, 2 tours; `reykjavik-blue-lagoon-2` 3 tickets, 7 tours; place `reykjavik`, `akureyri` and `vik` 6 tours each; every card has a photo.
- Local's cron loopback does not run here (each page load takes the cron lock), so the photo job was run by calling `wp-cron.php?doing_wp_cron={lock}` three times, one batch of 20 each.
- `npm test` 111 passed, `npm run typecheck` clean.
- Commit: 8e691c8.
