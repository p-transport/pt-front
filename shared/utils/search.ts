// Search matching (spec, "Site"): places and operators by name, ignoring case
// and accents and reading þ, ð and æ as th, d and ae, so "Hofn" finds Höfn.
// Pure, so the tests and the search field read the same answer.

export interface SearchResult {
  kind: 'place' | 'operator'
  slug: string
  title: string
}

interface Named {
  slug: string
  title: string
}

/** A name or a query in the form that is compared: lower case, no accents, þ ð æ as th d ae. */
export function foldName(text: string): string {
  return text
    .toLowerCase()
    .replace(/þ/g, 'th')
    .replace(/ð/g, 'd')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

/** 0 the whole name, 1 starts the name, 2 starts a word in it, 3 is inside it, null no match. */
function rank(name: string, query: string): number | null {
  if (name === query) return 0
  if (name.startsWith(query)) return 1
  if (name.includes(` ${query}`)) return 2
  return name.includes(query) ? 3 : null
}

/**
 * The places and operators whose names match what was typed, best first: the
 * whole name, then names that start with it, then words that start with it,
 * then names that contain it. Equal matches list places before operators, then
 * by name. Nothing matches an empty query.
 */
export function searchDataset(
  data: { places: Named[]; operators: Named[] },
  query: string,
  limit = Infinity,
): SearchResult[] {
  const q = foldName(query)
  if (!q) return []
  const found: { result: SearchResult; rank: number; name: string }[] = []
  const collect = (items: Named[], kind: SearchResult['kind']) => {
    for (const { slug, title } of items) {
      const name = foldName(title)
      const r = rank(name, q)
      if (r !== null) found.push({ result: { kind, slug, title }, rank: r, name })
    }
  }
  collect(data.places, 'place')
  collect(data.operators, 'operator')
  found.sort((a, b) =>
    a.rank - b.rank
    || (a.result.kind === b.result.kind ? 0 : a.result.kind === 'place' ? -1 : 1)
    || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  return found.slice(0, limit).map(f => f.result)
}
