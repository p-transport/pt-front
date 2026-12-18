// Development only: cards for ticket ids, asked of TourDesk's TourSearch with
// the key from `.env`. Read-only: TourSearch is the only call. The key goes in
// the request header and nowhere else; errors name no header or body. Answers
// are kept in memory for as long as the dev server runs.

import { onTourDesk, type TourCard } from '../../shared/utils/tour-cards'

const SEARCH_URL = 'https://api.tourdesk.io/api/v1.0/TourSearch'
const PAGE_SIZE = 50

/** Each id asked about: its card, or null when TourDesk does not return it. */
const cache = new Map<string, TourCard | null>()

export const isTicketId = (id: unknown): id is string => typeof id === 'string' && /^\d+-\d+$/.test(id)

const text = (value: unknown) => (typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '')

async function search(ids: string[]): Promise<void> {
  const key = process.env.TOURDESK_API_KEY
  if (!key) throw new Error('TOURDESK_API_KEY is not set in .env.')
  const res = await fetch(SEARCH_URL, {
    method: 'POST',
    headers: { 'ApiKey': key, 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({ activityIds: ids, page: 0, pageSize: PAGE_SIZE }),
    signal: AbortSignal.timeout(20_000),
  })
  if (!res.ok) throw new Error(`TourDesk answered ${res.status}.`)
  const json = await res.json() as { activities?: Record<string, unknown>[] }
  if (!Array.isArray(json.activities)) throw new Error('TourDesk answered without a list of activities.')
  for (const id of ids) cache.set(id, null)
  for (const a of json.activities) {
    const card: TourCard = {
      id: text(a.uniqueKey),
      title: text(a.title),
      vendor: text(a.vendor),
      price: text(a.formattedPrice),
      duration: text(a.durationFormatted),
      url: text(a.tourUrl),
      photo: text(a.photoUrl) || null,
    }
    if (ids.includes(card.id) && card.title && onTourDesk(card.url)) cache.set(card.id, card)
  }
}

/** The cards for these ids; an id TourDesk does not return is absent. */
export async function cardsFor(ids: string[]): Promise<Record<string, TourCard>> {
  const unknown = [...new Set(ids)].filter(id => !cache.has(id))
  for (let i = 0; i < unknown.length; i += PAGE_SIZE) await search(unknown.slice(i, i + PAGE_SIZE))
  const out: Record<string, TourCard> = {}
  for (const id of ids) {
    const card = cache.get(id)
    if (card) out[id] = card
  }
  return out
}
