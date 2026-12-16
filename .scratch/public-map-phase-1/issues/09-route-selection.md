# 09: Route selection

Status: done

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

A traveller taps a route line, or opens a route's address, and sees that route highlighted along its whole run with its places listed in order. Where several routes share a stretch, they get a list to pick from.

## Acceptance criteria

- [ ] `/route/{slug}` opens the map with that route selected
- [ ] Tapping a segment with one route selects it; tapping a segment with several opens the panel with those routes under "Routes on this stretch"
- [ ] The route panel shows the badge, end points, the operator's name, the one-way mark where it applies, the booking link and the operator's website
- [ ] The panel lists the route's places in order, and each one opens that place
- [ ] A route with no line highlights its places only, and still appears in its places' lists
- [ ] Segments are reachable and selectable by keyboard and have accessible names
- [ ] Segments respond to hover on hover-capable pointers only
- [ ] Selection logic is tested for: a route, a route with no line, a one-way route and a shared segment

## Blocked by

- 07: Place selection and the panel
- 08: Route place lists and data cleanup

## Comments

- Built in `d112f09`, merged into `rebuild` in `c7b9f46` (2026-12-16). The merge kept both the ad slot from ticket 13 and this ticket's "Go to the map" link in the panel.
- On the merged branch: `npm test` 77 passed, `npm run typecheck` clean, `npm run generate` succeeds with no integrity faults beyond the 1 known one.
- Seen in a browser at 1290px: `/route/reykjavik-akureyri-akureyri-reykjavik` highlights the line and its places and lists the places in order; `/?stretch=segment-068` lists the two routes on the stretch.
- A shared stretch is selected with `/?stretch={segment id}`. The segment id comes from the map document, so a re-import that renumbers segments changes these addresses.
- For the reviews: the "Operators" nav link shows as current on `/?stretch=…`; vue-router warns in dev that the `/place/:slug`, `/route/:slug` and `/operator/:slug` aliases of `/` do not share its params.
- Not checked: touch, a screen reader, a real phone width, the map moving to a selected stretch.
- From the implementer's report: segments that carry the same routes and meet end to end count as one line (125 segments become 87 lines; all 14 stubs sit inside their dashed line). Tapping a route badge also selects its route. The six stretch tests were written in one batch, not one at a time.
- Open for Arnór: (1) the keyboard path is 245 stops, 158 places then 87 lines; shortening it means dropping lines that carry one route. (2) A route whose mode the filter hides still opens its panel, saying "The filter on the map hides this route.", with nothing highlighted. (3) A selected route rings every place on it.
- The "Operators" nav link counts as active on every map address because `/operators` is an alias of the map page; it is styled visibly on `/` and, as seen at merge, on `/?stretch=…`.
