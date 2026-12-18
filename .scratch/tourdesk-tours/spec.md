# TourDesk tickets and tours on the map

Built from `docs/plans/tourdesk-tickets-and-tours.md`, approved by Arnór on 2026-12-17 ("go ahead with the tourdesk plan, assume tourdesk is fine"). Built on the branch `tourdesk`, off `rebuild`, before the phase 1 cutover.

## Problem statement

A traveller who opens a route on PublicTransport.is gets one "Book now" link. For half the routes that link to TourDesk, it opens a search that finds nothing or the wrong tickets. A traveller who opens a place gets a "tours" link that runs a loose phrase search on TourDesk. Neither shows what is for sale, at what price, before they leave the site.

The site earns a commission on what travellers book through its TourDesk affiliate links, and today it gives them little reason to tap.

## Solution

A route's panel shows the tickets TourDesk sells for that route as cards, followed by tours near the route's two ends. A place's panel shows tours for that place: the ones picked for it, otherwise the ones nearest to it. Each card has a photo, a title, the seller, the price and the duration, and opens that ticket or tour on TourDesk, where the traveller books and pays.

The WordPress plugin holds the TourDesk key, calls TourDesk, caches the answers and serves copies of the photos. The static site never sees the key, and a visitor's browser never contacts TourDesk until they tap a card.

An agent finds each place's coordinates and proposes the tickets for each route and the picked tours. Arnór checks the proposals on a development page, and a migration saves what he approved to WordPress.

## User stories

1. As a traveller, I want to see the tickets for a route with their price and duration, so that I know what the trip costs before I leave the site.
2. As a traveller, I want to tap a ticket and land on that ticket on TourDesk, so that I can book it without searching again.
3. As a traveller, I want to see tours around a place I opened, so that I find something to do where I am going.
4. As a traveller, I want tours near the ends of a route I opened, so that I can plan what to do when I get there.
5. As a traveller, I want each card to show who sells it, so that I know whom I am buying from.
6. As a traveller, I want the panel to work as today when TourDesk is slow or down, so that I can still read the route and book through the plain link.
7. As a traveller, I want the cards to say that they open TourDesk, so that I am not surprised to leave the site.
8. As a keyboard or screen-reader user, I want each card to be one link named by its title, seller and price, so that I can choose between them.
9. As the site owner, I want to know which tickets and tours people tap and where they saw them, so that I can show TourDesk and the sellers what the site delivers.
10. As the maintainer, I want to set which tickets belong to a route in WordPress, so that a route shows its own tickets and nothing else.
11. As the maintainer, I want to pick tours for a place, a region or the whole site, so that I control what is offered where it matters.
12. As the maintainer, I want places without picks to fill themselves with nearby tours, so that I do not have to pick for all 160 places.
13. As the maintainer, I want a withdrawn ticket to disappear without breaking the panel, so that I do not have to watch TourDesk's catalogue.
14. As the maintainer, I want an agent to propose coordinates, route tickets and picks that I only check, so that the first fill does not take me days.
15. As the maintainer, I want to check the proposals on a page that shows the cards as the site will, so that I judge them as a traveller will see them.

## Implementation decisions

### Decisions taken (Arnór, 2026-12-16 and 2026-12-17)

- Cards that link out to TourDesk. No dates, passengers, availability or booking on the site, and `POST /TourBooking` is never called.
- Routes show their tickets, then tours near their two ends. Places show tours: picked ones first, nearest otherwise.
- The cards carry no "Ad" label. They sit under a heading that names TourDesk. They set no cookies and load nothing from TourDesk, so the consent rules do not apply to them.
- A tap on a card sends a new analytics event, `ticket_click`. `booking_click` stays for the plain "Book now" and "See all" links.
- The plugin copies each photo to WordPress and the site serves it from there.
- Cards show in random order.
- TourDesk's terms are assumed to allow showing their prices and photos and copying the photos (Arnór, 2026-12-17: "assume tourdesk is fine").
- Built now, before the phase 1 cutover, on its own branch.

### What TourDesk offers (read-only calls, 2026-12-16 and 2026-12-17)

See the plan's "What the API offers" and "What the API showed". In short:

- `POST /api/v1.0/TourSearch` with `activityIds` (`"15501-1"` form) returns exactly those tickets; with `geolocation: { lat, lon, radius }` (radius in metres) it returns the tours within that radius. `page` counts from 0. The answer is `{ totalCount, activities: [...] }`; each activity has `uniqueKey`, `title`, `vendor`, `formattedPrice`, `durationFormatted`, `photoUrl` and `tourUrl`, and no position.
- Every `tourUrl` starts with `https://publictransport.tourdesk.is/`. Prices are ISK, already formatted. Answers are in English.

### Data in WordPress

- **Place:** gains a latitude and a longitude (number fields, empty by default) and a list of picked ticket ids.
- **Route:** gains a list of ticket ids.
- **Region:** gains a list of picked ticket ids.
- **Site-wide picks:** a list of ticket ids on the plugin's options.
- A ticket-id list is one text field holding ids separated by commas or new lines, each in the `activityId-providerId` form. The plugin ignores anything that is not of that form.
- The key is the constant `PT_TOURDESK_API_KEY` in `wp-config.php`. Without it, the plugin answers with empty lists and never calls TourDesk. The key is never stored in the database, the repo, the dataset or a response.
- The dataset gains one field per route, `hasTickets` (true when its ticket-id list is not empty), so the panel can reserve room for tickets before they load. Coordinates and ids stay out of the dataset.

### Which cards a panel gets

- **A route's tickets:** the tickets in its ticket-id list that TourDesk still returns, in a set of at most 8.
- **A place's tours,** the first of these that is not empty:
  1. its picked tours that TourDesk still returns;
  2. the tours within 10 km of it, else within 30 km, else within 60 km, at most 12 (the first page of the search);
  3. its region's picked tours;
  4. the site-wide picks.
- **A route's tours:** the tours of its first and of its last place, by the rule above, merged, without repeats and without its own tickets, at most 12.
- A place without coordinates skips step 2.
- The browser shuffles each set on every visit and shows at most 4 tickets and 3 tours. "Nearest" therefore limits the set before the shuffle: the shuffle draws from the closest ring that has tours, not from every tour within 60 km.

### The tours endpoint

- `GET /pt/v2/tours?route={slug}` answers `{ tickets: Card[], tours: Card[] }`; `GET /pt/v2/tours?place={slug}` answers `{ tickets: [], tours: Card[] }`. An unknown or missing slug answers 404. It is public and read-only, with the same cross-origin and cache headers as the dataset.
- A **card** is `{ id, title, vendor, price, duration, url, photo }`: `id` is the ticket id, `price` and `duration` are TourDesk's formatted text, `url` is the `tourUrl`, and `photo` is the address of the plugin's copy or `null`. Nothing else from TourDesk is passed on. A card whose `url` is not https on `tourdesk.is` or a subdomain of it is dropped.
- Each TourDesk search is cached for an hour, keyed by its request. A route's or place's answer is cached for an hour and cleared when that route, place or its region, or the site-wide picks, are saved.
- When TourDesk fails or times out (8 seconds), the endpoint answers 200 with whatever it could build and caches that answer for 5 minutes only.
- **Photos:** the endpoint never downloads during a request. A card whose photo has no copy yet gets `photo: null`, and the plugin schedules one background job to fetch the missing photos. The job downloads from `cdn.tourdesk.io` only, accepts JPEG, PNG and WebP up to 5 MB, scales each to 480 px wide and saves it under `uploads/pt-tours/`, named by ticket id and a hash of the source address, so a changed photo gets a new copy. A daily job deletes copies no answer has used for 30 days.

### Proposals and review

- **Coordinates:** an agent looks each place in the dataset up by name and region in OpenStreetMap (Nominatim, one request a second), checking against the National Land Survey of Iceland's place names where a name is shared or the match is unsure. Bus stops that are crossroads or farms get the stop's own position. It writes `wordpress/publictransport/data/place-coordinates.json`: per place slug, `lat`, `lng`, `source`, `confidence` (`high`, `medium`, `low`), a note when not high, and `status: proposed`.
- **Tickets and picks:** an agent searches TourDesk read-only by vendor, phrase, attraction, tag and position, and writes `wordpress/publictransport/data/tourdesk-picks.json`: per route, its proposed ticket ids; per place and region where it makes sense, and for the site, up to 6 picked ticket ids; each id with one line of reasoning and `status: proposed`. It proposes nothing rather than a loose match, and lists routes it found no tickets for.
- **Review page:** `/dev/tourdesk`, in development only like the other dev pages, shows each route's proposed tickets and each picked list as the cards the site shows, and each place's coordinates with a link to the point on openstreetmap.org, low and medium confidence first. Arnór keeps or drops each proposal, can correct a coordinate or add a ticket id, and the page saves his choices into the two files (`status: approved` or `rejected`) through a dev-only save handler like `modules/dev-review/`.
- **Migration:** a claimed, idempotent migration (`pt_migration_tourdesk_data`) writes the approved coordinates, route ticket ids and picks to WordPress. It sets only empty fields, so a later edit in WordPress is not overwritten, and lists what it wrote. A local database dump is taken before it runs.

### Site

- A module `app/composables/useTours.ts` fetches `pt/v2/tours` for the open route or place, once per slug per visit, with a 10-second timeout. It reads only `apiBaseUrl`.
- The pure module `shared/utils/tour-cards.ts` checks an answer's shape (`isToursAnswer`), drops cards that fail the URL rule, and picks what a panel shows (`panelCards(answer, random)`): shuffled, deduplicated, capped at 4 tickets and 3 tours.
- A component `app/components/TourCards.vue` renders one list of cards under its heading. Each card is one link that opens in a new tab: the photo (decorative, reserved at 4:3 so the panel does not move when it loads, a neutral block when there is none), the title in full, the seller, and price · duration. Below the list, "See all on TourDesk" when the route or place has a TourDesk link.
- **Route panel:** when `hasTickets`, a "Tickets" section sits directly under the booking line, reserving room for the cards while they load. With tickets showing, the filled "Book now" becomes the "See all on TourDesk" link when its address is on `tourdesk.is`, and stays as it is when it is another site's. Under the place list, "Tours near {first place} and {last place}".
- **Place panel:** under the route list, "Tours around {place}", replacing today's tours link, which becomes "See all on TourDesk". A place with no routes shows the tours under "No scheduled routes stop here."
- Headings name the seller in a line under them: "Sold by TourDesk. Opens in a new tab."
- While loading: the Tickets section shows placeholders; the tours section shows nothing. On failure or an empty answer: the section is absent and today's links remain. No error is shown.
- Generated pages keep today's links in their HTML. The cards are added in the browser.
- `ticket_click` carries `id` (the ticket id), `slug` (the route or place), `kind` (`ticket` or `tour`) and `context` (`route` or `place`). `ANALYTICS.md` lists it.

### Agreed test seams

- `shared/utils/tour-cards.ts`: `isToursAnswer` and `panelCards`, with the random source passed in.
- The dataset integrity tests keep passing with `hasTickets` in the fixture.

The PHP code has no test runner in this repo. It is checked against the local WordPress with `curl`, and each ticket says which calls.

### Out of scope

A tours page, tours in the site search, availability, choosing dates or passengers, booking on the site, Icelandic or German answers from TourDesk, and any change to ads.

## Interface decisions

- Follows `DESIGN.md`: neutral interface, semantic tokens, the panel's existing type and spacing. Cards are a list, not a carousel; nothing scrolls sideways.
- A card at 320 px is a row: photo 96 px wide on the left, text on the right. The title wraps; it is never cut.
- The filled button style stays with "Book now". Cards are bordered surfaces with the focus ring the panel's links use.
- The cards and headings have no "Ad" label and no close button.

## Open after this spec

- Rate limits and how often prices change; until TourDesk says, an hour's cache.
- Production needs `PT_TOURDESK_API_KEY` in its `wp-config.php` at cutover (phase 1 ticket 18).
