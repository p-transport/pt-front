# 07: Checks and docs

Status: ready-for-agent

## Parent

`.scratch/tourdesk-tours/spec.md`

## What to build

The cards are checked by hand the way travellers will use them, and the docs describe the new parts.

## Acceptance criteria

- [ ] The ten routes that link to TourDesk today checked against TourDesk's own pages: each card opens the right ticket
- [ ] Route and place panels checked at 320, 390, 840 and 1290 px, by keyboard, at simulated 200% zoom, with TourDesk unreachable (key removed) and with photos not yet copied
- [ ] `CLAUDE.md`, `CONTEXT.md` (ticket, tour, pick) and `docs/agents/commands.md` updated; the plan marked built
- [ ] Phase 1 ticket 18 notes that production needs `PT_TOURDESK_API_KEY` in `wp-config.php`, the migration and the photo folder
- [ ] Code review and interface review run; findings fixed or listed

## Blocked by

- 04: Ticket and tour cards in the panels
- 06: Save the approved data to WordPress

## Comments
