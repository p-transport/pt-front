# 03: Propose route tickets and picked tours

Status: ready-for-agent

## Parent

`.scratch/tourdesk-tours/spec.md`

## What to build

An agent searches TourDesk read-only and proposes each route's ticket ids and the picked tours for places, regions and the site, as the spec's "Proposals and review" says, in `wordpress/publictransport/data/tourdesk-picks.json`.

## Acceptance criteria

- [ ] Every route that links to TourDesk today, and every route whose operator sells on TourDesk, has proposed ticket ids or is listed as "no tickets found" with what was searched
- [ ] Each proposed id was confirmed by a `TourSearch` with `activityIds` and carries one line of reasoning and `status: proposed`
- [ ] Picks proposed for the places and regions where travellers most need them (at least the larger towns, the airports and the regions), and up to 6 site-wide; no list longer than 6
- [ ] Only read-only calls were made; `TourBooking` was never called; the key was never printed or written to a file other than `.env`
- [ ] A short summary on this ticket: routes with tickets, routes without, and the proposals that are least sure

## Blocked by

None

## Comments
