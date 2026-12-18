// Ticket and tour cards for the open route or place (spec, "Site"), from the
// plugin's `pt/v2/tours` endpoint under `apiBaseUrl`, never from TourDesk.
//
// Each route or place is fetched once per visit, in the browser once the
// panel is mounted, with a 10-second timeout; its cards are picked (shuffled
// and capped) once, so going back to it shows the same cards. A failed, slow
// or malformed answer counts as no cards: the panel keeps today's links and
// shows no error. It is not kept, so opening the same route or place again
// tries again.

import { onMounted, ref, watch, type Ref } from 'vue'
import { isToursAnswer, panelCards, type ToursAnswer } from '~~/shared/utils/tour-cards'

export type ToursFor = { kind: 'route' | 'place'; slug: string }

/** `idle` before a fetch (and on the server), `loading` while one runs, `done` after. */
export type ToursState = { status: 'idle' | 'loading' | 'done'; cards: ToursAnswer }

const NONE: ToursAnswer = { tickets: [], tours: [] }

const answers = new Map<string, Promise<ToursAnswer>>()

function fetchCards(base: string, target: ToursFor): Promise<ToursAnswer> {
  const key = `${target.kind}=${encodeURIComponent(target.slug)}`
  let answer = answers.get(key)
  if (!answer) {
    answer = fetch(`${base}/pt/v2/tours?${key}`, { signal: AbortSignal.timeout(10_000) })
      .then(res => res.ok ? res.json() : null)
      .then((body) => {
        if (!isToursAnswer(body)) throw new Error('No tours answer')
        return panelCards(body, Math.random)
      })
      .catch(() => {
        answers.delete(key)
        return NONE
      })
    answers.set(key, answer)
  }
  return answer
}

/** The cards for `target`, or none while it is null. */
export function useTours(target: Ref<ToursFor | null>): Ref<ToursState> {
  const base = String(useRuntimeConfig().public.apiBaseUrl).replace(/\/$/, '')
  const state = ref<ToursState>({ status: 'idle', cards: NONE })

  // From mount, so the page hydrates as generated, with today's links only.
  onMounted(() => {
    watch(() => target.value && `${target.value.kind}:${target.value.slug}`, async () => {
      const now = target.value
      if (!now) {
        state.value = { status: 'idle', cards: NONE }
        return
      }
      state.value = { status: 'loading', cards: NONE }
      const cards = await fetchCards(base, now)
      // A slower answer for a selection the traveller has left is dropped.
      if (target.value?.kind === now.kind && target.value.slug === now.slug) state.value = { status: 'done', cards }
    }, { immediate: true })
  })

  return state
}
