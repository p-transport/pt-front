# 14: Generated pages and live data refresh

Status: done

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

A search engine or a shared link reaches a real page for every place, route and operator, with its own title, description and content. The maintainer saves a change in WordPress and visitors see it without a deploy.

## Acceptance criteria

- [x] Generation produces a page for the home page, every place, every route, the operator list, every operator and the content pages
- [x] Each generated page has its own title and description and contains the panel's content in its HTML
- [x] The map renders in the browser and the page stays usable while it does
- [x] The dataset is embedded at build; on load the site fetches it again and replaces the embedded copy when the version differs
- [x] If that fetch fails, the site keeps the embedded copy and shows no error
- [x] An address with no generated page shows the item when the fresh dataset has it
- [x] An address for nothing in the dataset shows "This page doesn't exist." with a link to the map
- [x] The existing deploy command still deploys the site

## Blocked by

- 09: Route selection
- 10: Operators

## Comments

- Built in `14a7a61`, merged into `rebuild` in `103a3d1` (2026-12-16). On the merged branch: `npm test` 77 passed, `npm run typecheck` clean, `npm run generate` against local WordPress succeeds with 158 place, 77 route and 34 operator pages, each with its own title and description, and no `dev/` or `api/` paths.
- `modules/dataset.ts` replaces `modules/map-integrity.ts`: the build reads `{apiBaseUrl}/pt/v2/dataset` (`NUXT_PUBLIC_API_BASE_URL`, default production WordPress), runs the integrity check on it and generates the pages. `ssr` is on; the map draws in the browser only. The full-page loading spinner is removed.
- The implementer checked refresh, a failed fetch, a new item's address and unknown addresses through a local stand-in for the endpoint. No new tests: none of this sits at an agreed seam.
- Not verified: an actual deploy (`deploy.sh` is unchanged); whether the Apache host honours `ErrorDocument 404 /404.html` in `public/.htaccess` and how it treats `/place/x` without the trailing slash; whether production WordPress allows cross-origin requests to `pt/v2`; phone widths. These go to ticket 17's hand checks and ticket 18.
- Until cutover production has no `pt/v2`, so a default build embeds `tests/fixtures/dataset.json` with a warning and the refresh on load gets a 404, which it ignores.
- A new item answers with HTTP 404 (through `404.html`) until the next deploy generates its page; visitors still see it.
- Open for Arnór: (1) when the build cannot read the dataset it embeds the saved fixture and warns; the implementer recommends making that a failure once production serves `pt/v2` (ticket 18). (2) Whether the refresh rule (replace when the version differs, keep on failure) gets a unit-test seam; the implementer recommends yes.
