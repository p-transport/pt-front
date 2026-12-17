// POST `{ ids }` returns `{ cards }`, keyed by ticket id, for the ids TourDesk
// still sells. Development only.

import { createError, defineEventHandler, readBody } from 'h3'
import { cardsFor, isTicketId } from './tourdesk'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ ids?: unknown }>(event)
  const ids = body?.ids
  if (!Array.isArray(ids) || ids.length > 500 || !ids.every(isTicketId)) {
    throw createError({ statusCode: 400, statusMessage: '"ids" must be a list of ticket ids like "15501-1".' })
  }
  try {
    return { cards: await cardsFor(ids) }
  }
  catch (e) {
    throw createError({ statusCode: 502, statusMessage: (e as Error).message })
  }
})
