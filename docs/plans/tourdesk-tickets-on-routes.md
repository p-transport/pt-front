# TourDesk tickets on routes

Status: draft plan, not approved. Written 2026-12-16. To be built after the phase 1 cutover, as its own spec and tickets.

## What the traveller gets

A route's panel shows the tickets TourDesk sells for that route as cards: photo, title, price, duration and the seller. Tapping a card opens that ticket on TourDesk, where the traveller books and pays. Today the same panel has one "Book now" link that opens a TourDesk search page.

Out of scope for this plan: choosing dates or passengers on our site, availability, creating orders, and TourDesk content on places, operators or a separate tours page.

## Decisions made (Arnór, 2026-12-16)

- Tour cards that link out to TourDesk. No availability and no booking on our site.
- Matched to routes only.
- The WordPress plugin holds the API key and calls TourDesk. The static site never sees the key.
- Built after cutover.

## What the API offers

TourDesk affiliate access API v1.0, described at `https://api.tourdesk.io/swagger/v1.0/swagger.json`. Every call sends the key in an `ApiKey` header.

- `POST /api/v1.0/TourSearch` takes `vendors` (ids), `searchParameter`, `activityIds`, `regions`, `tags`, `travelMethods`, `page`, `pageSize`. It returns items with `uniqueKey`, `activityId`, `providerId`, `title`, `photoUrl`, `description`, `formattedPrice`, `currency`, `durationFormatted`, `vendor`, `tourUrl`, `discount` and `availableDates`.
- `GET /api/v1.0/Tour/{id}/{culture}` and `/Tour/Many/{ids}/{culture}` return one or several full tours.
- `GET /api/v1.0/Vendor` lists vendors with their ids.
- Availability and `POST /TourBooking/{id}` exist and are not used here.

## What the API showed (read-only calls with the key, 2026-12-17)

- The key works. No order was created.
- Ticket links are credited to this affiliate: every `tourUrl` starts with `https://publictransport.tourdesk.is/`.
- Prices come in ISK only, already formatted ("3.999 ISK"). Search has no language setting and answers in English. Tour details take a language: `en` and `de` work, `is` fails with a 500.
- `page` counts from 0. Asking for page 1 of a short list returns nothing.
- A ticket's id is `activityId-providerId`, for example `15501-1`. `activityIds: ["15501-1", "15504-1"]` returns exactly those tickets. A bare `15501` fails with a 500.
- Searching by phrase is loose. `"Flybus"` returns the four Flybus tickets and also a luggage storage ticket; `Highland bus` returns 207 tours. Searching by vendor is exact (Gentle Giants: 3 tickets; Baldur with "stykkishólmur": 4).
- A search item has a thumbnail (`photoUrl` on `cdn.tourdesk.io`), a title, the seller, price and duration. Its `description` is HTML with inline styles and `availableDates` is empty, so cards use neither.
- The responses carry no rate-limit or cache headers.
- `GET /Vendor` lists 4308 sellers worldwide, not only those this affiliate sells.

Of the ten routes that link to TourDesk today, five links return nothing through the API:

| Route | Today's link | Through the API |
| --- | --- | --- |
| `kef-airport-reykjavik` | search "Flybus" | 5 tickets, one of them luggage storage |
| `stykkisholmur-flatey-brjanslaekur` | vendor 181, "stykkishólmur" | 4 tickets, all Baldur |
| `husavik-flatey-skjalfandi` | vendor 15 | 3 Gentle Giants whale tours, none of them this route |
| `bolungarvik-hornstrandir` | vendor 11201 | nothing |
| `hb1-reykjavik-thorsmork`, `reykjavik-skogar`, `iceland-on-your-own-hiking-pass` | vendor 10542 | nothing; the vendor is not in the list |
| `kef-airport-blue-lagoon-2`, `reykjavik-blue-lagoon-2`, `myvatn-herdubreidarlindir-askja` | tickets 3190, 1353, 25007 | the tickets no longer exist |

Whether those links also fail for a visitor on TourDesk's own pages was not checked.

## How a route finds its tickets

Each route gets one optional field in WordPress: the list of its ticket ids (`15501-1, 15504-1`). The plugin asks `TourSearch` for exactly those. A vendor id or a search phrase is not used for matching, since a phrase pulls in unrelated tickets and a vendor's list holds tours that are not this route.

The maintainer picks the tickets. A helper on the route's edit screen can search TourDesk by phrase or vendor and offer the results to tick. The booking link stays as the fallback and as the "See all on TourDesk" link under the cards.

## How the data reaches the site

1. The key is saved in the plugin: a constant in `wp-config.php` (`PT_TOURDESK_API_KEY`), never in the database export, the repo or the dataset.
2. The plugin offers `GET /pt/v2/route-tickets/{route slug}`, read-only and public. It answers with a short list of cards (the fields above, nothing else) and caches each route's answer for a set time.
3. The route panel asks for that list when it opens. While it loads the panel shows today's "Book now" link, so nothing is lost if TourDesk is slow or down.
4. Generated pages keep the plain link in their HTML. The cards are added in the browser, since prices change more often than deploys.

Only routes with TourDesk fields make a request.

## Open questions

Still open about the API:

- Rate limits and how often prices change. Ask TourDesk; until then cache each route's answer for an hour.
- Whether TourDesk can answer in Icelandic.

For Arnór:

- Should a ticket's photo be shown, or text only? Photos load from TourDesk's servers on every panel open.
- Should a `ticket_click` analytics event replace `booking_click` for these, or be sent beside it?
- Which tickets belong to each route, starting with the eight routes above whose links return nothing or the wrong tickets.
- Do TourDesk's terms allow showing their prices and photos on our own pages?

## Rough shape of the work

1. Arnór picks the tickets for each route and asks TourDesk about rate limits and terms.
2. Plugin: key setting, the ticket ids field and the picker, the tickets endpoint with caching and a failure path.
3. Site: ticket cards in the route panel, loading and failure states, the fallback link, analytics.
4. Checks: the ten routes by hand against TourDesk, phone widths, keyboard and screen reader.

Test seams to agree in the spec: the pure function that turns a route's ticket ids into a search request, and the one that turns a search answer into cards.
