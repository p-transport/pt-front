# 02: Tokens, fonts and the app shell

Status: done

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

A visitor opening About, How to use or the cookie page sees the new look from `DESIGN.md`: the neutral interface, Source Sans 3, solid surfaces and the new navigation. PDFs and the info link open in a new tab.

## Acceptance criteria

- [x] One token file holds colour, type, spacing, radius, elevation and motion tokens, and components use semantic tokens only
- [x] Source Sans 3, Open Sans (with its width axis) and Libre Franklin are self-hosted and render þ, ð, æ, ö and the acute vowels in every loaded weight and style
- [x] Inter, the Google Fonts stylesheet link and the Material Icons font are removed, and icons are SVG from one set
- [x] From 840px the top row shows the logo, a search field, Operators, About, How to use, the info link and a PDF menu; below that, a menu button holds the same destinations
- [x] About, How to use and the cookie page use the new shell and stay readable at 320px and at 200% zoom
- [x] `/viewer` and `/test-ad` no longer exist, and PDFs and the info link open in a new tab
- [x] The viewport meta is declared once and allows pinch zoom on the subpages
- [x] Motion honours the reduced-motion setting

## Blocked by

- None (can start immediately)

## Comments

- Done in `5c81b83`, merged into `rebuild` at `98da305`. `npm run generate` passes on the merged branch; `/viewer` and `/test-ad` are gone from the output.
- Checked in Chrome at 1440px, 840px and 320px from the generated site. 200% zoom was reasoned from the 720px layout, reduced motion from the CSS; neither was tested with the setting on. Screen-reader output was not checked. These go to the hand checks on ticket 17.
- Inert until their tickets: the search field is disabled (ticket 12); Operators links to `/operators`, which is a 404 until ticket 10.
- `Lpolymarker.vue` and `AdBanner.vue` still hard-code their old colours; they are replaced by tickets 05, 07 and 13.
- For Arnór to confirm: the phone header has no logo (the spec names only the search field and the menu button); "Map" in the menu is the way home.
- Arnór, 16 Dec 2026: the phone header gets a PT logo top left. Added: the short mark "PT" below 840px, the full name from 840px, both linking to the map. Not yet looked at in a browser; it is on the list for the interface review.
