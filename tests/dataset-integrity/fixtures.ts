import type { Dataset } from '../../shared/types/dataset'
import type { MapDocument } from '../../shared/types/map-document'

const at = { x: 0, y: 0 }
const textStyle = { font: 'Source Sans 3', size: 10, weight: '400', italic: false, colour: '#000' }

/** A small map and dataset with no faults: two places joined by one bus route. */
export function cleanFixture(): { map: MapDocument; dataset: Dataset } {
  const map: MapDocument = {
    box: { x: 0, y: 0, width: 100, height: 100 },
    background: 'background.svg',
    segments: [
      { id: 's1', geometry: 'M0 0L10 10', style: { kind: 'solid', colour: '#f00' }, routes: ['r1'] },
    ],
    places: [
      { slug: 'a', symbol: { kind: 'dot', position: at }, label: { text: 'A', position: at, alignment: 'start', style: textStyle } },
      { slug: 'b', symbol: { kind: 'dot', position: at }, label: { text: 'B', position: at, alignment: 'start', style: textStyle } },
    ],
    routeBadges: [],
    symbols: [],
    notes: [],
  }
  const dataset: Dataset = {
    version: '1',
    places: [
      { slug: 'a', title: 'A', region: 'north', toursUrl: null },
      { slug: 'b', title: 'B', region: 'north', toursUrl: null },
    ],
    routes: [
      {
        slug: 'r1', number: '1', title: 'A to B', alternativeName: '', start: 'A', end: 'B',
        placeSlugs: ['a', 'b'], operatorSlug: 'op', colour: '#f00', mode: 'bus', oneWay: false,
        priority: 1, website: '', bookingUrl: '', hasTickets: false,
      },
    ],
    operators: [
      { slug: 'op', title: 'Op', description: '', phone: '', website: '', logo: null, colour: '#f00', partner: false, serviceType: 'buses' },
    ],
    serviceTypes: [{ slug: 'buses', name: 'Buses', season: 'All year', prebooking: false, position: 1 }],
    regions: [{ slug: 'north', name: 'North' }],
    ads: [],
    options: { pdfLinks: [], pdfHeading: '', infoLink: { title: '', url: '' } },
  }
  return { map, dataset }
}
