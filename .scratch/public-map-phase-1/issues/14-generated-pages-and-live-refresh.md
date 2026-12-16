# 14: Generated pages and live data refresh

Status: ready-for-agent

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

A search engine or a shared link reaches a real page for every place, route and operator, with its own title, description and content. The maintainer saves a change in WordPress and visitors see it without a deploy.

## Acceptance criteria

- [ ] Generation produces a page for the home page, every place, every route, the operator list, every operator and the content pages
- [ ] Each generated page has its own title and description and contains the panel's content in its HTML
- [ ] The map renders in the browser and the page stays usable while it does
- [ ] The dataset is embedded at build; on load the site fetches it again and replaces the embedded copy when the version differs
- [ ] If that fetch fails, the site keeps the embedded copy and shows no error
- [ ] An address with no generated page shows the item when the fresh dataset has it
- [ ] An address for nothing in the dataset shows "This page doesn't exist." with a link to the map
- [ ] The existing deploy command still deploys the site

## Blocked by

- 09: Route selection
- 10: Operators
