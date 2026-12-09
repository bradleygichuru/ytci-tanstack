/**
 * Submission review panel (ticket #80). Child route of
 * /repository/submissions. The old page reviewed the list row directly; a
 * deep link only has the id, so this route fetches the entry on mount.
 */
import { useEffect, useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { useApi } from '#/lib/api/use-api'
import { PanelOverlay } from '#/components/repository/PanelOverlay'
import { RejectSubmissionDialog } from '#/components/repository/RejectSubmissionDialog'
import { SubmissionReviewPanel } from '#/components/repository/SubmissionReviewPanel'
import { notifyEntriesListRefresh } from '#/components/repository/use-entries-list'
import type { RepositoryEntryAdmin } from '#/lib/api/repository'

export const Route = createFileRoute('/_authenticated/repository/submissions/$id')({
  component: ReviewSubmissionPage,
})

function ReviewSubmissionPage() {
  const { id } = Route.useParams()
  const navigate = useNavigate()
  const api = useApi()
  const [entry, setEntry] = useState<RepositoryEntryAdmin | null>(null)
  const [acting, setActing] = useState(false)
  const [showReject, setShowReject] = useState(false)
  const [rejectNote, setRejectNote] = useState('')
  const [loadFailed, setLoadFailed] = useState(false)

  const close = () => navigate({ to: '/repository/submissions' })

  useEffect(() => {
    let cancelled = false
    api.repository.entries
      .get(id)
      .then((fresh) => {
        if (!cancelled) setEntry(fresh)
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [api, id])

  const approveOnly = async () => {
    if (!entry) return
    setActing(true)
    try {
      await api.repository.entries.approve(entry.id)
      toast.success('Entry updated')
      notifyEntriesListRefresh()
      close()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Action failed')
    } finally {
      setActing(false)
    }
  }

  const approveAndPublish = async () => {
    if (!entry) return
    setActing(true)
    try {
      const approved = await api.repository.entries.approve(entry.id)
      await api.repository.entries.publish(approved.id)
      toast.success('Submission approved and published')
      notifyEntriesListRefresh()
      close()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to approve and publish')
    } finally {
      setActing(false)
    }
  }

  const reject = async () => {
    if (!entry) return
    if (rejectNote.trim().length < 10) {
      toast.error('Add a rejection note of at least 10 characters')
      return
    }
    setActing(true)
    try {
      await api.repository.entries.reject(entry.id, rejectNote.trim())
      toast.success('Submission rejected')
      setShowReject(false)
      setRejectNote('')
      notifyEntriesListRefresh()
      close()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to reject submission')
    } finally {
      setActing(false)
    }
  }

  if (loadFailed) {
    return (
      <PanelOverlay kicker="Submission review" title="Submission unavailable" onClose={close}>
        <p className="mt-5 text-sm text-muted-foreground">
          This submission could not be loaded. It may have been removed.
        </p>
      </PanelOverlay>
    )
  }

  if (!entry) {
    return (
      <PanelOverlay kicker="Submission review" title="Entry" onClose={close}>
        <p className="mt-5 text-sm text-muted-foreground">Loading submission…</p>
      </PanelOverlay>
    )
  }

  return (
    <>
      <PanelOverlay kicker="Submission review" title={entry.title} onClose={close}>
        <SubmissionReviewPanel
          entry={entry}
          acting={acting}
          onApprove={() => void approveOnly()}
          onApprovePublish={() => void approveAndPublish()}
          onReject={() => setShowReject(true)}
        />
      </PanelOverlay>

      <RejectSubmissionDialog
        open={showReject}
        note={rejectNote}
        onNoteChange={setRejectNote}
        onClose={() => setShowReject(false)}
        onConfirm={() => void reject()}
        acting={acting}
      />
    </>
  )
}