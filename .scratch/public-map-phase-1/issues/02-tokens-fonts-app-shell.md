# 02: Tokens, fonts and the app shell

Status: ready-for-agent

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

A visitor opening About, How to use or the cookie page sees the new look from `DESIGN.md`: the neutral interface, Source Sans 3, solid surfaces and the new navigation. PDFs and the info link open in a new tab.

## Acceptance criteria

- [ ] One token file holds colour, type, spacing, radius, elevation and motion tokens, and components use semantic tokens only
- [ ] Source Sans 3, Open Sans (with its width axis) and Libre Franklin are self-hosted and render þ, ð, æ, ö and the acute vowels in every loaded weight and style
- [ ] Inter, the Google Fonts stylesheet link and the Material Icons font are removed, and icons are SVG from one set
- [ ] From 840px the top row shows the logo, a search field, Operators, About, How to use, the info link and a PDF menu; below that, a menu button holds the same destinations
- [ ] About, How to use and the cookie page use the new shell and stay readable at 320px and at 200% zoom
- [ ] `/viewer` and `/test-ad` no longer exist, and PDFs and the info link open in a new tab
- [ ] The viewport meta is declared once and allows pinch zoom on the subpages
- [ ] Motion honours the reduced-motion setting

## Blocked by

- None (can start immediately)
