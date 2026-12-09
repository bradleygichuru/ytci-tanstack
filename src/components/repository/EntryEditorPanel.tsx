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
import { CATEGORIES, KINDS } from '#/components/repository/constants'

/**
 * Entry editor form + action row, extracted verbatim from the old
 * single-file route (ticket #80). `selected` is null in create mode, which
 * hides the moderation/delete actions exactly as before.
 */
export function EntryEditorPanel({
  draft,
  setDraft,
  errors,
  selected,
  saving,
  acting,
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
  onSave: () => void
  onPublish?: () => void
  onApprove?: () => void
  onUnpublish?: () => void
  onFeature?: () => void
  onDelete?: () => void
}) {
  const kind = draft.kind ?? 'experience'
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

      <FormSwitch
        label="Featured"
        description="Show this entry in the featured strip on the landing page."
        checked={Boolean(draft.featured)}
        onChange={(value) => setDraft((current) => ({ ...current, featured: value }))}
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