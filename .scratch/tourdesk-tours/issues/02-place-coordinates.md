# 02: Propose place coordinates

Status: ready-for-agent

## Parent

`.scratch/tourdesk-tours/spec.md`

## What to build

An agent proposes a latitude and longitude for every place in the dataset, as the spec's "Proposals and review" says, and writes them to `wordpress/publictransport/data/place-coordinates.json`.

## Acceptance criteria

- [ ] Every place slug in `tests/fixtures/dataset.json` has an entry with `lat`, `lng`, `source`, `confidence` and `status: proposed`, or an entry saying why none was found
- [ ] Every point lies inside Iceland's bounding box (63.2–66.6 N, 13.4–24.6 W) or the entry explains why not
- [ ] Places that share a name, crossroads and farm stops carry a note on how the point was chosen; their confidence is not `high` unless a source names the stop itself
- [ ] Nominatim was called at most once a second with a generic user agent, and no personal details were sent
- [ ] A short summary on this ticket: counts per confidence, and the places Arnór should look at first

## Blocked by

None

## Comments
