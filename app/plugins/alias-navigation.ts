// The map's addresses (`/`, `/operators`, `/place/…`, …) are aliases of one
// page. Vue Router counts a move between two aliases with the same params and
// query, such as `/` to `/operators`, as a duplicate of the current location
// and drops it, because it compares route records rather than paths. Any push
// or replace to a different path is therefore forced through; one to the
// current address is left as it was.

export default defineNuxtPlugin((nuxtApp) => {
  const router = nuxtApp.$router as ReturnType<typeof useRouter>
  for (const method of ['push', 'replace'] as const) {
    const original = router[method].bind(router)
    router[method] = (to) => {
      const target = router.resolve(to)
      if (target.fullPath === router.currentRoute.value.fullPath) return original(to)
      const options = typeof to === 'string' ? {} : to
      return original({ path: target.path, query: target.query, hash: target.hash, replace: options.replace, state: options.state, force: true })
    }
  }
})
