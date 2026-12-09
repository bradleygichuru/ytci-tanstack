/**
 * Submission queue (ticket #80). Same list component as the entries page,
 * pinned to status=submitted. The review panel is a child route so the queue
 * stays mounted behind the overlay.
 */
import { createFileRoute, Outlet, useNavigate } from '@tanstack/react-router'
import { ArrowClockwise, Plus } from '@phosphor-icons/react'
import { Button } from '#/components/ui/button'
import { EntriesListView } from '#/components/repository/EntriesListView'
import { RepositoryShell } from '#/components/repository/RepositoryShell'
import { useEntriesList } from '#/components/repository/use-entries-list'

export const Route = createFileRoute('/_authenticated/repository/submissions')({
  component: RepositorySubmissionsPage,
})

function RepositorySubmissionsPage() {
  const navigate = useNavigate()
  const list = useEntriesList('submissions')

  return (
    <RepositoryShell
      activeTab="submissions"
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
        mode="submissions"
        list={list}
        onOpen={(entry) =>
          navigate({ to: '/repository/submissions/$id', params: { id: entry.id } })
        }
      />
      <Outlet />
    </RepositoryShell>
  )
}