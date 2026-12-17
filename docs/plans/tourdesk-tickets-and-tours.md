# TourDesk tickets and tours on the map

Status: approved by Arnór on 2026-12-17 and built on the branch `tourdesk` (tickets 01–07, 2026-12-17). Spec and tickets: `.scratch/tourdesk-tours/`. Where the spec differs (tours on route panels, no "Ad" label, `ticket_click`, nearest by widening rings), the spec wins.

## What the traveller gets

A route's panel shows the tickets TourDesk sells for that route as cards: photo, title, price, duration and the seller. Tapping a card opens that ticket on TourDesk, where the traveller books and pays. Today the same panel has one "Book now" link that opens a TourDesk search page.

A place's panel shows tours for that place the same way: the tours picked for it when it has any, otherwise the tours nearest to it.

Out of scope for this plan: choosing dates or passengers on our site, availability, creating orders, a separate tours page and tours in the site search.

## Decisions made (Arnór, 2026-12-16)

- Tour cards that link out to TourDesk. No availability and no booking on our site.
- Routes show their tickets. Places show tours: picked ones first, nearest otherwise (decided 2026-12-17).
- An agent proposes the picks and finds the place coordinates; Arnór checks them (decided 2026-12-17).
- The WordPress plugin holds the API key and calls TourDesk. The static site never sees the key.
- Built after cutover.
- Cards show the photo. The plugin copies each photo to WordPress and the site serves it from there, so a visitor's browser never contacts TourDesk until they tap a card (decided 2026-12-17, subject to TourDesk's terms allowing the copy).
- Tours show in random order (decided 2026-12-17).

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

An agent proposes each route's tickets and Arnór approves them (see the picks below). For later changes, a helper on the route's edit screen can search TourDesk by phrase or vendor and offer the results to tick. The booking link stays as the fallback and as the "See all on TourDesk" link under the cards.

## How the data reaches the site

1. The key is saved in the plugin: a constant in `wp-config.php` (`PT_TOURDESK_API_KEY`), never in the database export, the repo or the dataset.
2. The plugin offers `GET /pt/v2/route-tickets/{route slug}`, read-only and public. It answers with a short list of cards (the fields above, nothing else) and caches each route's answer for a set time.
3. The route panel asks for that list when it opens. While it loads the panel shows today's "Book now" link, so nothing is lost if TourDesk is slow or down.
4. Generated pages keep the plain link in their HTML. The cards are added in the browser, since prices change more often than deploys.

Only routes with TourDesk fields make a request.

## Exploration: tours not tied to a route

Asked by Arnór on 2026-12-17: how the site could also sell tours that are not a route's tickets. Decided the same day: options 1 and 2 below are built; 3 and 4 are not.

What the API can find them by (read-only calls, 2026-12-17). This affiliate can sell 1747 tours.

- **Position on the real map works.** A search with a latitude, a longitude and a radius in metres returns the tours around that point: 24 within 30 km of Ísafjörður, 11 around Höfn, 149 within 20 km of Akureyri.
- **Attraction by name works.** TourDesk has 26 attractions (Golden Circle, South Coast, Westfjords, Lake Mývatn, Landmannalaugar, Þórsmörk, Askja, Westman Islands and others). "Westfjords" returns 34 tours.
- **Tag by name works.** 133 tags (Whale Watching, Hiking, Hot Springs, Northern Lights, Airport/City Transfers and others). "Whale Watching" returns 42.
- **A phrase works, loosely.** "Akureyri" returns 155 tours, "Höfn" 17, some of them unrelated. This is what 131 places' "tours" links do today.
- **Region, travel method and the bestseller flag did not filter.** Each returned all 1747 tours, whether the ids were sent as the API describes or not.

Places in WordPress have a name, a region and a tours link. They have no coordinates.

Ways to use it, smallest first:

1. **Tours near a place.** A place's panel shows the three or four tours closest to it, with "See all on TourDesk" below. Needs a latitude and longitude on each of the 158 places in WordPress (filled once, by a lookup that Arnór checks), or falls back to today's phrase. It reuses the cards, the endpoint and the cache built for routes. A small place far from everything shows nothing, or widens its radius.
2. **Hand-picked tours.** The maintainer attaches chosen ticket ids to a place, a region or the whole site, the way ads are attached today, and they show as cards. Full control and no surprises, but someone has to keep the lists current.
3. **A tours page.** One page to browse all tours by attraction and tag, with its own search, each card linking out. This is a second product beside the map: 1747 tours need paging, filters and an order to sort by, and TourDesk's own site already does it.
4. **Tours in the site search.** Typing "whale" offers tours beside places and routes. Each keystroke would need a call through the plugin, so it is slower than today's instant search.

Decided (Arnór, 2026-12-17): 1 and 2. A place with picked tours shows those; a place with none shows the nearest. 3 and 4 are left out until the cards have shown whether people tap them.

The picks are made by an agent, as the coordinates are. How that would run: for each place, region and the site as a whole, the agent searches TourDesk (by position, attraction, tag and phrase), proposes a short list of ticket ids with one line of reasoning each, and writes them to a file. Arnór looks through the proposals on a dev page that shows each card as the site would, and keeps, drops or swaps them. A migration then saves the approved picks. Picks go stale when TourDesk withdraws a ticket, so the plugin drops a pick the API no longer returns and the nearest tours fill the gap; the agent's run can be repeated to refresh the lists.

Decided (Arnór, 2026-12-17): the same agent run also proposes each route's tickets, checked by Arnór on the same dev page.

Coordinates (Arnór, 2026-12-17): an agent finds the latitude and longitude of each place.

How that runs: the agent looks each of the 158 places up by name and region in open map data (OpenStreetMap, checked against the National Land Survey's place names where two places share a name), and writes the result to a file with its source and a confidence mark. Bus stops that are crossroads or farms rather than towns get the stop's own position, not the nearest town's. Arnór checks the uncertain ones on a dev page that shows every point on a real map, and a migration then saves the coordinates to the places in WordPress.

Open for this part:

- Whether tours and a route's tickets may show in the same panel, and which comes first.
- Whether a place's tours count as ads for the "Ad" label and the consent rules.

## Photos and order

- **Photos.** When the plugin fetches a card it downloads the thumbnail (`photoUrl`, on `cdn.tourdesk.io`) once into the WordPress uploads folder and the card points at that copy. A photo is fetched again only when its address at TourDesk changes, and copies of tours no longer shown are deleted on a schedule. If a download fails the card shows without a photo. Cards reserve the photo's space so the panel does not jump.
- **Random order.** For a place with more nearby tours than the panel shows, the plugin's cached answer holds a larger set (for example the 12 nearest) and the browser picks and shuffles the few it shows on each visit. That keeps the cache simple and still gives every tour its turn. Picked tours and a route's tickets are shuffled the same way. To settle in the spec: whether "nearest" still limits the set before the shuffle, or any tour within the radius has an equal chance.

## Open questions

Still open about the API:

- Rate limits and how often prices change. Ask TourDesk; until then cache each route's answer for an hour.
- Whether TourDesk can answer in Icelandic.

For Arnór:

- Should a `ticket_click` analytics event replace `booking_click` for these, or be sent beside it?
- Which tickets belong to each route, starting with the eight routes above whose links return nothing or the wrong tickets.
- Do TourDesk's terms allow copying their photos to our server, and showing their prices and photos on our own pages?

## Rough shape of the work

1. Arnór picks the tickets for each route and asks TourDesk about rate limits and terms.
2. Plugin: key setting, the ticket ids field and the picker, the tickets endpoint with caching and a failure path.
3. Site: ticket cards in the route panel, loading and failure states, the fallback link, analytics.
4. Checks: the ten routes by hand against TourDesk, phone widths, keyboard and screen reader.

Test seams to agree in the spec: the pure function that turns a route's ticket ids into a search request, and the one that turns a search answer into cards.
