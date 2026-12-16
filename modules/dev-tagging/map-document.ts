// GET returns the map document; POST replaces it with the body. Development only.

import { readFile, writeFile } from 'node:fs/promises'
import { createError, defineEventHandler, getMethod, readBody } from 'h3'
import { useRuntimeConfig } from 'nitropack/runtime'
import type { MapDocument } from '../../shared/types/map-document'

const LISTS = ['segments', 'places', 'routeBadges', 'symbols', 'notes'] as const

export default defineEventHandler(async (event) => {
  const path = useRuntimeConfig().mapDocumentPath as string
  const current = JSON.parse(await readFile(path, 'utf8')) as MapDocument
  if (getMethod(event) === 'GET') return current
  if (getMethod(event) !== 'POST') throw createError({ statusCode: 405 })

  // The page changes route slugs and place slugs only; anything that adds or
  // drops items is refused rather than written.
  const next = await readBody<MapDocument>(event)
  for (const list of LISTS) {
    if (!Array.isArray(next?.[list]) || next[list].length !== current[list].length) {
      throw createError({ statusCode: 400, statusMessage: `"${list}" must be a list of ${current[list].length} items.` })
    }
  }
  await writeFile(path, `${JSON.stringify(next, null, 2)}\n`)
  return { saved: true }
})
