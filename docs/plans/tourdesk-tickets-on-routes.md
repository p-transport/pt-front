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

## How a route finds its tickets

Ten routes already carry a TourDesk address in their booking link, and each address holds what a search needs:

- a vendor id (`?vendor=11201`), sometimes with a search phrase (`searchParameter=…`);
- a search phrase alone (`Transfer?searchParameter="Flybus"`);
- one ticket (`Tour/Item/3190/1/…`, activity 3190 of provider 1).

Proposed: each route gets three optional fields in WordPress (vendor ids, search phrase, ticket ids) and the plugin turns them into one `TourSearch` call. A migration fills them from today's booking links. The booking link stays as the fallback and as the "See all on TourDesk" link under the cards.

## How the data reaches the site

1. The key is saved in the plugin: a constant in `wp-config.php` (`PT_TOURDESK_API_KEY`), never in the database export, the repo or the dataset.
2. The plugin offers `GET /pt/v2/route-tickets/{route slug}`, read-only and public. It answers with a short list of cards (the fields above, nothing else) and caches each route's answer for a set time.
3. The route panel asks for that list when it opens. While it loads the panel shows today's "Book now" link, so nothing is lost if TourDesk is slow or down.
4. Generated pages keep the plain link in their HTML. The cards are added in the browser, since prices change more often than deploys.

Only routes with TourDesk fields make a request.

## Open questions

Need the API key to answer (read-only calls):

- Does `tourUrl` point at `publictransport.tourdesk.is`, so sales are credited to this affiliate?
- Does a search by vendor and phrase return the same tickets as today's links for the ten routes?
- Which languages (`culture`) and which currency do results come in?
- Are there rate limits, and how fresh must prices be? That sets the cache time.
- How many tickets does a typical route return? That sets how many cards to show.

For Arnór:

- Should a ticket's photo be shown, or text only? Photos load from TourDesk's servers on every panel open.
- Should a `ticket_click` analytics event replace `booking_click` for these, or be sent beside it?
- Do TourDesk's terms allow showing their prices and photos on our own pages?

## Rough shape of the work

1. Explore the API with the key and settle the open questions above.
2. Plugin: key setting, route fields and their migration, the tickets endpoint with caching and a failure path.
3. Site: ticket cards in the route panel, loading and failure states, the fallback link, analytics.
4. Checks: the ten routes by hand against TourDesk, phone widths, keyboard and screen reader.

Test seams to agree in the spec: the pure function that turns a route's fields into a search request, and the one that turns a search answer into cards.
