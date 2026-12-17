// The response of `GET /pt/v2/dataset`. Field list follows the phase 1 spec
// ("Dataset and the WordPress plugin"). Every list is an array, never null.

/** A car ferry is its own mode: it is drawn and labelled differently from a passenger ferry. */
export type RouteMode = 'bus' | 'ferry' | 'carFerry' | 'flight'

export interface DatasetPlace {
  slug: string
  title: string
  /** Region slug. */
  region: string
  /** Link to tours around the place, when the site has one. */
  toursUrl: string | null
}

export interface DatasetRoute {
  slug: string
  number: string
  title: string
  alternativeName: string
  start: string
  end: string
  /** Place slugs in the order the route serves them. */
  placeSlugs: string[]
  /** Operator slug. */
  operatorSlug: string
  /** The route's own colour, or its operator's colour when it has none. */
  colour: string
  mode: RouteMode
  oneWay: boolean
  priority: number
  website: string
  bookingUrl: string
  /** Whether the route has TourDesk ticket ids, so the panel can reserve room for its tickets. */
  hasTickets: boolean
}

export interface DatasetOperator {
  slug: string
  title: string
  description: string
  phone: string
  website: string
  logo: string | null
  colour: string
  partner: boolean
  /** Service type slug. */
  serviceType: string
}

export interface DatasetServiceType {
  slug: string
  name: string
  /** When it runs, such as "All year"; empty when not stated. */
  season: string
  /** Whether travellers book ahead: "with" or "without" pre-booking, or null when not stated. */
  prebooking: 'with' | 'without' | null
  /** Order in the operator list, lower first. */
  position: number
}

export interface DatasetRegion {
  slug: string
  name: string
}

export interface DatasetAd {
  /** The ad's own slug: what a closed ad is remembered by, and what analytics reports. */
  slug: string
  title: string
  text: string
  link: string
  image: string | null
  /** Region slug, when the ad is for one region. */
  region: string | null
  /** Place slug, when the ad is for one place. */
  place: string | null
}

export interface DatasetOptions {
  pdfLinks: { title: string; url: string }[]
  pdfHeading: string
  /** The navigation's info link, with the label WordPress stores for it. */
  infoLink: { title: string; url: string }
}

export interface Dataset {
  /** Changes whenever any of the content changes. */
  version: string
  places: DatasetPlace[]
  routes: DatasetRoute[]
  operators: DatasetOperator[]
  serviceTypes: DatasetServiceType[]
  regions: DatasetRegion[]
  /** Active ads only. */
  ads: DatasetAd[]
  options: DatasetOptions
}
