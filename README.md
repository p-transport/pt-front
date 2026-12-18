# PublicTransport.is

An interactive map of scheduled public transport in Iceland: tap a place to see the routes that serve it, a route to see its run, an operator to see everything it runs, and follow a booking link.

The site is Nuxt 4 in TypeScript, generated as static files. Its data comes from WordPress through the plugin in `wordpress/publictransport/`. Requires Node 22 or newer.

## Getting started

```bash
npm install            # also runs nuxt prepare
npm run dev            # http://localhost:3000 (TMPDIR=/tmp npm run dev if it fails on a .sock path)
npm test               # Vitest: the integrity check, selection, search, ads, badge contrast
npm run typecheck
npm run generate       # static site in .output/public
npm run deploy         # generate, then upload over SFTP (deploy.sh)
```

All commands: `docs/agents/commands.md`.

## Environment

| Variable | What it does |
| --- | --- |
| `NUXT_PUBLIC_API_BASE_URL` | WordPress REST base. Default `https://wp.publictransport.is/wp-json`; locally `http://localhost:10024/wp-json`. |
| `GOOGLE_ANALYTICS_ID` | GA4 measurement ID (`G-…`). Empty means analytics is off. |
| `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_PATH`, `DEPLOY_PORT`, `DEPLOY_PASSWORD` | Where `npm run deploy` uploads. See `.env.example`. |

## How it fits together

- **WordPress** holds the places, routes, operators, service types, regions, ads and the navigation links. The plugin serves them in one response, `GET /pt/v2/dataset`.
- **The build** reads that dataset, checks it against the map, embeds it and generates a page for every place, route and operator (`modules/dataset.ts`). If WordPress cannot be reached it uses the saved copy in `tests/fixtures/dataset.json` and says so.
- **In the browser** the site fetches the dataset again on load, so a WordPress save shows without a deploy.
- **The map** is `data/map-document.json` (segments, places, badges, symbols, notes) drawn as SVG over `public/map/background.svg`. It is imported from the Illustrator PDF in `map-source/`. How to change it: `docs/map-update-process.md`.

`CLAUDE.md` has the details for developers; `CONTEXT.md` the domain words; `DESIGN.md` the interface decisions; `ANALYTICS.md` the analytics events.

## Addresses

| Address | Shows |
| --- | --- |
| `/` | The map |
| `/place/{slug}` | A place and the routes that serve it |
| `/route/{slug}` | A route and its places in order |
| `/?stretch={segment id}` | The routes on a stretch several routes share |
| `/operators` | All operators by service type |
| `/operator/{slug}` | An operator and its routes |
| `/about`, `/howtouse` | Content pages from WordPress |
| `/cookies` | Cookie policy and settings |

Any map address takes `?modes=bus,ferry,flight` for the mode filter.
