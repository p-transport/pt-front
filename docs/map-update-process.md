# Changing the map

How the map and its data are changed in phase 1. The map editor replaces most of this in phase 2 (ADR-0001).

There are two sources:

- **The map document**, `data/map-document.json`, and the background, `public/map/background.svg`. They live in this repo and reach the site with a deploy.
- **WordPress**: places, routes, operators, service types, regions, ads and the navigation links. A save there reaches the site without a deploy, because the site fetches the dataset on load. New places, routes and operators get their own generated page at the next deploy.

The two meet on slugs: a segment, badge or symbol names route slugs and a place on the map names a place slug. The integrity check keeps them in step.

## A route or a place changes in WordPress

1. Edit it in wp-admin.
2. If it changes what the map shows, edit the map document to match: the `routes` list of each segment the route runs on, the `route` of its badges and symbols, or the `slug` of a place. The tagging page (below) does this without hand-editing JSON.
3. Save the dataset the tests use, from the local WordPress:

   ```bash
   curl -s http://localhost:10024/wp-json/pt/v2/dataset | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>process.stdout.write(JSON.stringify(JSON.parse(s),null,2)+"\n"))' > tests/fixtures/dataset.json
   ```

4. Run `npm test`. Fix any integrity fault, or, when the fault is intended (a route with no line on the map, say), list it with a reason in `data/known-integrity-faults.json`.
5. Deploy.

## A new drawing arrives

1. Put the PDF with live text in `map-source/` and point the import at it with `--pdf`, or replace the default path in `scripts/import-map/index.mts`.
2. Run `npm run import-map`. It writes the draft map document and the background, keeps the tagging and the hand-moved labels of the document it replaces wherever the drawing is unchanged, and prints the place labels it could not match and the tagging it could not carry over. It stops on a font it has no open stand-in for: add one in `shared/utils/map-fonts.ts`.
3. Tag what is new on the tagging page and check the labels on the font page (below).
4. Run `npm test` and look at the site with `npm run dev`.

## The development pages

Run `npm run dev` (or `TMPDIR=/tmp npm run dev`). These pages exist in development only.

- `/dev/map-import`: the draft drawn over the background, to check an import.
- `/dev/tagging`: assign routes to segments, badges and symbols, and confirm or correct which place each label is. It saves `data/map-document.json`. Notes on uncertain assignments are in `data/map-review-notes.json`.
- `/dev/review`: one route at a time on the map, with its listed places, for a yes, no or not-sure answer. Answers are saved in `data/map-review-answers.json`.
- `/dev/fonts`: the source PDF beside the map as the site draws it. "Find overlaps" lists the labels and notes that overlap something.

## Moving a label

When a label or note overlaps in the site's fonts, give it an `offset` (`{ "x": …, "y": … }`, in drawing units) in `data/map-document.json`, then run "Find overlaps" again. Re-imports keep offsets.

## The integrity check

`npm test` and every build check the map document against the dataset: a segment naming a route that does not exist, a route with no segment and no symbol, a place in the dataset with no place on the map or the reverse, a route listing an unknown place, a route with no operator, an operator with no service type. Any fault fails, unless it is in `data/known-integrity-faults.json` with a reason; a listed fault that no longer occurs fails too, so remove an entry once its fault is fixed.

## The WordPress plugin

The plugin, `wordpress/publictransport/`, is the code for the content types, their fields and the dataset endpoint. Change it in this repo; the local site at `~/Local Sites/pt` runs it through a link. After moving that link, restart the site or PHP keeps running the old path.

Data changes that production needs too, such as renaming, merging or deleting routes, go in a migration rather than being made by hand: a function hooked to `init` that does its work once and then sets its own option, as in `includes/cleanup.php` (`pt_migration_cleanup`) and `includes/ads.php` (`pt_migration_ads`). A migration must be safe to run on production's data, so check what it finds before it changes it. Take a database dump before running a new one locally.

How the plugin reaches production is not settled yet (the spec's open question 1).
