// GET returns both data files; POST saves one choice into its file and returns
// both. Development only. Each choice is written as it is made, one at a time,
// so a reload, a restart or two quick clicks lose nothing.
//
// A choice changes only a proposal's `status` (`approved` or `rejected`), a
// coordinate's `lat` and `lng`, or adds an id Arnór names, approved, with the
// reason "Added by Arnór". The files keep their shape and layout.

import { readFile, writeFile } from 'node:fs/promises'
import { createError, defineEventHandler, getMethod, readBody } from 'h3'
import { useRuntimeConfig } from 'nitropack/runtime'
import { cardsFor, isTicketId } from './tourdesk'

export type ProposalStatus = 'proposed' | 'approved' | 'rejected'

export interface ProposedCoordinate {
  title: string
  lat: number
  lng: number
  source: string
  confidence: 'high' | 'medium' | 'low'
  note?: string
  status: ProposalStatus
}

export interface ProposedTicket {
  id: string
  title: string
  vendor: string
  reason: string
  status: ProposalStatus
}

export interface TourdeskPicks {
  routes: Record<string, { tickets: ProposedTicket[], searched?: string, found?: boolean }>
  places: Record<string, ProposedTicket[]>
  regions: Record<string, ProposedTicket[]>
  site: ProposedTicket[]
}

export interface TourdeskProposals {
  coordinates: Record<string, ProposedCoordinate>
  picks: TourdeskPicks
}

export type PickList = keyof TourdeskPicks

/** A picked list (not a route's tickets) holds at most this many ids that are not dropped. */
const MAX_PICKS = 6
const LISTS: PickList[] = ['routes', 'places', 'regions', 'site']

// JavaScript puts keys that are whole numbers (place slugs like "266") first in
// an object, which would reorder the files. While a file is read and written
// such keys carry a "#" in front, so they keep their place.
const KEY_MARK = '#'
const marked = (key: string) => (/^\d+$/.test(key) ? KEY_MARK + key : key)
const readJson = async <T>(path: string) => JSON.parse((await readFile(path, 'utf8')).replace(/"(\d+)":/g, `"${KEY_MARK}$1":`)) as T

/** Two-space JSON as the files have it, with coordinates at five decimals as proposed. */
const toJson = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`
  .replace(/"#(\d+)":/g, '"$1":')
  .replace(/("(?:lat|lng)": )(-?\d+(?:\.\d+)?(?:e-?\d+)?)/g, (_, key: string, n: string) => key + Number(n).toFixed(5))

/** The data as the page reads it, with the keys unmarked. */
const unmarked = (data: TourdeskProposals): TourdeskProposals => JSON.parse(JSON.stringify(data).replace(/"#(\d+)":/g, '"$1":'))

function bad(message: string): never {
  throw createError({ statusCode: 400, statusMessage: message })
}

const isStatus = (s: unknown): s is 'approved' | 'rejected' => s === 'approved' || s === 'rejected'

/** The list of tickets a choice is about: a route's tickets, a place's or region's picks, or the site's. */
function ticketList(picks: TourdeskPicks, list: unknown, key: unknown): ProposedTicket[] {
  if (!LISTS.includes(list as PickList)) bad(`"list" must be one of ${LISTS.join(', ')}.`)
  if (list === 'site') return picks.site
  if (typeof key !== 'string' || !key) bad('"key" is missing.')
  if (list === 'routes') {
    const route = picks.routes[key]
    if (!route) bad(`No route "${key}" in the picks.`)
    return route.tickets
  }
  const lists = picks[list as 'places' | 'regions']
  return (lists[marked(key)] ??= [])
}

let queue: Promise<unknown> = Promise.resolve()

/** Runs one read-change-write after the one before it has finished. */
function inTurn<T>(work: () => Promise<T>): Promise<T> {
  const next = queue.then(work, work)
  queue = next.catch(() => {})
  return next
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const coordinatesPath = config.tourdeskCoordinatesPath as string
  const picksPath = config.tourdeskPicksPath as string
  const load = async (): Promise<TourdeskProposals> => ({
    coordinates: await readJson<Record<string, ProposedCoordinate>>(coordinatesPath),
    picks: await readJson<TourdeskPicks>(picksPath),
  })

  if (getMethod(event) === 'GET') return unmarked(await inTurn(load))
  if (getMethod(event) !== 'POST') throw createError({ statusCode: 405 })

  const body = await readBody<Record<string, unknown>>(event) ?? {}

  return inTurn(async () => {
    const data = await load()

    if (body.kind === 'coordinate') {
      const place = data.coordinates[marked(String(body.slug))]
      if (!place) bad(`No place "${String(body.slug)}" in the coordinates.`)
      if (!isStatus(body.status)) bad('"status" must be "approved" or "rejected".')
      if (body.lat !== undefined || body.lng !== undefined) {
        const lat = body.lat, lng = body.lng
        // Iceland and its islands, with room to spare.
        if (typeof lat !== 'number' || typeof lng !== 'number' || !(lat >= 62 && lat <= 68) || !(lng >= -26 && lng <= -12)) {
          bad('The point must be a latitude between 62 and 68 and a longitude between -26 and -12.')
        }
        place.lat = Number(lat.toFixed(5))
        place.lng = Number(lng.toFixed(5))
      }
      place.status = body.status
      await writeFile(coordinatesPath, toJson(data.coordinates))
      return unmarked(data)
    }

    const tickets = ticketList(data.picks, body.list, body.key)

    if (body.kind === 'ticket') {
      if (!isStatus(body.status)) bad('"status" must be "approved" or "rejected".')
      const ticket = tickets.find(t => t.id === body.id)
      if (!ticket) bad(`No ticket "${String(body.id)}" in that list.`)
      ticket.status = body.status
    }
    else if (body.kind === 'add') {
      const id = typeof body.id === 'string' ? body.id.trim() : ''
      if (!isTicketId(id)) bad('A TourDesk id looks like "15501-1".')
      if (tickets.some(t => t.id === id)) bad(`${id} is in this list already.`)
      if (body.list !== 'routes' && tickets.filter(t => t.status !== 'rejected').length >= MAX_PICKS) {
        bad(`A picked list holds at most ${MAX_PICKS}. Drop one first.`)
      }
      let card
      try {
        card = (await cardsFor([id]))[id]
      }
      catch (e) {
        throw createError({ statusCode: 502, statusMessage: (e as Error).message })
      }
      if (!card) bad(`TourDesk has no ticket ${id} on sale.`)
      tickets.push({ id, title: card.title, vendor: card.vendor, reason: 'Added by Arnór', status: 'approved' })
    }
    else {
      bad('"kind" must be "coordinate", "ticket" or "add".')
    }

    await writeFile(picksPath, toJson(data.picks))
    return unmarked(data)
  })
})
