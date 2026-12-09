import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useApi } from '#/lib/api/use-api'
import type { RepositoryCountySummary } from '#/lib/api/repository'

/**
 * Data hook for the county profiles list (ticket #67). The admin counties
 * endpoint returns all 47 Kenyan counties in one payload, so filtering by
 * name happens client-side and there is no cursor pagination.
 *
 * The editor route (`/repository/counties/$gid`) renders as a child overlay,
 * which keeps this list mounted behind it; mutations notify the list through
 * the same tiny pub/sub the entries list uses.
 */

type RefreshListener = () => void

const refreshListeners = new Set<RefreshListener>()

export function onCountiesListRefresh(listener: RefreshListener): () => void {
  refreshListeners.add(listener)
  return () => {
    refreshListeners.delete(listener)
  }
}

export function notifyCountiesListRefresh(): void {
  for (const listener of refreshListeners) listener()
}

export function useCountiesList() {
  const api = useApi()
  const [items, setItems] = useState<Array<RepositoryCountySummary> | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const result = await api.repository.counties.list()
      setItems(result)
    } catch {
      toast.error('Failed to load county profiles')
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [api])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => onCountiesListRefresh(() => void load()), [load])

  const normalizedQuery = query.trim().toLowerCase()
  const filtered = (items ?? []).filter((county) =>
    normalizedQuery ? county.name.toLowerCase().includes(normalizedQuery) : true,
  )

  const submitSearch = useCallback(() => setQuery(search), [search])

  return {
    items,
    filtered,
    loading,
    search,
    setSearch,
    submitSearch,
    load,
  }
}

export type CountiesList = ReturnType<typeof useCountiesList>