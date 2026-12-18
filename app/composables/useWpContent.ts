// A WordPress page's content (the About and How to use pages), read from the
// core pages endpoint. Generation renders it into the page's HTML; the browser
// reads it again once per visit, so a WordPress save shows without a deploy.

const fetchedInBrowser = new Set<number>()

export function useWpContent(pageId: number) {
  const content = useState<string>(`wp-page-${pageId}`, () => '')
  const base = String(useRuntimeConfig().public.apiBaseUrl).replace(/\/$/, '')

  async function load() {
    if (import.meta.client) {
      if (fetchedInBrowser.has(pageId)) return
      fetchedInBrowser.add(pageId)
    }
    try {
      const res = await fetch(`${base}/wp/v2/pages/${pageId}`)
      if (!res.ok) {
        console.warn(`WP page ${pageId} returned ${res.status}`)
        return
      }
      const data = await res.json()
      content.value = data.content.rendered
    } catch (e) {
      console.error(`Failed to fetch WP page ${pageId}:`, e)
    }
  }

  return { content, load }
}
