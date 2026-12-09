import { FloppyDisk, Trash } from '@phosphor-icons/react'
import { FormSelect, FormSwitch, FormTextarea } from '#/components/shared/FormField'
import { Button } from '#/components/ui/button'
import type { RepositoryCountyProfile, RepositoryCountyStatus } from '#/lib/api/repository'

/**
 * County profile editor form (ticket #67). Rendered inside PanelOverlay by
 * the /repository/counties/$gid route. In create mode (`profile` is null) the
 * form starts empty and saving POSTs a new draft profile for the county.
 *
 * Highlights are stored as a string array by the API; the form edits them as
 * one comma- or line-separated text block, mirroring the tags field in the
 * entry editor.
 */

export interface CountyProfileForm {
  summary: string
  bodyMd: string
  highlights: string
  tourismNotes: string
  conservationNotes: string
  status: RepositoryCountyStatus
  isDemo: boolean
  featured: boolean
}

export const emptyCountyProfileForm = (): CountyProfileForm => ({
  summary: '',
  bodyMd: '',
  highlights: '',
  tourismNotes: '',
  conservationNotes: '',
  status: 'draft',
  isDemo: false,
  featured: false,
})

export function countyProfileToForm(profile: RepositoryCountyProfile): CountyProfileForm {
  return {
    summary: profile.summary ?? '',
    bodyMd: profile.bodyMd ?? '',
    highlights: (profile.highlights ?? []).join(', '),
    tourismNotes: profile.tourismNotes ?? '',
    conservationNotes: profile.conservationNotes ?? '',
    status: (profile.status === 'published' || profile.status === 'archived'
      ? profile.status
      : 'draft') as RepositoryCountyStatus,
    isDemo: Boolean(profile.isDemo),
    featured: Boolean(profile.featured),
  }
}

/** Split the free-text highlights block into the API's string array. */
export function parseHighlights(value: string): string[] {
  return value
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

/**
 * Mirror the Go handler's slugify for county names so a created profile gets
 * the same slug the public site links by (e.g. “Taita Taveta” →
 * “taita-taveta”). The admin create endpoint matches the county on this slug.
 */
export function countyProfileSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const STATUS_OPTIONS: Array<{ value: RepositoryCountyStatus; label: string }> = [
  { value: 'draft', label: 'Draft' },
  { value: 'published', label: 'Published' },
  { value: 'archived', label: 'Archived' },
]

export function validateCountyProfileForm(form: CountyProfileForm): Record<string, string> {
  const nextErrors: Record<string, string> = {}
  if (!form.summary.trim()) nextErrors.summary = 'Summary is required'
  if (!form.bodyMd.trim()) nextErrors.bodyMd = 'Body is required'
  return nextErrors
}

export function CountyEditorPanel({
  countyName,
  form,
  setForm,
  errors,
  createMode,
  saving,
  acting,
  canDelete,
  onSave,
  onDelete,
}: {
  countyName: string
  form: CountyProfileForm
  setForm: React.Dispatch<React.SetStateAction<CountyProfileForm>>
  errors: Record<string, string>
  createMode: boolean
  saving: boolean
  acting: boolean
  /** Super admins and administrators may delete; moderators may not (Go guard). */
  canDelete: boolean
  onSave: () => void
  onDelete?: () => void
}) {
  return (
    <div className="mt-5 space-y-5">
      <p className="text-sm text-muted-foreground">
        {createMode
          ? `${countyName} does not have a profile yet. Saving creates it as a draft; you can publish it once the content is ready.`
          : `Profile for ${countyName}. Changes are live on the public archive as soon as the profile is published.`}
      </p>

      <FormTextarea
        label="Summary"
        required
        description="One or two sentences shown on county cards and the top of the profile page."
        value={form.summary}
        onChange={(value) => setForm((current) => ({ ...current, summary: value }))}
        error={errors.summary}
        maxLength={320}
      />
      <FormTextarea
        label="Body (Markdown)"
        required
        value={form.bodyMd}
        onChange={(value) => setForm((current) => ({ ...current, bodyMd: value }))}
        error={errors.bodyMd}
      />
      <FormTextarea
        label="Highlights (comma or line separated)"
        description="Key attractions, conservancies or programmes, e.g. “Maasai Mara National Reserve, Community conservancies”."
        value={form.highlights}
        onChange={(value) => setForm((current) => ({ ...current, highlights: value }))}
      />

      <div className="grid gap-4">
        <FormTextarea
          label="Tourism notes"
          description="Practical guidance for visitors: best season, access, operators."
          value={form.tourismNotes}
          onChange={(value) => setForm((current) => ({ ...current, tourismNotes: value }))}
        />
        <FormTextarea
          label="Conservation notes"
          description="Environmental context and the conservation work happening in the county."
          value={form.conservationNotes}
          onChange={(value) => setForm((current) => ({ ...current, conservationNotes: value }))}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormSelect
          label="Status"
          value={form.status}
          onChange={(value) =>
            setForm((current) => ({ ...current, status: value as RepositoryCountyStatus }))
          }
          options={STATUS_OPTIONS}
        />
      </div>

      <FormSwitch
        label="Demonstration record"
        description="Flag this profile as demo content. Demo profiles can be hidden from the public site with the demonstration-records switch in Settings; they are never deleted by that action."
        checked={form.isDemo}
        onChange={(value) => setForm((current) => ({ ...current, isDemo: value }))}
      />
      <FormSwitch
        label="Featured"
        description="Show this county in the featured strip on the landing page."
        checked={form.featured}
        onChange={(value) => setForm((current) => ({ ...current, featured: value }))}
      />

      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <Button onClick={onSave} disabled={saving}>
          <FloppyDisk /> {saving ? 'Saving…' : createMode ? 'Create profile' : 'Save profile'}
        </Button>
        {!createMode && canDelete && onDelete ? (
          <Button variant="destructive" onClick={onDelete} disabled={acting}>
            <Trash /> Delete
          </Button>
        ) : null}
      </div>
    </div>
  )
}