export function projectListingArgs({ search, page, pageSize, scope }) {
  return { search, page, pageSize, scope }
}

export function projectTopicsArgs(args = {}) {
  return args.scope === undefined ? {} : { scope: args.scope }
}

export function listingShowsInitialSkeleton(ready, query) {
  return !ready || (Boolean(query.isPending) && query.data == null)
}

export function projectListQueryCache() {
  return { staleTime: Number.POSITIVE_INFINITY, gcTime: 30 * 60 * 1000, refetchOnWindowFocus: false, refetchOnReconnect: false }
}
