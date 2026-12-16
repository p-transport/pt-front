# DESIGN

Updated: 2026-12-16 · Agreed by: Arnór, 2026-12-16 · Status: agreed

These decisions describe the rebuilt site. Files marked "planned" do not exist yet; the current code still uses Inter, `--primary` and frosted-glass surfaces.

## Floor

Holds on every screen. Raising it is fine; lowering it needs an ADR.

- **Accessibility:** WCAG 2.2 AA, as `better-accessibility` defines it
- **Typography:** the exact values `better-typography` marks as findings
- **Motion:** reduced motion honored, as `better-accessibility` and `better-ui` define it
- **Raised for this project:** none

## Decisions

| Decision | Choice | Lives in | Status |
| --- | --- | --- | --- |
| Languages | English only in v1, `lang="en"`. Place names always in Icelandic spelling; search accepts both spellings. Interface copy in one file so Icelandic and German can follow. The map's label language is an input to the build, so a second language is a second label set. | Copy file (planned), `nuxt.config.ts` | settled |
| Register | Product UI | n/a | settled |
| Viewports | Mobile-first from 320px. Phone: full-screen map with a draggable bottom sheet. From about 840px: side panel beside the map (supporting pane), visible top navigation, visible search field, zoom buttons. | Tailwind config | settled |
| Color | Neutral interface: one pure grey ramp, near-black for the one primary action per view. Color is reserved for the map and operator badges. Red only in the logo. Semantic tokens over primitives. No dark mode: the map drawing is designed for a light background. | `app/assets/css/tokens.css` (planned) | settled |
| Type | Map labels, locked after a side-by-side render against the June 2026 print PDF with the real place names (`/dev/fonts`): Myriad Pro Regular → Source Sans 3 Regular; Myriad Pro Bold → Source Sans 3 Bold; Myriad Pro Condensed → Open Sans Regular at 75% width; Myriad Pro Bold Condensed → Open Sans Bold at 75% width; Myriad Pro Semibold Italic → Source Sans 3 Semibold Italic; Franklin Gothic Book → Libre Franklin Regular; Franklin Gothic Medium Italic → Libre Franklin Semibold Italic. Labels that collide in these widths are moved by hand (`offset` in the map document). Interface: Source Sans 3; Inter is dropped. All SIL Open Font License, self-hosted. | `app/assets/css/tokens.css`, `shared/utils/map-fonts.ts`, font files in `public/fonts` | locked |
| Spacing | 4px-based scale (4, 8, 12, 16, 24, 32, 48, 64). Subpage text column capped at its measure. | `app/assets/css/tokens.css` (planned) | settled |
| Surfaces | Solid white surfaces, no frosted glass. One elevation scale (panel, menu, dialog), a small radius scale, SVG icons from a single set in place of the Material Icons font. Transport symbols on the map come from the map drawing. | `app/assets/css/tokens.css`, icon package (planned) | settled |
| Motion | Restrained: the map glides to a selection, the panel slides, highlights fade. Cross-fade only under reduced motion. | `app/assets/css/tokens.css` (planned) | settled |
| UI voice | Plain English, sentence case, "you" address, verb-first buttons, no exclamation marks. No `PRODUCT.md` exists; this row is the voice until one does. | Copy file (planned) | settled |
| Components | Own Vue components on Tailwind, no component library, no Figma file. One token file imported by both the public site and the map editor. | `app/components/`, `app/assets/css/tokens.css` (planned) | settled |

## Changes

- 2026-12-16: First version, written during the rebuild planning session.
