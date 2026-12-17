# 04: Ticket and tour cards in the panels

Status: ready-for-agent

## Parent

`.scratch/tourdesk-tours/spec.md`

## What to build

The route and place panels show ticket and tour cards from the tours endpoint, as the spec's "Site" and "Interface decisions" say, with the loading and failure states and the `ticket_click` event.

## Acceptance criteria

- [ ] `shared/utils/tour-cards.ts` has `isToursAnswer` and `panelCards(answer, random)` with unit tests written first: shape check, URL rule, shuffle with a given random source, no repeats, caps of 4 and 3
- [ ] `useTours` fetches once per slug per visit, 10-second timeout, from `apiBaseUrl` only
- [ ] Route panel: Tickets section under the booking line when `hasTickets`, with placeholders while loading; "Book now" on `tourdesk.is` becomes "See all on TourDesk" when tickets show; tours near the first and last place under the place list
- [ ] Place panel: "Tours around {place}" under the route list, today's tours link as "See all on TourDesk"; also on a place with no routes
- [ ] Each card is one link, opens in a new tab, named by title, seller and price; photo decorative and reserved at 4:3; title never cut; no layout shift when photos load
- [ ] On failure or an empty answer the section is absent, today's links remain, nothing is shown as an error
- [ ] `ticket_click` with `id`, `slug`, `kind`, `context`; `ANALYTICS.md` updated
- [ ] Checked in the browser at 320 px and 1290 px against the local WordPress (with ticket 01's endpoint and a route given ticket ids by hand), and by keyboard
- [ ] `npm test`, `npm run typecheck` and `npm run generate` pass

## Blocked by

- 01: Plugin fields and the tours endpoint

## Comments
