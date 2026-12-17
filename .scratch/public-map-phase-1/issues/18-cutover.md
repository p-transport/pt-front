# 18: Cutover

Status: ready-for-agent

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

The new site replaces the old one at www.publictransport.is with no gap. The old endpoints keep answering until the new site is confirmed live.

## Acceptance criteria

- [ ] The open question in the spec, how the plugin reaches production WordPress, is answered by Arnór and recorded on this ticket
- [ ] The plugin runs on production beside PT Endpoints and PT Markers, and `pt/v1` and `pt/v2` both answer
- [ ] Production content has the migrated route place lists, service type fields and ads
- [ ] The new site is deployed and its home page, a place, a route and an operator page load from production data
- [ ] PT Endpoints and PT Markers are deactivated after the new site is confirmed live, with their data left in the database
- [ ] Arnór has confirmed the launch

## Blocked by

- 17: Launch checks and docs

## Comments

- Content changes made on the local WordPress that production needs too (Arnór, 16 Dec 2026): create the service type "Scheduled Tourist Buses" and move Highland bus, TREX, Southcoast Adventure and Mývatn Tours into it; move Teitur to "Scheduled Public Buses"; remove TourDesk from the operators.
- TourDesk tickets and tours (branch `tourdesk`, `.scratch/tourdesk-tours/`), 17 Dec 2026. Production WordPress needs:
  - the constant `PT_TOURDESK_API_KEY` in `wp-config.php` (never in the database or the repo); without it the cards stay empty and the site keeps today's links;
  - the plugin's migrations to run, including `pt_migration_tourdesk_data`, which writes the approved coordinates, route tickets and picks into empty fields and lists what it wrote in the option `pt_tourdesk_data_written`;
  - a writable `wp-content/uploads/pt-tours/` for the photo copies;
  - working WP-cron, which copies the photos and deletes old copies. Locally the loopback cron does not fire (ticket 06 ran `wp-cron.php` by hand). Give production a real system cron that requests `wp-cron.php` every few minutes, with `DISABLE_WP_CRON` set, or confirm that the loopback runs there. Until it runs, cards show without photos.
