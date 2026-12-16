// The title and description of each page on the map, which generation writes
// into its HTML for search engines and shared links (spec, "Site").
import type { Panel } from '~~/shared/utils/selection'
import type { RouteMode } from '~~/shared/types/dataset'

const SITE = 'PublicTransport.is'
const ORIGIN = 'https://www.publictransport.is'
const HOME_DESCRIPTION = 'An interactive map showing public transport options in and around Iceland.'

const modeName: Record<RouteMode, string> = { bus: 'bus', ferry: 'ferry', carFerry: 'car ferry', flight: 'flight' }
const routes = (n: number) => `${n} ${n === 1 ? 'route' : 'routes'}`
const plain = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
const clip = (text: string, max = 160) => text.length <= max ? text : `${text.slice(0, max - 1).replace(/\s+\S*$/, '')}…`

export interface PageMeta {
  title: string
  description: string
  url: string
}

export function pageMeta(panel: Panel | null, path: string): PageMeta {
  const url = `${ORIGIN}${path.replace(/\/+$/, '') || '/'}`
  const page = (name: string, description: string) => ({ title: `${name} | ${SITE}`, description: clip(description), url })

  switch (panel?.kind) {
    case 'place': {
      const n = panel.routes.length + panel.hiddenByFilter
      return page(panel.title, n
        ? `${routes(n)} serve ${panel.title}, Iceland. See who runs each one and where to book.`
        : `No scheduled routes stop at ${panel.title}, Iceland.`)
    }
    case 'route': {
      const name = `${panel.number ? `${panel.number} ` : ''}${panel.start} – ${panel.end}`
      const by = panel.operator ? `, run by ${panel.operator.title}` : ''
      const stops = panel.places.length ? ` Stops: ${panel.places.map(p => p.title).join(', ')}.` : ''
      return page(name, `${name}: a ${panel.oneWay ? 'one-way ' : ''}${modeName[panel.mode]} route in Iceland${by}.${stops}`)
    }
    case 'operator': {
      const n = panel.routes.length + panel.hiddenByFilter
      const about = plain(panel.description)
      return page(panel.title, about || (n
        ? `${panel.title} runs ${routes(n)} in Iceland. See them on the map, with contact details and where to book.`
        : `${panel.title}: contact details and website.`))
    }
    case 'operators':
      return page('Operators', 'Every public transport operator in Iceland, grouped by service type, with when each runs and whether to book ahead.')
    case 'stretch':
      return page('Routes on this stretch', HOME_DESCRIPTION)
    case 'notFound':
      return page('Page not found', HOME_DESCRIPTION)
    default:
      return { title: SITE, description: HOME_DESCRIPTION, url }
  }
}
