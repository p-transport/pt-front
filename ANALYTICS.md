# Analytics

The site sends events to Google Analytics 4 so the site owner can see which places, routes and operators people open, what they search and filter, and which booking links, ticket and tour cards, ads and PDFs they follow.

## Consent

Nothing is loaded and nothing is sent until the traveller accepts analytics cookies in the cookie banner.

- Before a choice, and after "Reject non-essential", the Google Analytics script is not loaded and no event is sent.
- "Accept all" stores `cookie_consent=accepted` in local storage and loads the script, which sends the page view. A returning traveller who accepted earlier is measured from page load.
- Resetting the preference on `/cookies`, or rejecting after accepting, withdraws consent at once: the plugin sets `window['ga-disable-{ID}']`, updates consent to `analytics_storage: 'denied'`, deletes the `_ga`, `_ga_*` and `_gid` cookies and sends nothing more. After a reset the banner shows again without a reload.
- The key and its values live in `app/composables/useConsent.ts`, shared by the plugin, the banner and the cookie page.

## Measurement ID

The ID comes only from the `GOOGLE_ANALYTICS_ID` environment variable at build time (`runtimeConfig.public.googleAnalyticsMeasurementId` in `nuxt.config.ts`). There is no fallback ID in the code. Without a valid `G-…` ID, analytics is off whatever the traveller chooses.

## Code

`app/plugins/analytics.client.ts` loads Google Analytics after consent and provides `$track(event, params)`:

```ts
const { $track } = useNuxtApp()
$track('booking_click', { slug: route.slug })
```

In a template, call `$track(…)` directly. Every event carries `slug`. The event names are the `AnalyticsEvent` type in the plugin: add a new event there and here.

## Events

Each event fires once per action.

| Event | When | Parameters |
| --- | --- | --- |
| `place_select` | A place opens: tapped on the map, followed from the panel, picked in search, or opened from its address (`/place/{slug}`) | `slug`: the place's slug |
| `route_select` | A route opens: its line or badge tapped on the map, followed from the panel, or opened from its address (`/route/{slug}`) | `slug`: the route's slug |
| `operator_select` | An operator opens: followed from the panel or the operator list, picked in search, or opened from its address (`/operator/{slug}`) | `slug`: the operator's slug |
| `search` | A search result is picked | `slug`: the picked place's, operator's or route's slug; `kind`: `place`, `operator` or `route`; `search_term`: what was typed |
| `filter` | A mode filter toggle is pressed | `slug`: the choice, `bus`, `ferry` or `flight`; `on`: `true` when the press turned it on |
| `booking_click` | A "Book now" link is followed, on a route's panel or in a list of routes, or a "See all on TourDesk" link under a route's tickets or a place's tours | `slug`: the route's or place's slug |
| `ticket_click` | A ticket or tour card is followed, on a route's or a place's panel | `id`: the TourDesk ticket id (`activityId-providerId`); `slug`: the route's or place's slug; `kind`: `ticket` or `tour`; `context`: `route` or `place` |
| `ad_click` | An ad is followed | `slug`: the ad's slug; `placement`: `map` or `panel` |
| `pdf_open` | A PDF map is opened from the navigation's PDF menu or the phone menu | `slug`: the PDF's file name without `.pdf`; `title`: the link's title |

Notes:

- The three `*_select` events follow the address, so moving back and forward through history sends them again, while a filter change, which keeps the selection, does not. An unknown slug sends nothing.
- Picking a search result sends `search` and then the `place_select`, `operator_select` or `route_select` for the page it opens.
- A shared stretch ("Routes on this stretch") and the operator list send no select event.
- The link events fire on a click or tap, including Enter on a focused link. Opening a link from its context menu sends nothing.
