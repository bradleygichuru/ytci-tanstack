/**
 * Create-entry panel (ticket #80). Child route of /repository/entries, so it
 * opens as the same side-panel overlay over the mounted list. Ticket #67 adds
 * the kind-specific metadata form and the demonstration-record flag.
 */
import { useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { useApi } from '#/lib/api/use-api'
import { EntryEditorPanel } from '#/components/repository/EntryEditorPanel'
import { PanelOverlay } from '#/components/repository/PanelOverlay'
import {
  emptyDraft,
  metadataPayload,
  validateEntryDraft,
  type EntryMetadataForm,
} from '#/components/repository/constants'
import { notifyEntriesListRefresh } from '#/components/repository/use-entries-list'
import type { RepositoryEntryAdmin, RepositoryEntryInput } from '#/lib/api/repository'

export const Route = createFileRoute('/_authenticated/repository/entries/new')({
  component: NewRepositoryEntryPage,
})

function NewRepositoryEntryPage() {
  const navigate = useNavigate()
  const api = useApi()
  const [draft, setDraft] = useState<RepositoryEntryInput>(emptyDraft())
  const [metadata, setMetadata] = useState<EntryMetadataForm>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  const close = () => navigate({ to: '/repository/entries' })

  const save = async (): Promise<RepositoryEntryAdmin | null> => {
    const nextErrors = validateEntryDraft(draft)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return null

    setSaving(true)
    try {
      const { status: _status, ...fields } = draft
      const saved = await api.repository.entries.create({
        ...fields,
        status: 'draft',
        metadata: metadataPayload(draft.kind, metadata),
      })
      toast.success('Entry created')
      notifyEntriesListRefresh()
      // Mirror the old behaviour: the panel stays open, now editing the new entry.
      navigate({ to: '/repository/entries/$id', params: { id: saved.id }, replace: true })
      return saved
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save entry')
      return null
    } finally {
      setSaving(false)
    }
  }

  return (
    <PanelOverlay kicker="New entry" title="Add to the repository" onClose={close}>
      <EntryEditorPanel
        draft={draft}
        setDraft={setDraft}
        errors={errors}
        selected={null}
        saving={saving}
        acting={false}
        metadata={metadata}
        onMetadataChange={setMetadata}
        onSave={() => void save()}
      />
    </PanelOverlay>
  )
}