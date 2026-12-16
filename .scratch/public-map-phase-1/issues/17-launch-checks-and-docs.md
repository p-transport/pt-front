# 17: Launch checks and docs

Status: ready-for-agent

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
