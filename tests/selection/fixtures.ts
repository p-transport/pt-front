import type { Dataset, DatasetRoute } from '../../shared/types/dataset'
import type { MapDocument, MapPlace, MapSegment } from '../../shared/types/map-document'

const at = { x: 0, y: 0 }
const textStyle = { font: 'Myriad Pro', size: 10, weight: '400', italic: false, colour: '#000' }

const place = (slug: string, text: string): MapPlace => ({
  slug,
  symbol: { kind: 'stop', position: at, geometry: 'M0 0', strokeWidth: 1 },
  label: { text, position: at, alignment: 'start', style: textStyle },
})

const segment = (id: string, routes: string[]): MapSegment => ({
  id,
  geometry: 'M0 0L10 10',
  style: { kind: 'solid', colour: '#000', width: 2 },
  routes,
})

const route = (r: Partial<DatasetRoute> & Pick<DatasetRoute, 'slug' | 'number' | 'start' | 'end' | 'placeSlugs' | 'operatorSlug'>): DatasetRoute => ({
  title: `${r.number} ${r.start} - ${r.end}`,
  alternativeName: '',
  colour: '#dd3333',
  mode: 'bus',
  oneWay: false,
  priority: 5,
  website: '',
  bookingUrl: '',
  hasTickets: false,
  ...r,
})

/**
 * A small part of the west: Borgarnes is served by a bus to Reykjavík and a
 * bus to Búðardalur, Reykjavík also by a flight to Ísafjörður; Hraunfossar has
 * no routes but a tours link. Westfjords Adventures runs no routes.
 */
export function westFixture(): { map: MapDocument; dataset: Dataset } {
  const map: MapDocument = {
    box: { x: 0, y: 0, width: 100, height: 100 },
    background: 'background.svg',
    segments: [
      segment('seg-reykjavik-borgarnes', ['57']),
      segment('seg-borgarnes-budardalur', ['65']),
      segment('seg-borgarnes-north', ['57']),
      segment('seg-akranes', ['ferry-akranes']),
    ],
    places: [
      place('reykjavik', 'Reykjavík'),
      place('borgarnes', 'Borgarnes'),
      place('budardalur', 'Búðardalur'),
      place('isafjordur', 'Ísafjörður'),
      place('akranes', 'Akranes'),
      place('hraunfossar', 'Hraunfossar'),
    ],
    routeBadges: [],
    symbols: [],
    notes: [],
  }
  const dataset: Dataset = {
    version: '1',
    places: [
      { slug: 'reykjavik', title: 'Reykjavík', region: 'capital', toursUrl: 'https://tours.example/reykjavik' },
      { slug: 'borgarnes', title: 'Borgarnes', region: 'west', toursUrl: null },
      { slug: 'budardalur', title: 'Búðardalur', region: 'west', toursUrl: null },
      { slug: 'isafjordur', title: 'Ísafjörður', region: 'westfjords', toursUrl: null },
      { slug: 'akranes', title: 'Akranes', region: 'west', toursUrl: null },
      { slug: 'hraunfossar', title: 'Hraunfossar', region: 'west', toursUrl: 'https://tours.example/hraunfossar' },
    ],
    routes: [
      route({ slug: '65', number: '65', start: 'Borgarnes', end: 'Búðardalur', placeSlugs: ['borgarnes', 'budardalur'], operatorSlug: 'straeto' }),
      route({ slug: '57', number: '57', start: 'Reykjavík', end: 'Akureyri', placeSlugs: ['reykjavik', 'borgarnes'], operatorSlug: 'straeto' }),
      route({
        slug: 'flight-isafjordur', number: 'NRI', start: 'Reykjavík', end: 'Ísafjörður', placeSlugs: ['reykjavik', 'isafjordur'],
        operatorSlug: 'icelandair', colour: '#1B61AA', mode: 'flight', priority: 4, bookingUrl: 'https://book.example/nri',
      }),
    ],
    operators: [
      {
        slug: 'straeto', title: 'Strætó', description: 'Buses around the capital area and across the country.', phone: '540 2700', website: 'https://www.straeto.is', logo: null, colour: '#dd3333', partner: false, serviceType: 'buses',
      },
      {
        slug: 'westfjords-adventures', title: 'Westfjords Adventures', description: 'Tours from Patreksfjörður.', phone: '+354 456 5006',
        website: 'https://westfjordsadventures.example', logo: 'https://cdn.example/westfjords-adventures.png', colour: '#A88BBC', partner: true, serviceType: 'buses',
      },
      { slug: 'icelandair', title: 'Icelandair', description: '', phone: '', website: '', logo: null, colour: '#1B61AA', partner: false, serviceType: 'flights' },
    ],
    serviceTypes: [
      { slug: 'buses', name: 'Buses', season: 'All year', prebooking: 'without', position: 1 },
      { slug: 'flights', name: 'Flights', season: 'All year', prebooking: 'with', position: 2 },
    ],
    regions: [],
    ads: [],
    options: { pdfLinks: [], pdfHeading: '', infoLink: { title: '', url: '' } },
  }
  return { map, dataset }
}
