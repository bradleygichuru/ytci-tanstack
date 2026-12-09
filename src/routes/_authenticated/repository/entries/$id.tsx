/**
 * Edit-entry panel (ticket #80). Child route of /repository/entries. The old
 * page prefilled the panel from the list row and then refetched; a deep link
 * only has the id, so this route fetches the entry on mount. Ticket #67 adds
 * the kind-specific metadata form and the demonstration-record flag.
 */
import { useEffect, useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { useApi } from '#/lib/api/use-api'
import { ConfirmDialog } from '#/components/shared/ConfirmDialog'
import { EntryEditorPanel } from '#/components/repository/EntryEditorPanel'
import { PanelOverlay } from '#/components/repository/PanelOverlay'
import {
  entryToInput,
  metadataFromEntry,
  metadataPayload,
  validateEntryDraft,
  type EntryMetadataForm,
} from '#/components/repository/constants'
import { notifyEntriesListRefresh } from '#/components/repository/use-entries-list'
import type { RepositoryEntryAdmin, RepositoryEntryInput } from '#/lib/api/repository'

export const Route = createFileRoute('/_authenticated/repository/entries/$id')({
  component: EditRepositoryEntryPage,
})

type EditorAction = 'approve' | 'publish' | 'unpublish' | 'feature'

function EditRepositoryEntryPage() {
  const { id } = Route.useParams()
  const navigate = useNavigate()
  const api = useApi()
  const [entry, setEntry] = useState<RepositoryEntryAdmin | null>(null)
  const [draft, setDraft] = useState<RepositoryEntryInput | null>(null)
  const [metadata, setMetadata] = useState<EntryMetadataForm>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [acting, setActing] = useState(false)
  const [showDelete, setShowDelete] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)

  const close = () => navigate({ to: '/repository/entries' })

  useEffect(() => {
    let cancelled = false
    api.repository.entries
      .get(id)
      .then((fresh) => {
        if (cancelled) return
        setEntry(fresh)
        setDraft(entryToInput(fresh))
        setMetadata(metadataFromEntry(fresh))
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [api, id])

  const save = async (): Promise<RepositoryEntryAdmin | null> => {
    if (!draft || !entry) return null
    const nextErrors = validateEntryDraft(draft)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return null

    setSaving(true)
    try {
      const { status: _status, ...fields } = draft
      const saved = await api.repository.entries.update(entry.id, {
        ...fields,
        metadata: metadataPayload(draft.kind, metadata),
      })
      toast.success('Entry saved')
      setEntry(saved)
      setDraft(entryToInput(saved))
      setMetadata(metadataFromEntry(saved))
      notifyEntriesListRefresh()
      return saved
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save entry')
      return null
    } finally {
      setSaving(false)
    }
  }

  const act = async (action: EditorAction) => {
    if (!entry) return
    setActing(true)
    try {
      if (action === 'approve') await api.repository.entries.approve(entry.id)
      if (action === 'publish') await api.repository.entries.publish(entry.id)
      if (action === 'unpublish') await api.repository.entries.unpublish(entry.id)
      if (action === 'feature') await api.repository.entries.feature(entry.id, !entry.featured)
      toast.success('Entry updated')
      notifyEntriesListRefresh()
      close()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Action failed')
    } finally {
      setActing(false)
    }
  }

  const saveAndPublish = async () => {
    const saved = await save()
    if (!saved) return
    setActing(true)
    try {
      await api.repository.entries.publish(saved.id)
      toast.success('Entry published')
      notifyEntriesListRefresh()
      close()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to publish entry')
    } finally {
      setActing(false)
    }
  }

  const remove = async () => {
    if (!entry) return
    setActing(true)
    try {
      await api.repository.entries.remove(entry.id)
      toast.success('Entry deleted')
      setShowDelete(false)
      notifyEntriesListRefresh()
      close()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete entry')
    } finally {
      setActing(false)
    }
  }

  // The panel always receives a non-null draft (we render a loading state
  // until the fetch settles), but the state itself is nullable while loading.
  const updateDraft: React.Dispatch<React.SetStateAction<RepositoryEntryInput>> = (value) => {
    setDraft((current) => {
      if (current === null) return null
      return typeof value === 'function' ? value(current) : value
    })
  }

  if (loadFailed) {
    return (
      <PanelOverlay kicker="Edit entry" title="Entry unavailable" onClose={close}>
        <p className="mt-5 text-sm text-muted-foreground">
          This entry could not be loaded. It may have been deleted.
        </p>
      </PanelOverlay>
    )
  }

  if (!entry || !draft) {
    return (
      <PanelOverlay kicker="Edit entry" title="Entry" onClose={close}>
        <p className="mt-5 text-sm text-muted-foreground">Loading entry…</p>
      </PanelOverlay>
    )
  }

  return (
    <>
      <PanelOverlay kicker="Edit entry" title={entry.title} onClose={close}>
        <EntryEditorPanel
          draft={draft}
          setDraft={updateDraft}
          errors={errors}
          selected={entry}
          saving={saving}
          acting={acting}
          metadata={metadata}
          onMetadataChange={setMetadata}
          onSave={() => void save()}
          onPublish={() => void saveAndPublish()}
          onApprove={() => void act('approve')}
          onUnpublish={() => void act('unpublish')}
          onFeature={() => void act('feature')}
          onDelete={() => setShowDelete(true)}
        />
      </PanelOverlay>

      <ConfirmDialog
        open={showDelete}
        onOpenChange={setShowDelete}
        title="Delete this entry?"
        description="This permanently deletes the draft entry. Media in R2 is unlinked, not deleted. This cannot be undone."
        confirmLabel="Delete entry"
        loading={acting}
        onConfirm={() => void remove()}
      />
    </>
  )
}