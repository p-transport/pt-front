// GET returns the saved answers; POST saves one answer and returns them all.
// Development only. Each answer is written as it is given, so a reload or a
// restart loses nothing.

import { readFile, writeFile } from 'node:fs/promises'
import { createError, defineEventHandler, getMethod, readBody } from 'h3'
import { useRuntimeConfig } from 'nitropack/runtime'

export type ReviewAnswerChoice = 'looks-right' | 'something-wrong' | 'not-sure'

export interface ReviewAnswer {
  answer: ReviewAnswerChoice
  /** What Arnór wrote; empty when he wrote nothing. */
  text: string
  /** When the answer was given, ISO 8601. */
  answeredAt: string
}

/** `routes` is keyed by route slug, `items` by the id of a thing that is not a route. */
export interface ReviewAnswers {
  routes: Record<string, ReviewAnswer>
  items: Record<string, ReviewAnswer>
}

const CHOICES: ReviewAnswerChoice[] = ['looks-right', 'something-wrong', 'not-sure']

async function load(path: string): Promise<ReviewAnswers> {
  try {
    const saved = JSON.parse(await readFile(path, 'utf8')) as Partial<ReviewAnswers>
    return { routes: saved.routes ?? {}, items: saved.items ?? {} }
  }
  catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return { routes: {}, items: {} }
    throw e
  }
}

export default defineEventHandler(async (event) => {
  const path = useRuntimeConfig().reviewAnswersPath as string
  const answers = await load(path)
  if (getMethod(event) === 'GET') return answers
  if (getMethod(event) !== 'POST') throw createError({ statusCode: 405 })

  const body = await readBody<{ list?: string, id?: string, answer?: string, text?: string }>(event)
  const list = body?.list
  if (list !== 'routes' && list !== 'items') throw createError({ statusCode: 400, statusMessage: '"list" must be "routes" or "items".' })
  if (typeof body.id !== 'string' || !body.id) throw createError({ statusCode: 400, statusMessage: '"id" is missing.' })
  if (!CHOICES.includes(body.answer as ReviewAnswerChoice)) throw createError({ statusCode: 400, statusMessage: `"answer" must be one of ${CHOICES.join(', ')}.` })

  answers[list][body.id] = {
    answer: body.answer as ReviewAnswerChoice,
    text: typeof body.text === 'string' ? body.text.trim() : '',
    answeredAt: new Date().toISOString(),
  }
  await writeFile(path, `${JSON.stringify(answers, null, 2)}\n`)
  return answers
})
