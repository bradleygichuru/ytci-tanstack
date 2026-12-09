import {
  CheckCircle,
  FloppyDisk,
  PaperPlaneTilt,
  Prohibit,
  Star,
  Trash,
} from '@phosphor-icons/react'
import { MediaUpload } from '#/components/shared/MediaUpload'
import { FormInput, FormSelect, FormSwitch, FormTextarea } from '#/components/shared/FormField'
import { Button } from '#/components/ui/button'
import { kenyaCounties } from '#/lib/counties'
import type {
  RepositoryEntryAdmin,
  RepositoryEntryInput,
  RepositoryKind,
} from '#/lib/api/repository'
import {
  CATEGORIES,
  KINDS,
  kindHasMetadata,
  type EntryMetadataForm,
} from '#/components/repository/constants'

/**
 * Entry editor form + action row, extracted verbatim from the old
 * single-file route (ticket #80). `selected` is null in create mode, which
 * hides the moderation/delete actions exactly as before. Ticket #67 adds the
 * kind-specific metadata section and the demonstration-record switch.
 */
export function EntryEditorPanel({
  draft,
  setDraft,
  errors,
  selected,
  saving,
  acting,
  metadata,
  onMetadataChange,
  onSave,
  onPublish,
  onApprove,
  onUnpublish,
  onFeature,
  onDelete,
}: {
  draft: RepositoryEntryInput
  setDraft: React.Dispatch<React.SetStateAction<RepositoryEntryInput>>
  errors: Record<string, string>
  selected: RepositoryEntryAdmin | null
  saving: boolean
  acting: boolean
  metadata: EntryMetadataForm
  onMetadataChange: (form: EntryMetadataForm) => void
  onSave: () => void
  onPublish?: () => void
  onApprove?: () => void
  onUnpublish?: () => void
  onFeature?: () => void
  onDelete?: () => void
}) {
  const kind = draft.kind ?? 'experience'
  const setMetadataField = (key: keyof EntryMetadataForm, value: string | boolean) =>
    onMetadataChange({ ...metadata, [key]: value })
  return (
    <div className="mt-5 space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormSelect
          label="Collection"
          required
          value={kind}
          onChange={(value) =>
            setDraft((current) => ({
              ...current,
              kind: value as RepositoryKind,
              category: null,
            }))
          }
          options={KINDS}
          error={errors.kind}
        />
        <FormSelect
          label="Category"
          required
          value={draft.category ?? ''}
          onChange={(value) => setDraft((current) => ({ ...current, category: value }))}
          options={CATEGORIES[kind]}
          error={errors.category}
        />
      </div>

      <FormInput
        label="Title"
        required
        value={draft.title ?? ''}
        onChange={(value) => setDraft((current) => ({ ...current, title: value }))}
        error={errors.title}
      />
      <FormTextarea
        label="Summary"
        required
        value={draft.summary ?? ''}
        onChange={(value) => setDraft((current) => ({ ...current, summary: value }))}
        error={errors.summary}
        maxLength={280}
      />
      <FormTextarea
        label="Body (Markdown)"
        value={draft.bodyMd ?? ''}
        onChange={(value) => setDraft((current) => ({ ...current, bodyMd: value }))}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormSelect
          label="County"
          value={draft.county ?? ''}
          onChange={(value) => setDraft((current) => ({ ...current, county: value || null }))}
          options={kenyaCounties.map((county) => ({ value: county, label: county }))}
        />
        <FormInput
          label="Tags (comma separated)"
          value={(draft.tags ?? []).join(', ')}
          onChange={(value) =>
            setDraft((current) => ({
              ...current,
              tags: value
                .split(',')
                .map((tag) => tag.trim())
                .filter(Boolean),
            }))
          }
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormInput
          label="Credit name"
          value={draft.authorName ?? ''}
          onChange={(value) => setDraft((current) => ({ ...current, authorName: value }))}
        />
        <FormInput
          label="Credit organisation"
          value={draft.authorOrg ?? ''}
          onChange={(value) => setDraft((current) => ({ ...current, authorOrg: value }))}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormInput
          label="External URL"
          value={draft.externalUrl ?? ''}
          onChange={(value) => setDraft((current) => ({ ...current, externalUrl: value || null }))}
        />
        <FormInput
          label="Embed URL (YouTube/Vimeo/Matterport)"
          value={draft.embedUrl ?? ''}
          onChange={(value) => setDraft((current) => ({ ...current, embedUrl: value || null }))}
        />
      </div>

      {kindHasMetadata(kind) ? (
        <div className="rounded-lg border border-dashed border-border p-4">
          <p className="text-sm font-semibold">Metadata</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {kind === 'publication'
              ? 'Bibliographic details for this publication.'
              : kind === 'dataset'
                ? 'Description of the dataset’s format, coverage and rights.'
                : kind === 'statistics'
                  ? 'Format, coverage and rights for this statistical resource.'
                  : 'Context for the young creator behind this story. Credit name and category carry the rest.'}
          </p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {kind === 'publication' ? (
              <>
                <FormInput
                  label="Publisher"
                  value={metadata.publisher ?? ''}
                  onChange={(value) => setMetadataField('publisher', value)}
                />
                <FormInput
                  label="Publication year"
                  value={metadata.publicationYear ?? ''}
                  onChange={(value) => setMetadataField('publicationYear', value)}
                  placeholder="e.g. 2026"
                />
                <FormInput
                  label="License"
                  value={metadata.license ?? ''}
                  onChange={(value) => setMetadataField('license', value)}
                  placeholder="e.g. CC BY 4.0"
                />
                <FormInput
                  label="Language"
                  value={metadata.language ?? ''}
                  onChange={(value) => setMetadataField('language', value)}
                  placeholder="e.g. en"
                />
                <FormInput
                  label="DOI"
                  value={metadata.doi ?? ''}
                  onChange={(value) => setMetadataField('doi', value)}
                />
                <FormSwitch
                  label="Peer reviewed"
                  checked={Boolean(metadata.peerReviewed)}
                  onChange={(value) => setMetadataField('peerReviewed', value)}
                />
              </>
            ) : null}
            {kind === 'dataset' ? (
              <>
                <FormInput
                  label="Dataset format"
                  value={metadata.datasetFormat ?? ''}
                  onChange={(value) => setMetadataField('datasetFormat', value)}
                  placeholder="e.g. CSV"
                />
                <FormInput
                  label="License"
                  value={metadata.license ?? ''}
                  onChange={(value) => setMetadataField('license', value)}
                  placeholder="e.g. CC BY 4.0"
                />
                <FormInput
                  label="Temporal start"
                  value={metadata.temporalStart ?? ''}
                  onChange={(value) => setMetadataField('temporalStart', value)}
                  placeholder="YYYY-MM-DD"
                />
                <FormInput
                  label="Temporal end"
                  value={metadata.temporalEnd ?? ''}
                  onChange={(value) => setMetadataField('temporalEnd', value)}
                  placeholder="YYYY-MM-DD"
                />
                <FormInput
                  label="Spatial coverage"
                  value={metadata.spatialCoverage ?? ''}
                  onChange={(value) => setMetadataField('spatialCoverage', value)}
                  placeholder="e.g. Kenya, 47 counties"
                />
                <FormInput
                  label="Rights holder"
                  value={metadata.rightsHolder ?? ''}
                  onChange={(value) => setMetadataField('rightsHolder', value)}
                />
                <div className="sm:col-span-2">
                  <FormTextarea
                    label="Usage notes"
                    value={metadata.usageNotes ?? ''}
                    onChange={(value) => setMetadataField('usageNotes', value)}
                  />
                </div>
              </>
            ) : null}
            {kind === 'statistics' ? (
              <>
                <FormInput
                  label="Data format"
                  value={metadata.datasetFormat ?? ''}
                  onChange={(value) => setMetadataField('datasetFormat', value)}
                  placeholder="e.g. CSV, XLSX, PDF report"
                />
                <FormInput
                  label="License"
                  value={metadata.license ?? ''}
                  onChange={(value) => setMetadataField('license', value)}
                  placeholder="e.g. CC BY 4.0"
                />
                <FormInput
                  label="Period start"
                  value={metadata.temporalStart ?? ''}
                  onChange={(value) => setMetadataField('temporalStart', value)}
                  placeholder="YYYY-MM-DD"
                />
                <FormInput
                  label="Period end"
                  value={metadata.temporalEnd ?? ''}
                  onChange={(value) => setMetadataField('temporalEnd', value)}
                  placeholder="YYYY-MM-DD"
                />
                <FormInput
                  label="Geographic coverage"
                  value={metadata.spatialCoverage ?? ''}
                  onChange={(value) => setMetadataField('spatialCoverage', value)}
                  placeholder="e.g. Kenya, 47 counties"
                />
                <FormInput
                  label="Source / rights holder"
                  value={metadata.rightsHolder ?? ''}
                  onChange={(value) => setMetadataField('rightsHolder', value)}
                />
                <div className="sm:col-span-2">
                  <FormTextarea
                    label="Methodology & usage notes"
                    value={metadata.usageNotes ?? ''}
                    onChange={(value) => setMetadataField('usageNotes', value)}
                  />
                </div>
              </>
            ) : null}
            {kind === 'youth_story' ? (
              <div className="sm:col-span-2">
                <FormTextarea
                  label="Contributor note"
                  value={metadata.contributorNote ?? ''}
                  onChange={(value) => setMetadataField('contributorNote', value)}
                />
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <FormSwitch
        label="Featured"
        description="Show this entry in the featured strip on the landing page."
        checked={Boolean(draft.featured)}
        onChange={(value) => setDraft((current) => ({ ...current, featured: value }))}
      />

      <FormSwitch
        label="Demonstration record"
        description="Flag this entry as demo content. Demo records can be hidden from the public site with the demonstration-records switch in Settings; they are never deleted by that action."
        checked={Boolean(draft.isDemo)}
        onChange={(value) => setDraft((current) => ({ ...current, isDemo: value }))}
      />

      <div className="rounded-lg border border-dashed border-border p-4">
        <p className="text-sm font-semibold">Cover image</p>
        {selected?.coverImage ? (
          <div className="mt-2 flex items-center gap-3">
            <img
              src={selected.coverImage.url}
              alt={selected.coverImage.alt}
              className="size-16 rounded object-cover"
            />
            <p className="text-xs text-muted-foreground">Current cover</p>
          </div>
        ) : null}
        <div className="mt-3">
          <MediaUpload
            label="Upload cover"
            allowedTypes={['image/jpeg', 'image/png', 'image/webp']}
            metadata={{ type: 'image', entityType: 'repository_entry', entityId: selected?.id }}
            compact
            onComplete={(result) =>
              setDraft((current) => ({ ...current, coverMediaId: result.id }))
            }
          />
        </div>
      </div>

      <div className="rounded-lg border border-dashed border-border p-4">
        <p className="text-sm font-semibold">Gallery</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {selected?.gallery.map((image) => (
            <img
              key={image.id ?? image.url}
              src={image.url}
              alt={image.alt}
              className="size-16 rounded object-cover"
            />
          ))}
        </div>
        <div className="mt-3">
          <MediaUpload
            label="Add gallery image"
            allowedTypes={['image/jpeg', 'image/png', 'image/webp']}
            metadata={{ type: 'image', entityType: 'repository_entry', entityId: selected?.id }}
            compact
            onComplete={(result) =>
              setDraft((current) => ({
                ...current,
                galleryMediaIds: [...(current.galleryMediaIds ?? []), result.id],
              }))
            }
          />
        </div>
      </div>

      <div className="rounded-lg border border-dashed border-border p-4">
        <p className="text-sm font-semibold">Supporting document</p>
        {selected?.document ? (
          <a
            href={selected.document.url}
            target="_blank"
            rel="noreferrer"
            className="mt-1 block text-xs font-semibold text-primary underline"
          >
            Current document
          </a>
        ) : null}
        <div className="mt-3">
          <MediaUpload
            label="Upload PDF"
            allowedTypes={['application/pdf']}
            metadata={{ type: 'pdf', entityType: 'repository_entry', entityId: selected?.id }}
            compact
            onComplete={(result) =>
              setDraft((current) => ({ ...current, documentMediaId: result.id }))
            }
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <Button onClick={onSave} disabled={saving}>
          <FloppyDisk /> {saving ? 'Saving…' : 'Save draft'}
        </Button>
        {selected?.status === 'draft' || selected?.status === 'approved' ? (
          <Button variant="outline" onClick={() => onPublish?.()} disabled={saving}>
            <PaperPlaneTilt /> Publish
          </Button>
        ) : null}
        {selected?.status === 'submitted' ? (
          <Button variant="outline" onClick={() => onApprove?.()} disabled={acting}>
            <CheckCircle /> Approve
          </Button>
        ) : null}
        {selected?.status === 'published' ? (
          <>
            <Button variant="outline" onClick={() => onFeature?.()} disabled={acting}>
              <Star /> {selected.featured ? 'Unfeature' : 'Feature'}
            </Button>
            <Button variant="outline" onClick={() => onUnpublish?.()} disabled={acting}>
              <Prohibit /> Unpublish
            </Button>
          </>
        ) : null}
        {selected ? (
          <Button variant="destructive" onClick={() => onDelete?.()} disabled={acting}>
            <Trash /> Delete
          </Button>
        ) : null}
      </div>
    </div>
  )
}