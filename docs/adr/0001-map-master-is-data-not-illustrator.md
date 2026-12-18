# The map's master is data edited in our own editor, not the Illustrator file

Until 2026 the map was an Illustrator drawing exported to a flat SVG every few months, with click polygons hand-aligned over it. The export has no route identities: all route lines sit on one layer, drawn per stretch of road and not per route, so no route or place could be highlighted, selected or linked to its WordPress record. We decided to import the 2026 drawing once into data (segments, places, labels, route badges and notes over a fixed background) and to make that data the master, changed only through the map editor in the WordPress admin. The look stays the one Ingi Gunnar Jóhannsson designed; the editor enforces its rules (grid, 45° angles, calculated corner rounding and parallel offsets).

## Considered options

- **Illustrator stays the master, with one named layer per segment and place.** This keeps the design file with its authors and needs no editor. It was rejected because it depends on Andreas keeping a naming discipline in a file we do not control, and Arnór chose not to ask that of him.
- **The drawing stays an image, with a hit-line hand-traced over every route.** Rejected: every new drawing means re-aligning about 100 lines and 160 polygons, which is the upkeep this rebuild exists to remove.

## Consequences

- The map editor is the largest piece of the project, larger than the public map.
- After the import, the Illustrator file and the site are separate. Changes made in Illustrator do not reach the site.
- Between the public launch and the editor's release, a route change is a hand edit to the data.
- The background (coastline, glaciers) is not editable. Changing it means replacing the imported file.
