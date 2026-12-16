# 16: Lock the fonts and settle label positions

Status: claimed

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

The map on the site reads like the source drawing. A side-by-side render of the imported map against the source PDF, with the real place names, confirms the font mapping, and labels that collide in the new fonts are moved.

## Acceptance criteria

- [ ] A side-by-side render of the imported map and the source PDF exists for Arnór to judge
- [ ] Each source cut (Myriad Pro Regular, Bold, Condensed, Bold Condensed, Semibold Italic; Franklin Gothic Book, Medium Italic) has a named stand-in
- [ ] Arnór has approved the mapping, or named the cuts to change
- [ ] No label overlaps another label, a symbol or a badge at whole-map zoom
- [ ] The Type row of `DESIGN.md` records the locked mapping

## Blocked by

- 02: Tokens, fonts and the app shell
- 06: Tag segments and places

## Comments

- Started 2026-12-16 while ticket 06 is built and merged but still open for Arnór's route review. That review can change which routes a segment or place carries, not where labels sit or which fonts they use, so this ticket does not wait for it.
