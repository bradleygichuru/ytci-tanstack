/**
 * Repository entries list (ticket #80). Renders the filters, stat-fed shell,
 * and table; the create/edit panels are child routes so the list stays
 * mounted (with its filter state) behind the overlay.
 *
 * Ticket #68 adds the bulk "Retire demo records" action for super admins and
 * administrators: it turns off `demoRecordsVisible` through the settings
 * PATCH so every demonstration record disappears from the public site. It
 * never deletes rows — deletion stays a per-entry editorial decision.
 */
import { useState } from 'react'
import { createFileRoute, Outlet, useNavigate, useRouteContext } from '@tanstack/react-router'
import { ArrowClockwise, Plus } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { useApi } from '#/lib/api/use-api'
import { Button } from '#/components/ui/button'
import { ConfirmDialog } from '#/components/shared/ConfirmDialog'
import { EntriesListView } from '#/components/repository/EntriesListView'
import { RepositoryShell } from '#/components/repository/RepositoryShell'
import { useEntriesList } from '#/components/repository/use-entries-list'

export const Route = createFileRoute('/_authenticated/repository/entries')({
  component: RepositoryEntriesPage,
})

function RepositoryEntriesPage() {
  const navigate = useNavigate()
  const api = useApi()
  const context = useRouteContext({ from: '/_authenticated' })
  const list = useEntriesList('entries')

  const role = context.user?.role
  const canRetireDemo = role === 'super_admin' || role === 'administrator'
  const [showRetireDemo, setShowRetireDemo] = useState(false)
  const [retiringDemo, setRetiringDemo] = useState(false)

  const retireDemoRecords = async () => {
    setRetiringDemo(true)
    try {
      await api.repository.settings.update({ demoRecordsVisible: false })
      toast.success('Demonstration records are now hidden on the public site. Nothing was deleted.')
      setShowRetireDemo(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to retire demo records')
    } finally {
      setRetiringDemo(false)
    }
  }

  return (
    <>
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
          onRetireDemo={canRetireDemo ? () => setShowRetireDemo(true) : undefined}
          retiringDemo={retiringDemo}
        />
        <Outlet />
      </RepositoryShell>

      <ConfirmDialog
        open={showRetireDemo}
        onOpenChange={setShowRetireDemo}
        title="Retire demonstration records?"
        description="This hides every entry and county profile flagged as a demonstration record on the public site by turning off “Show demonstration records”. No data is deleted — you can re-enable demo records from Repository Settings at any time."
        confirmLabel="Hide demo records"
        loading={retiringDemo}
        loadingLabel="Hiding…"
        onConfirm={() => void retireDemoRecords()}
      />
    </>
  )
}