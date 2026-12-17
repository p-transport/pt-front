# 07: Checks and docs

Status: claimed

## Parent

`.scratch/tourdesk-tours/spec.md`

## What to build

The cards are checked by hand the way travellers will use them, and the docs describe the new parts.

## Acceptance criteria

- [x] The ten routes that link to TourDesk today checked against TourDesk's own pages: each card opens the right ticket
- [x] Route and place panels checked at 320, 390, 840 and 1290 px, by keyboard, at simulated 200% zoom, with TourDesk unreachable (key removed) and with photos not yet copied
- [x] `CLAUDE.md`, `CONTEXT.md` (ticket, tour, pick) and `docs/agents/commands.md` updated; the plan marked built
- [x] Phase 1 ticket 18 notes that production needs `PT_TOURDESK_API_KEY` in `wp-config.php`, the migration and the photo folder
- [ ] Code review and interface review run; findings fixed or listed

## Blocked by

- 04: Ticket and tour cards in the panels
- 06: Save the approved data to WordPress

## Comments

- Hand checks, 2026-12-17, Chrome, dev server on 3000 against `localhost:10024` with the approved data (criteria 1–2; reviews are run by the lead):
  - **Ticket links:** all 14 cards on the four routes with tickets (`kef-airport-reykjavik` 4, `stykkisholmur-flatey-brjanslaekur` 6, `reykjavik-blue-lagoon-2` 3, `myvatn-herdubreidarlindir-askja` 1) open the ticket of the same title on publictransport.tourdesk.is. Read-only; no booking started.
  - **The other six routes that link to TourDesk** show no cards and keep "Book now", and those links fail on TourDesk's own pages too: `bolungarvik-hornstrandir` (vendor 11201), `hb1-reykjavik-thorsmork`, `reykjavik-skogar` and `iceland-on-your-own-hiking-pass` (vendor 10542) list 0 tours; `kef-airport-blue-lagoon-2` (ticket 3190) redirects to `/Tour?notfound=True`; `husavik-flatey-skjalfandi` lists Gentle Giants' three whale tours, none of them the route.
  - **Widths:** route panels of the four, `husavik-flatey-skjalfandi`, and places `reykjavik`, `akureyri`, `vik`, `hornstrandir-area` at 320, 390, 840 and 1290 px (same-origin iframes; Vík at 1290 not measured, the 1280 window shown instead). No sideways scroll anywhere; cards 288, 358 and 367 px wide, rows with the photo on the left, titles wrapped.
  - **Keyboard:** Tab goes Close, operator, each card, "See all on TourDesk", the place list, with the 2 px ring on each; cards have `target=_blank`.
  - **200 % (640×380 iframe):** cards 606 px, no sideways scroll. The bottom sheet first shows about 140 px of the panel at that height, which is the sheet's existing behaviour, not the cards'.
  - **Failure:** with `fetch` for `pt/v2/tours` made to reject in the page, the route kept "Book now" with no Tickets section and Akureyri kept "Find tours around Akureyri"; no error shown.
  - **Photos:** the local answer's photo addresses are on `wp.publictransport.local`, which does not resolve here, so every card shows the neutral block. Not changed.
  - `npm test` 111 passed, `npm run typecheck` clean, `NUXT_PUBLIC_API_BASE_URL=http://localhost:10024/wp-json npm run generate` exit 0 (554 routes, no `dev/`); the generated route page has "Book now" and the placeholders, no cards.
- Fixed here: docs only. `CLAUDE.md` (section "TourDesk tickets and tours"), `CONTEXT.md` (ticket, tour, pick), `docs/agents/commands.md` (section "TourDesk"), `TOURDESK_API_KEY` in `.env.example`, the plan marked built, and the production needs commented on phase 1 ticket 18. No code fault found.
- Follow-ups:
  1. **Dead TourDesk booking links** (content, Arnór): the six routes above point travellers at empty or wrong TourDesk pages. Replace each with the operator's own booking page, or remove it.
  2. **"See all on TourDesk" that is one ticket** (design question): on `reykjavik-blue-lagoon-2` and `myvatn-herdubreidarlindir-askja` the booking link is a single ticket's page, so "See all" opens one of the cards again. Point it at a seller or search page, or hide it when it equals a card's address.
  3. **Stykkishólmur's "See all"** (vendor 181, "stykkishólmur") lists 4 of the route's 6 tickets.
  4. **TourDesk's text as given** (design question): titles keep TourDesk's capitals ("CLASSIC KAYAKING ADVENTURE") and hyphens ("Stykkishólmur - Flatey"); the seller can differ from the route's operator (Seatours' route sold as "Ferjuleiðir Baldur Breiðafirði", Flybus as "Icelandic Mountain Guides by Icelandia"). The spec passes them on unchanged.
  5. **Local photo host:** the Local site's URL `wp.publictransport.local` does not resolve on this machine; photos can only be seen once it does, or on production.
