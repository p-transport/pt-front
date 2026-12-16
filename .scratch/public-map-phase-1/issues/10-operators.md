# 10: Operators

Status: ready-for-agent

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

A traveller opens Operators and sees every operator grouped by service type, each group saying when it runs and whether to book ahead. Opening an operator shows its description, phone, website and routes, with all its lines highlighted on the map.

## Acceptance criteria

- [ ] Each service type has a season text, a pre-booking flag and a position in WordPress, and the dataset returns them
- [ ] `/operators` lists operators grouped by service type in the set order, each group headed by its name, season and pre-booking line
- [ ] Each operator row shows its line colour and its number of routes
- [ ] `/operator/{slug}` shows the description, phone, website, logo when one exists, and the operator's routes
- [ ] All the operator's segments are highlighted and the rest dims
- [ ] An operator with no routes shows its details and "No routes listed."
- [ ] The operator page links back to the operator list
- [ ] The operator's name in a place or route panel links to its page
- [ ] Arnór has decided, for each zero-route entry in the operator list, whether it becomes a route, stays an operator or is deleted, and the data reflects it
- [ ] Selection logic is tested for: an operator and an operator with no routes

## Blocked by

- 07: Place selection and the panel

## Comments

- Arnór, 16 Dec 2026, on the uncategorized operators: a new service type "Scheduled Tourist Buses" (as on the printed map, where it reads "Summer only, with pre-booking") holds Highland bus, TREX, Southcoast Adventure and Mývatn Tours. Teitur goes to "Scheduled Public Buses". TourDesk is removed from the operators. Applied to the local WordPress (TourDesk is in the trash, not deleted) and the fixture is refreshed (version `7ae47e75e8d4`). Production WordPress still needs the same three changes at or before cutover.
- "Uncategorized" is WordPress's default category; the endpoint leaves it out when no operator is filed under it.
- Arnór, 16 Dec 2026:
  - Zero-route entries: decided, and carried out in ticket 08's migration (six route-named operators deleted, Brjánslækur - Patreksfjörður - Látrabjarg becomes a route of Westfjords Adventures, Akranesstrætó stays with "No routes listed.").
  - Pre-booking has three states: with, without, not stated. Headings read "Summer only, with pre-booking", "All year, without pre-booking", or the season alone when not stated. This changes the spec's "pre-booking flag".
  - The service type order is the draft: Scheduled Public Buses, Scheduled Tourist Buses, Passenger Ferries, Scheduled Ferries, Domestic Flights, Keflavik Airport Transfers, Blue Lagoon Transfers, Guided tours.
  - The four service types without a season text stay empty; their headings show the name alone.
