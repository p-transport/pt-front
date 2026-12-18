# 16: Lock the fonts and settle label positions

Status: done

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

The map on the site reads like the source drawing. A side-by-side render of the imported map against the source PDF, with the real place names, confirms the font mapping, and labels that collide in the new fonts are moved.

## Acceptance criteria

- [x] A side-by-side render of the imported map and the source PDF exists for Arnór to judge
- [x] Each source cut (Myriad Pro Regular, Bold, Condensed, Bold Condensed, Semibold Italic; Franklin Gothic Book, Medium Italic) has a named stand-in
- [x] Arnór has approved the mapping, or named the cuts to change
- [x] No label overlaps another label, a symbol or a badge at whole-map zoom
- [x] The Type row of `DESIGN.md` records the locked mapping

## Blocked by

- 02: Tokens, fonts and the app shell
- 06: Tag segments and places

## Comments

- Started 2026-12-16 while ticket 06 is built and merged but still open for Arnór's route review. That review can change which routes a segment or place carries, not where labels sit or which fonts they use, so this ticket does not wait for it.
- Built in `0831364` and `75eb950`, merged into `rebuild` (2026-12-16). On the merged branch: `npm test` 77 passed, `npm run typecheck` clean, `npm run generate` succeeds with no `dev/` or `api/` paths and no PDF in the output, and `npm run import-map` leaves `data/` and `public/map/` unchanged.
- The side-by-side is `/dev/fonts` on the dev server (seen at 1290px): print map beside website map, eight regions, an overlay with a fade slider, the font table and "Find overlaps".
- Proposed mapping, in `shared/utils/map-fonts.ts`, with how wide the stand-in sets the source's words (1.00 = same): Myriad Pro Regular → Source Sans 3 Regular (0.97); Myriad Pro Bold → Source Sans 3 Bold (0.98); Myriad Pro Condensed → Open Sans Condensed Regular at 75% width (1.10); Myriad Pro Bold Condensed → Open Sans Condensed Bold at 75% width (1.11); Myriad Pro Semibold Italic → Source Sans 3 Semibold Italic (1.00); Franklin Gothic Book → Libre Franklin Regular (1.11); Franklin Gothic Medium Italic → Libre Franklin Semibold Italic (about 1.1; Medium Italic looked lighter than the source).
- The import stops on a source cut with no stand-in. No new test seam (the spec agrees none here); open for Arnór whether the mapping lookup or the re-import identity should become tests.
- Overlaps at whole-map zoom, measured per glyph in the browser: 7 before plus 2 touching; nine labels and notes moved with a new `offset` field (the only change to `data/map-document.json`); 0 after. 11 pairs sit under 0.75pt apart without touching, most as tight in the source.
- Waiting on Arnór: approval of the mapping, then the `DESIGN.md` Type row. The ticket stays `claimed` until then.
- Not verified: phone widths and phone zoom levels.
- Three points in the mapping for Arnór to judge on `/dev/fonts`, each with the implementer's recommendation: (1) place names (Libre Franklin) and larger towns (Open Sans Condensed Bold) set about 11% wider than print; recommended to accept, the overlaps are fixed. (2) Notes in Libre Franklin Semibold Italic, where the spec implies Medium Italic; recommended Semibold, Medium looked lighter than print. (3) Larger towns in Open Sans Bold at 75% width as the spec says, or Semibold (about 4% wider than print instead of 11%, but lighter); recommended Bold.
- `DESIGN.md` Type row to write once approved: "Map labels, locked after a side-by-side render against the June 2026 print PDF with the real place names (`/dev/fonts`): Myriad Pro Regular → Source Sans 3 Regular; Myriad Pro Bold → Source Sans 3 Bold; Myriad Pro Condensed → Open Sans Regular at 75% width; Myriad Pro Bold Condensed → Open Sans Bold at 75% width; Myriad Pro Semibold Italic → Source Sans 3 Semibold Italic; Franklin Gothic Book → Libre Franklin Regular; Franklin Gothic Medium Italic → Libre Franklin Semibold Italic. Labels that collide in these widths are moved by hand (`offset` in the map document). Interface: Source Sans 3; Inter is dropped. All SIL Open Font License, self-hosted." Where: `app/assets/css/tokens.css`, `shared/utils/map-fonts.ts`, font files in `public/fonts`. Status: locked.
- Arnór, 2026-12-16: "the fonts look fine, approved". The mapping is locked as built, including the three points above, and the `DESIGN.md` Type row now records it.
