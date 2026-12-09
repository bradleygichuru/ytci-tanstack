import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useApi } from '#/lib/api/use-api'
import type {
  RepositoryEntryAdmin,
  RepositoryKind,
  RepositoryStatus,
} from '#/lib/api/repository'

/**
 * Data hook for the repository entries list and the submissions queue
 * (ticket #80). The submissions mode pins the status filter to 'submitted',
 * exactly like the old tab did.
 *
 * The panel routes (create/edit/review) live as child routes of the list, so
 * the list stays mounted while a panel is open. Mutations notify the mounted
 * list through this tiny pub/sub instead of re-fetching on every navigation.
 */

export type EntriesListMode = 'entries' | 'submissions'

type RefreshListener = () => void

const refreshListeners = new Set<RefreshListener>()

export function onEntriesListRefresh(listener: RefreshListener): () => void {
  refreshListeners.add(listener)
  return () => {
    refreshListeners.delete(listener)
  }
}

export function notifyEntriesListRefresh(): void {
  for (const listener of refreshListeners) listener()
}

export function useEntriesList(mode: EntriesListMode) {
  const api = useApi()
  const [items, setItems] = useState<Array<RepositoryEntryAdmin> | null>(null)
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [kindFilter, setKindFilter] = useState('')
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(false)

  const effectiveStatus = mode === 'submissions' ? 'submitted' : statusFilter

  const load = useCallback(
    async (cursor?: string | null, append = false) => {
      setLoading(!append)
      try {
        const result = await api.repository.entries.list({
          status: (effectiveStatus || undefined) as RepositoryStatus | undefined,
          kind: (kindFilter || undefined) as RepositoryKind | undefined,
          q: query || undefined,
          cursor: cursor ?? undefined,
          limit: 50,
        })
        setItems((current) => (append && current ? [...current, ...result.items] : result.items))
        setNextCursor(result.nextCursor)
        setHasMore(result.hasMore)
      } catch {
        toast.error('Failed to load repository entries')
        if (!append) setItems([])
      } finally {
        setLoading(false)
      }
    },
    [api, effectiveStatus, kindFilter, query],
  )

  useEffect(() => {
    void load()
  }, [load])

  // Keep the mounted list in sync when a panel route mutates an entry.
  useEffect(() => onEntriesListRefresh(() => void load()), [load])

  // Stats are derived from the currently loaded page only — there is no
  // server-side aggregation for these counts (unchanged from the old
  // single-page behaviour).
  const stats = useMemo(() => {
    const list = items ?? []
    return {
      total: list.length,
      pending: list.filter((item) => item.status === 'submitted').length,
      published: list.filter((item) => item.status === 'published').length,
      featured: list.filter((item) => item.featured).length,
    }
  }, [items])

  const submitSearch = useCallback(() => setQuery(search), [search])

  return {
    items,
    loading,
    hasMore,
    nextCursor,
    load,
    stats,
    statusFilter,
    setStatusFilter,
    kindFilter,
    setKindFilter,
    search,
    setSearch,
    submitSearch,
  }
}

export type EntriesList = ReturnType<typeof useEntriesList>