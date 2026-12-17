// Ticket and tour cards (spec, "Site"): checks an answer from the plugin's
// `pt/v2/tours` endpoint and picks what a route's or place's panel shows.
// Pure, with the random source passed in, so the tests can fix the order.

/** One ticket or tour as the endpoint gives it. `price` and `duration` are TourDesk's formatted text. */
export type TourCard = { id: string; title: string; vendor: string; price: string; duration: string; url: string; photo: string | null }

/** The endpoint's answer: a route's tickets and the tours near it, or a place's tours. */
export type ToursAnswer = { tickets: TourCard[]; tours: TourCard[] }

const TEXT_FIELDS = ['id', 'title', 'vendor', 'price', 'duration', 'url'] as const

/** At most this many of each list show in a panel. */
const MAX_TICKETS = 4
const MAX_TOURS = 3

function isCard(value: unknown): value is TourCard {
  if (typeof value !== 'object' || value === null) return false
  const card = value as Record<string, unknown>
  return TEXT_FIELDS.every(f => typeof card[f] === 'string') && (card.photo === null || typeof card.photo === 'string')
}

/** Whether an answer is `{ tickets, tours }` with every card whole. */
export function isToursAnswer(value: unknown): value is ToursAnswer {
  if (typeof value !== 'object' || value === null) return false
  const { tickets, tours } = value as Record<string, unknown>
  return Array.isArray(tickets) && Array.isArray(tours) && tickets.every(isCard) && tours.every(isCard)
}

/** Whether a link is https on tourdesk.is or a subdomain of it. */
export function onTourDesk(url: string): boolean {
  try {
    const { protocol, hostname } = new URL(url)
    return protocol === 'https:' && (hostname === 'tourdesk.is' || hostname.endsWith('.tourdesk.is'))
  } catch {
    return false
  }
}

/**
 * The link for "See all on TourDesk": `url` when it is on TourDesk and not a
 * single ticket's page (`/Tour/Item/…`), which would only open a card again.
 */
export function seeAllUrl(url: string | null): string | null {
  if (!url || !onTourDesk(url)) return null
  return /^\/tour\/item\//i.test(new URL(url).pathname) ? null : url
}

/** A Fisher–Yates shuffle drawing from `random`, which returns a number in [0, 1). */
function shuffled<T>(items: T[], random: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

/**
 * What a panel shows: the cards whose link is on TourDesk, each once (a
 * ticket is not repeated among the tours), shuffled, at most 4 tickets and
 * 3 tours.
 */
export function panelCards(answer: ToursAnswer, random: () => number): ToursAnswer {
  const seen = new Set<string>()
  const pick = (cards: TourCard[], max: number) => shuffled(cards.filter((c) => {
    if (seen.has(c.id) || !onTourDesk(c.url)) return false
    seen.add(c.id)
    return true
  }), random).slice(0, max)
  return { tickets: pick(answer.tickets, MAX_TICKETS), tours: pick(answer.tours, MAX_TOURS) }
}
