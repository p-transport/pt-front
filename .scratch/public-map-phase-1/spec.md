# Public map, phase 1

Phase 1 of the PublicTransport.is rebuild: import the map drawing into data and launch the new public site from it. The map editor and print export are later phases (ADR-0001, ADR-0003).

## Problem statement

A traveller without a car opens PublicTransport.is on a phone to find out whether they can get somewhere by public transport, with whom, and where to book. Today the map is a flat picture with invisible tap targets on top of it. Nothing shows what can be tapped. A route cannot be picked out from the lines around it. Some places report "No public transport routes found" although routes serve them. There is no way to see what one operator runs, and no address to share for a place or a route.

The person maintaining the site cannot change the map without a new drawing from Illustrator, and the hand-drawn tap polygons drift out of line with each new drawing.

## Solution

The traveller gets a map that looks like today's map drawing and responds to them. They pan and zoom it smoothly. They tap a place to see every route that serves it, tap a route to see its whole run highlighted, and open an operator to see everything that operator runs. They search for a place by name, filter by bus, ferry or flight, and follow a booking link. Every place, route and operator has its own address that can be shared and found by a search engine.

The maintainer edits places, routes, operators and ads in WordPress and sees the change on the public site without deploying.

## User stories

### Reading the map

1. As a traveller, I want the map to look like the printed map, so that I recognise it and can use both together.
2. As a traveller on a phone, I want the map to open zoomed in on the southwest with readable place names, so that I can start from where I land.
3. As a traveller on a desktop, I want the map to open showing all of Iceland, so that I get the overview first.
4. As a traveller, I want to pan by dragging and zoom by pinching, scrolling or double-tapping, so that I can reach any part of the map.
5. As a traveller, I want a "Show whole map" button, so that I can get back to the overview in one step.
6. As a traveller on a desktop, I want zoom buttons, so that I can zoom without a scroll wheel.
7. As a traveller, I want the map to stay sharp at every zoom level, so that small place names remain readable.
8. As a traveller, I want places and route lines to respond when I hover over them on a desktop, so that I can tell what is selectable.

### Places

9. As a traveller, I want to tap a place and see every route that serves it, so that I know my options from there.
10. As a traveller, I want the selected place marked on the map and its routes highlighted while the rest dims, so that I can see where those routes go.
11. As a traveller, I want each route in the list to show its number, its end points, its operator and whether it is a bus, ferry or flight, so that I can choose between them.
12. As a traveller, I want a "Book now" link on a route that can be booked online, so that I can buy a ticket.
13. As a traveller, I want a link to tours around a place when the site has one, so that I can book something to do there.
14. As a traveller, I want a clear message when a place has no scheduled routes, so that I do not wonder whether the site is broken.
15. As a traveller, I want to search for a place by name, with or without Icelandic letters, so that typing "Hofn" finds Höfn.
16. As a traveller, I want the map to glide to a place I picked from search, so that I see where it is.

### Routes

17. As a traveller, I want to tap a route line and see that route highlighted along its whole run, so that I can follow it.
18. As a traveller, I want a list of routes when I tap a stretch that several routes share, so that I can pick the one I mean.
19. As a traveller, I want a route's panel to list the places it serves in order, so that I know where it stops.
20. As a traveller, I want to tap a place in that list to jump to it, so that I can explore along the route.
21. As a traveller, I want a route that has no line on the map to still appear in the lists of its places, so that I do not miss a flight or a boat.
22. As a traveller, I want to see when a route is one-way, so that I do not plan a return trip on it.
23. As a traveller, I want to filter the map by bus, ferry and flight, so that I see only the kind of transport I will use.

### Operators

24. As a traveller, I want a list of all operators grouped by service type, so that I can see who runs what kind of service.
25. As a traveller, I want each service type to say when it runs and whether I must book ahead, so that I know what to expect before I travel.
26. As a traveller, I want an operator's page with its description, phone number, website and all its routes, so that I can contact it or check its timetable.
27. As a traveller, I want all of an operator's lines highlighted on the map, so that I can see the area it covers.
28. As a traveller, I want the operator's name in a route panel to link to that operator, so that I can move from one route to everything else it runs.
29. As a traveller, I want to find an operator through search, so that I can look up a company I have heard of.

### Getting around the site

30. As a traveller, I want every place, route and operator to have its own address, so that I can share it or come back to it.
31. As a traveller, I want the browser's back button to undo my last selection, so that I can retrace my steps.
32. As a traveller, I want the About and How to use pages one tap away, so that I can learn how the map works.
33. As a traveller, I want the operator map PDFs and the cycling map to open in a new tab, so that my phone's own viewer handles them.
34. As a traveller, I want a clear "not found" page with a way back to the map when an address does not exist, so that an old link does not strand me.
35. As a traveller on a slow connection, I want the map and the last known data to show at once, so that I am not left looking at a spinner.

### Access

36. As a keyboard user, I want to reach every place, route and control with the keyboard and to pan and zoom with keys, so that I can use the map without a pointer.
37. As a screen-reader user, I want each place and route announced by name and the panel announced when it opens, so that I know what I selected.
38. As a traveller who asked for reduced motion, I want the map to cross-fade instead of gliding, so that the site does not make me unwell.
39. As a traveller who zooms the browser to 200%, I want the panel and controls to stay usable, so that I can read them.

### Ads, consent and measurement

40. As a traveller, I want an ad that fits the place I am looking at, so that what I am offered is useful.
41. As a traveller, I want an ad I closed to stay closed for my visit, so that it does not come back on every page.
42. As a traveller, I want to accept or reject analytics cookies, so that I am only measured if I agree.
43. As the site owner, I want to know which places, routes and operators people open and which booking links and ads they follow, so that I can show partners what the site delivers.

### Maintaining the site

44. As the maintainer, I want to edit places, routes, operators and ads in WordPress, so that I do not need a developer for content.
45. As the maintainer, I want a WordPress edit to show on the public site without a deploy, so that a correction is live when I save it.
46. As the maintainer, I want to set the order of the places a route serves, so that the route panel is right.
47. As the maintainer, I want to create an ad for one place, one region or the whole site, so that I can sell targeted placements.
48. As the maintainer, I want the old site to keep working until the new one is live, so that there is no gap.
49. As a developer, I want the build to fail with a named list when a segment, route, place or operator points at something that does not exist, so that broken links never reach visitors.
50. As a developer, I want to change which routes run on a segment by editing one data file, so that a route change between now and the map editor does not need a new drawing.

## Implementation decisions

### Shape of the work

- One repository holds two codebases: the Nuxt site and a new WordPress plugin. The plugin's source lives in a folder in this repo and is linked into the Local site at `~/Local Sites/pt`. This replaces the two existing plugins, PT Endpoints and PT Markers, which are not in git.
- All work happens on the `rebuild` branch.
- The site stays on Nuxt 4 with static generation and the existing SFTP deploy. TypeScript is used throughout. Leaflet, vue-leaflet and axios are removed.
- The live site and `pt/v1` stay untouched until cutover.

### The map document

- The map drawing is stored as one **map document**: a JSON file in this repo. In phase 1 it is changed by hand or by re-running the import. ADR-0001 makes the map editor its only writer from phase 2.
- It holds:
  - the drawing's coordinate box;
  - a reference to the **background**: one static SVG with the coastline, glaciers, legend items and anything else that is not network;
  - **segments**: an id, the line geometry, the line style (solid, dashed, dotted, colour) and the list of route slugs that run on it;
  - **places**: the place slug, the symbol kind and position, and the label (text, position, alignment and text style);
  - **route badges**: the route slug, the text and the position;
  - **symbols**: ferry, car ferry and airport marks, each with a position and, where it stands for a route, that route's slug;
  - **notes**: free text on the map, such as "Summer only", with position and style.
- Segment geometry is stored as the path from the drawing, unchanged. Converting segments to the grid-snapped point chains the map editor needs is phase 2's job.
- **Deviation from the planning session:** it was agreed that the link between a segment and its routes is set in the WordPress admin. Phase 1 has no admin tool for that, so the link lives in the map document. The phase 2 spec moves the editing of it into the map editor.
- Labels are live SVG text in the open fonts from `DESIGN.md`, not outlines.

### Import

- The source is the 5 June 2026 Illustrator PDF of the map with live text (`PT2026kort_EN_05jun2026.pdf`). It has one layer for the network (`Actual_Map`), one for unused routes, one text layer per language (`EN_texts`, `DE_texts`, `IS_texts`) and background layers. A copy of the source file is kept in the repo so the import can be re-run.
- The import is a command-line step that reads the network layer, the English text layer and the background layers and writes a draft map document and the background SVG. `Unused_routes`, `DE_texts` and `IS_texts` are not imported.
- The import matches each place label to a WordPress place by its text and reports the labels it could not match.
- A **tagging page**, available in development only and never built into the public site, shows the draft map and lets a person assign routes to each segment, confirm or correct each place match and attach badges and symbols to routes. It writes the map document.
- Claude drafts the route assignments from the badges and line colours. Arnór reviews them on the tagging page.
- The live web SVG (`pt20260609_en.svg`) is the reference for what the web map shows. The imported map is compared against it before launch.

### Dataset and the WordPress plugin

- The plugin registers the post types and fields in code. The Custom Post Type UI definitions and the database-stored field groups are replaced by it.
- The existing post type keys (`markers`, `routes`, `providers`, `regions`) and their content stay as they are in the database, so no content is migrated between types. The API exposes them under the glossary's names: places, routes, operators, regions.
- The unused `tours` post type and its fields are removed.
- Field changes:
  - **Route:** gains an ordered list of places. A route with no colour of its own takes its operator's colour.
  - **Place:** the list of routes on a place is no longer edited. It is derived from the routes. The polygon and rectangle fields stay in the database and are not exposed.
  - **Operator:** keeps its fields. Its service type is the existing category term.
  - **Service type:** each category term gains a season text and a pre-booking flag, and a sort position.
  - **Ad:** a new post type with a title, a line of text, a link, an optional image, an optional region, an optional place and an active flag.
- A one-time migration fills each route's place list from the places that listed it. The order is drafted from the order in which the route's segments pass those places and reviewed by Arnór.
- Data cleanup that ships with the migration: the five references to deleted routes are removed, the three routes on no place are attached or deleted, and routes missing their mode flags or priority get them.
- One public endpoint, `GET /pt/v2/dataset`, returns everything the site needs in one consistent response:
  - a version string that changes whenever any of the content changes;
  - places (slug, title, region, tours link);
  - routes (slug, number, title, alternative name, start and end, ordered place slugs, operator slug, colour, mode, one-way flag, priority, website, booking link);
  - operators (slug, title, description, phone, website, logo, colour, partner flag, service type);
  - service types (slug, name, season, pre-booking flag, position);
  - regions;
  - active ads;
  - the options: PDF links, their heading and the info link.
- Every list is a JSON array in every case. Empty lists are empty arrays.
- The response is cached on the server and the cache is cleared when any of this content is saved. It carries cache headers and has a public permission callback.
- An unknown slug is not an error at the API, because the site reads one dataset.
- The About and How to use pages are still read from the core pages endpoint.

### Site

- Addresses: `/`, `/place/{slug}`, `/route/{slug}`, `/operators`, `/operator/{slug}`, `/about`, `/howtouse`, `/cookies`. `/viewer` and `/test-ad` are removed.
- Server rendering is switched on for generation, so each place, route and operator page is generated with its own title, description and panel content in the HTML. The map itself renders in the browser.
- The dataset is read at build and embedded. On load the site fetches the dataset again and replaces the embedded copy when the version differs. If that fetch fails, the site keeps the embedded copy and shows nothing to the traveller.
- An address with no generated page falls through to the app, which shows the item if the fresh dataset has it and the not-found page if not. A place, route or operator created after the last build therefore works at once and gets its generated page at the next deploy.
- Modules:
  - **Map renderer:** draws the background and the map document as SVG. One element per segment, place, badge, symbol and note. It takes a view (pan and zoom) and a highlight set, and emits what was activated.
  - **Pan and zoom:** pointer, wheel, pinch, double-tap and keyboard input turned into a view, limited to between whole-map and eight times whole-map, with the drawing kept on screen.
  - **Selection logic:** a pure function from the dataset, the map document and a selection (none, place, route, operator, or a shared segment) to the highlighted segments and places and the panel's contents. The selection comes from the address.
  - **Dataset access:** the embedded copy, the refresh, and the typed shape shared with the tests.
  - **Search:** over places and operators in the browser, ignoring case and accents and treating þ, ð and æ as th, d and ae.
- The mode filter dims segments and hides list entries that do not match. Its state is kept in the address as a query value.
- Badge text is near-black or white, whichever has the higher contrast against the operator colour.
- Ad choice: an ad for the selected place wins over one for its region, which wins over a general one. A closed ad stays closed for the browser session.
- Booking links, tours links and operator websites open in a new tab.
- Analytics stays on Google Analytics behind the existing consent banner. Events: `place_select`, `route_select`, `operator_select`, `search`, `filter`, `booking_click`, `ad_click`, `pdf_open`. Each carries the slug of the item it concerns. `ANALYTICS.md` is rewritten to match.
- `CLAUDE.md` and `README.md` are rewritten at the end to describe the new architecture.

### Cutover

- The plugin is installed on production alongside the two old plugins, so `pt/v1` and `pt/v2` run together.
- The new site is deployed over the old one.
- After launch, PT Endpoints and PT Markers are deactivated. Their data stays in the database.

## Interface decisions

This spec relies on every row of `DESIGN.md`: English only, product UI, mobile-first with a side panel from about 840px, the neutral interface, the open map fonts, solid surfaces and restrained motion.

The design sketch shows the five main screens: https://claude.ai/artifact/32dv4RNY4GZwFaiEQxkVLp. It is a sketch of layout and content, not a pixel reference.

Screen-level decisions beyond `DESIGN.md`:

- **Start view.** Phone: about twice whole-map width, centred on Reykjavík and Keflavík. From 840px: the whole map.
- **Panel.** One panel shows the selection. On a phone it is a bottom sheet with two heights, half and full, and the map stays visible above the half height. From 840px it is a 400px side panel beside the map.
- **Location.** The selected place, route or operator is marked on the map and named in the panel heading. The side panel has a close button and no back button, except on an operator's page, which has a link back to the operator list.
- **Selection on the map.** The selected item's segments keep full colour with a white casing, and everything else dims. A selected place also gets a ring. Hover gives a lighter version of the same treatment on hover-capable pointers only.
- **Shared segment.** Tapping a segment with one route selects that route. Tapping a segment with several opens the panel with those routes listed under the heading "Routes on this stretch".
- **Operator list.** Grouped by service type in the service types' set order, each group headed by its name, season and pre-booking line. Each operator shows its line colour and its number of routes.
- **Navigation.** From 840px: a top row with the logo, a visible search field, Operators, About, How to use, the info link and a menu of the PDFs. On a phone: the search field with a menu button that holds the same destinations.
- **Controls on the map.** Mode filter top left. "Show whole map" on every size. Zoom buttons from 840px.
- **States.**
  - Loading: the background and map show at once from the built data. There is no full-page spinner.
  - Place with no routes: "No scheduled routes stop here.", followed by the tours link when the place has one.
  - Route with no line: the panel shows as normal and the map highlights the route's places only.
  - Operator with no routes: its page shows its details and "No routes listed."
  - Not found: "This page doesn't exist." with a link to the map.
  - Search with no match: "No places or operators match '{query}'."
- **Keyboard.** Tab order is navigation, search, filter, map, panel. Inside the map, arrow keys pan, plus and minus zoom, and places and segments are reachable in reading order. Enter selects. Escape clears the selection. Opening a selection moves focus to the panel heading.
- **Fonts.** The source uses Myriad Pro in Regular, Bold, Condensed, Bold Condensed and Semibold Italic, and Franklin Gothic in Book and Medium Italic. Source Sans 3 stands in for the normal-width Myriad cuts, Open Sans at condensed width for the condensed cuts and Libre Franklin for Franklin Gothic. The mapping is locked after a side-by-side render against the source with the real place names, and label positions are nudged where the new widths collide.

## Testing decisions

The repo has no tests and no test runner today. Phase 1 adds Vitest and two seams, as agreed with Arnór. There are no browser tests in phase 1.

1. **Dataset integrity.** Given the map document and a dataset response, a check reports every broken link: a segment naming a route that does not exist, a route with no segment and no symbol, a place in the dataset with no place on the map and the reverse, a route whose place list names an unknown place, a route with no operator, an operator with no service type. The same check runs in the build and fails it. Tests feed it small hand-written fixtures with one fault each and assert the named fault. A further test runs it over the real map document and a saved dataset response and asserts no faults.
2. **Selection logic.** Given a dataset, a map document and a selection, the tests assert the highlighted segments and places and the panel contents. Cases: a place, a place with no routes, a route, a route with no line, a one-way route, a shared segment, an operator, an operator with no routes, an unknown slug, and each of these with the mode filter on.

A good test here asserts what a traveller would see listed or highlighted. It does not assert how the modules reach it.

Search matching and badge contrast are pure functions and get unit tests beside these seams.

Pan and zoom, the panel, focus handling and screen-reader output are checked by hand before launch, at 320px, 390px, 840px and 1440px wide, at 200% zoom and with reduced motion on. The findings are recorded on the launch ticket.

The plugin has no automated tests in phase 1. The dataset endpoint is covered from the site's side by seam 1 running against a response saved from the local WordPress.

## Out of scope

- The map editor and anything that edits the map document in WordPress (phase 2).
- Print export (phase 3).
- Converting segment geometry to grid-snapped point chains.
- Timetables, departure times and a trip planner.
- A connection finder between two places. The route place lists make it possible later.
- Icelandic and German interfaces and map labels.
- Dark mode.
- A second, more detailed drawing of dense areas.
- Changes to the map's background or to the design of the drawing.
- A redesign of the WordPress admin beyond the new and changed fields.
- Changes to hosting or to the deploy method.
- Browser-driven tests.

## Open questions

1. **How does the plugin reach production WordPress?** There is no deploy path for the back end today, and production sits on shared hosting under another account. This blocks cutover. It does not block building.
2. **Which zero-route entries in the operator list are real operators?** About eight entries, such as "Patreksfjörður – Ísafjörður" and "Grímsey – Dalvík", are routes filed as operators. Arnór decides for each whether it becomes a route under a real operator, stays as an operator or is deleted. This blocks the operator list being final. It does not block building it.
3. **Where do operator logos come from?** No operator has a logo in WordPress. Until files are supplied, operator pages show no logo. This blocks nothing else.
4. **Does the font mapping hold?** The side-by-side render decides it. This blocks the final label positions, not the import.

## Further notes

- Planning records: `CONTEXT.md`, `DESIGN.md`, ADR-0001 (the map's master is data), ADR-0002 (live SVG, not canvas) and ADR-0003 (print export).
- `CLAUDE.md` and `README.md` are out of date about the current code: the site is on Nuxt 4, Leaflet comes from npm and the map does not use `CRS.Simple`. Read the code.
- Known faults in the current site that the rebuild removes and that are not worth fixing separately: the route list comes back as an array or an object depending on the place, which makes the modal report no routes for places such as Höfn and Egilsstaðir; the operator map link always opens the Icelandic PDF; analytics sends a place id of 0.
- Numbers to expect: about 160 places, 82 routes, about 40 operators, 8 regions and about 100 segments.
- An earlier sample, `PT2026kort_EN_06may2026_outlines.pdf`, still contains route 61, which the June version removed. Import from the June file.
- The Google Analytics fallback ID in the current config is treated as a real ID by the code. Keep the consent gate and set the ID through the environment.
