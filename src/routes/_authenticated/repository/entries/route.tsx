/**
 * Repository entries list (ticket #80). Renders the filters, stat-fed shell,
 * and table; the create/edit panels are child routes so the list stays
 * mounted (with its filter state) behind the overlay.
 */
import { createFileRoute, Outlet, useNavigate } from '@tanstack/react-router'
import { ArrowClockwise, Plus } from '@phosphor-icons/react'
import { Button } from '#/components/ui/button'
import { EntriesListView } from '#/components/repository/EntriesListView'
import { RepositoryShell } from '#/components/repository/RepositoryShell'
import { useEntriesList } from '#/components/repository/use-entries-list'

export const Route = createFileRoute('/_authenticated/repository/entries')({
  component: RepositoryEntriesPage,
})

function RepositoryEntriesPage() {
  const navigate = useNavigate()
  const list = useEntriesList('entries')

  return (
    <RepositoryShell
      activeTab="entries"
      stats={list.stats}
      actions={
        <>
          <Button variant="outline" onClick={() => void list.load()} disabled={list.loading}>
            <ArrowClockwise className={list.loading ? 'animate-spin' : ''} />
            Refresh
          </Button>
          <Button onClick={() => navigate({ to: '/repository/entries/new' })}>
            <Plus />
            New entry
          </Button>
        </>
      }
    >
      <EntriesListView
        mode="entries"
        list={list}
        onOpen={(entry) =>
          navigate({ to: '/repository/entries/$id', params: { id: entry.id } })
        }
      />
      <Outlet />
    </RepositoryShell>
  )
}