# 04: Ticket and tour cards in the panels

Status: done

## Parent

`.scratch/tourdesk-tours/spec.md`

## What to build

The route and place panels show ticket and tour cards from the tours endpoint, as the spec's "Site" and "Interface decisions" say, with the loading and failure states and the `ticket_click` event.

## Acceptance criteria

- [x] `shared/utils/tour-cards.ts` has `isToursAnswer` and `panelCards(answer, random)` with unit tests written first: shape check, URL rule, shuffle with a given random source, no repeats, caps of 4 and 3
- [x] `useTours` fetches once per slug per visit, 10-second timeout, from `apiBaseUrl` only
- [x] Route panel: Tickets section under the booking line when `hasTickets`, with placeholders while loading; "Book now" on `tourdesk.is` becomes "See all on TourDesk" when tickets show; tours near the first and last place under the place list
- [x] Place panel: "Tours around {place}" under the route list, today's tours link as "See all on TourDesk"; also on a place with no routes
- [x] Each card is one link, opens in a new tab, named by title, seller and price; photo decorative and reserved at 4:3; title never cut; no layout shift when photos load
- [x] On failure or an empty answer the section is absent, today's links remain, nothing is shown as an error
- [x] `ticket_click` with `id`, `slug`, `kind`, `context`; `ANALYTICS.md` updated
- [x] Checked in the browser at 320 px and 1290 px against the local WordPress (with ticket 01's endpoint and a route given ticket ids by hand), and by keyboard
- [x] `npm test`, `npm run typecheck` and `npm run generate` pass

## Blocked by

- 01: Plugin fields and the tours endpoint

## Comments

Done in d3adefe on `td-04-cards`.

- Tests first at the agreed seam: `tests/tour-cards.test.ts` (8 tests, each run red before its code): shape check, URL rule (https on `tourdesk.is` or a subdomain; `http:`, look-alike hosts and `user@` tricks dropped), shuffle with a fixed random source (worked by hand), no repeats (and no ticket again among the tours), caps of 4 and 3, empty answer. The route panel's existing selection test gained `hasTickets: false`, the new field on the route panel.
- Local data: route `myvatn-herdubreidarlindir-askja` `ticket_ids` = `25007-1`, Mývatn and Akureyri coordinates, set with a temporary PHP file (deleted at once) and reset to empty the same way at the end; the dataset again has no route with `hasTickets`, and the route's tours answer is empty.
- Browser, dev server on 3001 against `localhost:10024`, at 1290 px: route panel shows "Tickets" with Askja Classic and "See all on TourDesk" in place of "Book now", then "Tours near Mývatn and Askja" with 3 tours; place panel for Mývatn shows "Tours around Mývatn" with 3 tours and "See all on TourDesk" in place of "Find tours around". Order changes on reload. Each card's accessible name read "Askja Classic, Mývatn Tours, 34.900 ISK · 12 hours (opens in a new tab)"; `target=_blank`. No hydration warnings.
- Photo: a 480×200 image swapped in left the card at 90 px and the photo at 96×72. The local endpoint's photo addresses are on `wp.publictransport.local`, which does not resolve here, so a photo that fails to load is hidden and the neutral block shows.
- Failure: with fetch to `pt/v2/tours` made to fail, the route panel kept "Book now" with no Tickets section and Akureyri kept "Find tours around Akureyri"; no error text. Generated HTML of the route has today's "Book now" and the placeholders, no cards.
- 320 px (same-origin iframe): cards 288 px wide as rows, photo on the left, titles wrapped, no sideways scroll.
- Keyboard: Tab moves card to card with the 2 px focus ring.
- `npm test` 111 passed, `npm run typecheck` clean, `NUXT_PUBLIC_API_BASE_URL=http://localhost:10024/wp-json npm run generate` exit 0.
- Decided here: cards use `rel="noopener sponsored"` (commission links); "See all on TourDesk" sends `booking_click` with the route's or place's slug (ANALYTICS.md says so); cards are picked once per slug per visit, so going back shows the same order; the Tickets heading shows with 2 placeholders from the server render until the answer, and drops on failure; "Tours near X" when a route's first and last place are the same.

