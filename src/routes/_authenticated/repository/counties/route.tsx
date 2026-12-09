/**
 * County profiles list (ticket #67). Renders the shared repository shell with
 * the Counties tab active, a searchable table of all 47 Kenyan counties with
 * their profile status and demonstration flag, and the editor as a child
 * overlay route so the list stays mounted behind it (same pattern as
 * /repository/entries).
 */
import { useMemo } from 'react'
import { createFileRoute, Outlet, useNavigate } from '@tanstack/react-router'
import { ArrowClockwise } from '@phosphor-icons/react'
import { Button } from '#/components/ui/button'
import { CountiesListView } from '#/components/repository/CountiesListView'
import { RepositoryShell } from '#/components/repository/RepositoryShell'
import { useCountiesList } from '#/components/repository/use-counties-list'

export const Route = createFileRoute('/_authenticated/repository/counties')({
  component: RepositoryCountiesPage,
})

function RepositoryCountiesPage() {
  const navigate = useNavigate()
  const list = useCountiesList()

  // Stats describe the whole county table (not the current search slice):
  // how many counties exist, how many still await a profile, how many are
  // published and how many carry the demonstration flag.
  const stats = useMemo(() => {
    const items = list.items ?? []
    return {
      total: items.length,
      pending: items.filter((county) => !county.hasProfile).length,
      published: items.filter((county) => county.status === 'published').length,
      featured: items.filter((county) => county.isDemo).length,
    }
  }, [list.items])

  return (
    <RepositoryShell
      activeTab="counties"
      stats={stats}
      statLabels={{
        total: 'Counties',
        pending: 'Awaiting profile',
        published: 'Published profiles',
        featured: 'Demo profiles',
      }}
      actions={
        <Button variant="outline" onClick={() => void list.load()} disabled={list.loading}>
          <ArrowClockwise className={list.loading ? 'animate-spin' : ''} />
          Refresh
        </Button>
      }
    >
      <CountiesListView list={list} onOpen={(gid) => navigate({ to: '/repository/counties/$gid', params: { gid: String(gid) } })} />
      <Outlet />
    </RepositoryShell>
  )
}