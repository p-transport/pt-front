# 17: Launch checks and docs

Status: claimed

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

The site has been used by hand the way travellers will use it, and the faults found are fixed or listed. The repo's docs describe the code that is actually there.

## Acceptance criteria

- [ ] Pan, zoom, the panel, search, filter, operators and ads are checked by hand at 320px, 390px, 840px and 1440px wide
- [ ] The same is checked at 200% browser zoom, with reduced motion on, by keyboard alone and with a screen reader
- [ ] Each finding is recorded on this ticket as fixed or as a named follow-up
- [ ] The imported map has been compared with the current live web map and the differences are listed
- [ ] `CLAUDE.md` and `README.md` describe the new architecture and nothing that no longer exists
- [ ] `docs/agents/commands.md` lists the test command and any new commands
- [ ] `docs/map-update-process.md` is replaced by how the map is changed in phase 1

## Blocked by

- 11: Mode filter
- 12: Search
- 13: Ads
- 14: Generated pages and live data refresh
- 15: Analytics events
- 16: Lock the fonts and settle label positions

## Comments

- Hand checks, 2026-12-16, on `npm run dev` against the local WordPress, in Chrome. How each width was reached: 1290×764 is the real Chrome window (the window does not resize); 840×700, 390×740 and 320×568 are same-origin iframes of that width on a blank local page, so the page had a true viewport of that width. **1440px was not checked**: an iframe wider than the 1290px window is clipped. 200% zoom was **simulated** as a 640×380 iframe (the CSS viewport a 1280×760 window has at 200%), not with browser zoom. Pointer input was a mouse; nothing was checked by touch.
- Seen working: drag, wheel and arrow-key pan and zoom and the edge limits (1290); hover ring (1290); place, route, operator, operator list and shared-stretch panels (1290, 840, 390); search with "thors" picked by keyboard, the no-match message and Escape (1290); `?modes=bus` hiding a stretch's routes (1290); an ad closed on a route page stays closed on the next page (sessionStorage `pt_closed_ads`); Back returns to the route and focuses its heading; `/place/nowhere-at-all` and `/no/such/page` show “This page doesn’t exist.” with a link to the map; the phone menu and the About page (390); the half sheet, dragging it to full height with the mouse and the handle button (390); opening a selection moves focus to the panel heading.
- Reduced motion: emulated by replacing `window.matchMedia` in the page. "Zoom in" glides normally (sampled every 40ms) and jumps at once under the emulation; the cross-fade copy and the CSS `prefers-reduced-motion` rules (`tokens.css`, `SelectionPanel.vue`) were read in code, not seen.
- Screen reader: no screen reader was run. The accessibility tree was read: the search is a combobox named "Search", the filter buttons "Bus", "Ferry", "Flight", the map a region "Map" with a key description, map places and lines are links named by place or "Route 57 Reykjavík – Akureyri", the panel is a section named by its heading, the close buttons "Close" and "Close ad: …".
- Cross-origin: production `wp/v2/pages/434` and local `pt/v2/dataset` both answer an `Origin: https://www.publictransport.is` request with that origin in `Access-Control-Allow-Origin`. Production `pt/v2` does not exist until the plugin is installed (ticket 18).

### Fixed

- `d62fc9a`: the info link and the PDF menu were read from `pt/v1/options`, which goes when the old plugins are deactivated after cutover, and were missing from the generated HTML. They now come from the dataset's `options`. Same commit: the Operators link was `aria-current="page"` on `/` and `/?stretch=…` (and the logo and "Map" on `/operators`) because those are aliases of one page; `aria-current` now follows the path.
- `aa0419a`: the cookie settings link was the first Tab stop on every page, before "Skip to content" (server rendering puts a `body` teleport at the start of `<body>`); it now renders last. "Show whole map" and the zoom buttons came after the map's 245 stops; they now come straight after the mode filter.
- `0a34f34`: on a phone, the sheet at full height went under the mode filter (and, after the fix above, "Show whole map"); it now covers them. Same commit: "doesn't" with a typographic apostrophe in the panel's not-found heading.
- `b2ee344`: typographic quotes in "No places or operators match ‘…’." and the not-found page.
- `796cec1`: removed what nothing references (checked with grep over the app, modules, scripts, shared, tests, the plugin and the config): `scripts/update-map.sh`, the `update-map` npm script and the `svgo` dev dependency (the old SVG pipeline); `public/pt20260609_en.svg` (the live map image, used only for the comparison below; it stays on the live site until cutover); `public/logos/flybus.svg`, `istourist.jpg`, `leidalykill.svg` (About uses the `.png` files); Nuxt's boilerplate `README.md` files in `app/assets`, `app/components`, `app/layouts`, `app/pages`, `app/plugins` and `middleware/`.
- `9e7874c`: `CLAUDE.md`, `README.md`, `docs/map-update-process.md` and `docs/agents/commands.md` rewritten for the rebuilt site. The fixture refresh command in the map update process was run and reproduces `tests/fixtures/dataset.json` byte for byte.

### Follow-ups, each with a recommendation

1. **Map colours.** The import converts the PDF's CMYK to brighter RGB than the live map: Strætó red `#ff2e17` (live `#c10d19`, WordPress `#C20D19`), Highland blue `#31a5dc` (`#5c98d2`), green `#95cc45` (`#abc335`), orange `#ffa93c` (`#e4ab33`), black `#2c2e35` (`#222220`). The map's badges therefore differ from the panel's badges for the same route. Recommendation: map the drawing's colours to the live web SVG's palette in the import and re-import.
2. **Map badge contrast.** Map badge text is always white (`MapRenderer.vue`); against the imported colours that is about 3.7:1 on red and about 2:1 on orange and green, below AA. The panel's badges use `badgeTextColour`. Recommendation: after 1, give map badges `badgeTextColour` too, or record keeping the print look as an exception (lowering the floor needs an ADR).
3. **Phone start view hidden by the ad.** At 320×568 the map ad sits over Reykjavík and Keflavík, the centre of the start view. Recommendation: move the phone start centre up by the ad's height, or show the map ad collapsed below 840px.
4. **Route out of view at 840px.** Opening Reykjavík–Akureyri at 840px keeps the zoom, so Akureyri is off the map beside the panel. Recommendation: on opening a route or operator, zoom out until all its places fit.
5. **Focus lost when an ad is closed.** Closing an ad by keyboard leaves focus on the page body. Recommendation: move it to the panel heading for the panel's ad and to the map for the map's ad.
6. **Route link names.** In a place's list each route link is named by its end points only; Höfn has two links named "Reykjavík – Höfn" (Strætó bus, Eagle Air flight). Recommendation: put the route number into the link's name (visually hidden text) so a link list tells them apart.
7. **Cookie settings button over the sheet's lower-left corner** (from ticket 07), seen at 390 and 1290: still there. Recommendation: move it into the map's credit line on the map page.
8. **Google script after consent is withdrawn** (from ticket 15): not changed. Recommendation: reload the page when consent is withdrawn.
9. **Not re-checked here:** the vue-router alias warnings in dev (ticket 09); the map ad above the half sheet (only one ad exists, and with a panel open it goes into the panel, so the map slot was empty).
10. **Sea colour.** See the map differences below. Arnór to say whether the sea stays grey.
11. **Old documents.** `issues.md` (the pre-rebuild tracker; every item but "ferry vs car-ferry icons identical" is about removed code) and `docs/nuxt4-migration-plan.md` (done) describe code that is gone. Recommendation: delete both after Arnór skims the ferry item. `DESIGN.md` still says the tokens file is planned and the code uses Inter; update it with the font approval (ticket 16).

### Map compared with the live web map

The live site draws `pt20260609_en.svg` (byte-identical to the repo copy). Compared at whole-map scale in eight regions, the live image above the site's map at the same width. The network (segments, places, badges, symbols, notes) matched everywhere it was compared; differences:

- Line and badge colours are brighter and more orange in the import (follow-up 1).
- The sea is grey (`#e2e2e3`) with white land in the import; the live map is white with a grey coastline.
- Labels are in the open stand-in fonts (ticket 16), so some labels are wider or narrower and nine sit at hand-set offsets.
- Neither has the drawing's drop shadows.

### For Arnór to check by hand

- [ ] On a real phone (iOS Safari and Android Chrome): pinch, double-tap, drag the map; drag the sheet between half and full; pick a search result by touch; the on-screen keyboard does not zoom the page or hide the field.
- [ ] At 1440px wide: the side panel, the top navigation and the PDF menu.
- [ ] Browser zoom at 200% (Cmd + until 200%) on a 1280px window: the sheet, the filter, the menu and search stay usable.
- [ ] System reduced motion on (macOS: Accessibility > Display > Reduce motion): "Show whole map" and zoom buttons cross-fade instead of gliding; the sheet changes height without sliding.
- [ ] VoiceOver (Cmd F5): Tab to a place on the map and press Enter: the place name is read, then the panel heading; search announces the number of matches.
- [ ] wp-admin: the edit screens for a route, an operator, a service type and an ad.
- [ ] After the first deploy (ticket 18): `/place/selfoss` without the trailing slash, and an unknown address, both answer from the Apache host as expected.
- Arnór, 2026-12-16, on the follow-ups and the interface review's design choices: the website map uses the live map's line colours, with badge numbers in white or black for contrast; on phones the start view shifts so Reykjavík and Keflavík sit clear of the map ad; a mode toggle that is on shows a check mark; "Book now" on the route panel is a filled button; the two cookie buttons get equal weight and cookie settings moves into the credit line; search finds a route by its number. All handed to the review-fix pass.
- Left to Arnór in WordPress (interface review): the How to use text still describes "Click on the destination" and a blue "Book Tours" button; "Scheduled Public Buses" in title case, "Westfords", the phone number "5805400" unformatted, "PDF am Deutsch". Not decided: on a first visit the cookie banner covers the map ad and the credit.
- Review pass, 2026-12-17 (code review against `4bb7d29` on two axes, then a full interface review; reports summarised here). Fixed in `7ee051f`, `4ea27f1`, `1a36c8f`, `38e29aa`, `8e1da75`, `05a3553`, `47ffed3`: withdrawing consent stops Google Analytics at once; migrations claim their run so they cannot run twice (a run that stops partway stays claimed and needs its option deleted by hand to rerun); dataset links keep only http and https; the refresh validates the whole dataset and times out after 15 seconds; the cache follows every plugin file; an unpublished place in a route's list is named `missing:{id}` so the integrity check reports it; a new item shown after the refresh gets focus; one-way shows in route lists; a selected route fits in view; focus is kept after closing an ad; route links carry their number; the panel says when the filter hides some routes; the phone menu closes when focus leaves; the credit clears the panel at 840px; search says "First 7 matches"; hover styles only where a pointer hovers; `CONTEXT.md` defines Mode.
- Arnór's decisions, built in `bd76d0d`, `09944ae`, `85f70c1`, `551aab4`, `e3e3c10`: the import maps 24 drawing colours to the live map's colours (`scripts/import-map/web-colours.mts`; a colour with no entry is kept and reported) and map badge numbers are white or near-black by contrast; search finds a route by its number; a mode toggle that is on shows a check; "Book now" on the route panel is filled; the cookie buttons look alike and cookie settings is in the credit line on map pages; the phone start view zooms in as far as needed (up to 4x, about 3x at 320px) so Reykjavík and Keflavík clear the map ad, which is more than the spec's "about twice whole-map".
- After the pass: `npm test` 91 passed, `npm run typecheck` clean, `npm run generate` against local WordPress succeeds, `npm run import-map` changes nothing, the live endpoint equals the fixture.
- Left as is: the search placeholder stays "Search" (the longer wording is cut off at every width); on a first visit the cookie banner covers the map ad and the credit; the spec's no-match wording ("No places or operators") predates search by route number.
- Arnór, 2026-12-17: where the panel's route badge and the map's badge disagree, the map's colour wins. Built in `da2e85d` and `dfd23fb`: panels take a route's colour from its badge in the map document and from the dataset only when the route has no badge on the map; two near-identical HB blues were unified in the colour table. After it: `npm test` 94 passed, typecheck clean, generate succeeds, re-import changes nothing.
