# 11: Mode filter

Status: ready-for-agent

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

A traveller switches bus, ferry or flight off and on. The map dims the segments that do not match and the lists drop the entries that do not match.

## Acceptance criteria

- [ ] Three toggles filter by bus, ferry and flight, and each shows its pressed state
- [ ] Segments and symbols of a switched-off mode dim on the map
- [ ] Route lists in every panel hide routes of a switched-off mode
- [ ] The filter state is kept in the address and survives a reload and a shared link
- [ ] Selection logic is tested with the filter on for each selection kind that exists when this ticket is built

## Blocked by

- 07: Place selection and the panel

## Comments

- Arnór, 16 Dec 2026: a car ferry is different from a ferry, and the dataset now has `carFerry` as its own mode. The spec's filter has three choices (bus, ferry, flight). Open for Arnór before this ticket starts: does the ferry choice cover car ferries, or does the filter get a fourth choice?
- Arnór, 16 Dec 2026: answered. The filter keeps three choices and "Ferry" covers passenger ferries and car ferries. Route lists still label a car ferry as a car ferry.
