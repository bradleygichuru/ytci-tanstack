import type {
  RepositoryEntryAdmin,
  RepositoryEntryInput,
  RepositoryKind,
  RepositoryStatus,
} from '#/lib/api/repository'

/**
 * Shared vocabulary for the repository admin screens. Extracted from the
 * former single-file route so the entries, submissions, and settings pages
 * stay in sync (ticket #80 — route refactor only). Ticket #67 extends the
 * taxonomy to the seven institutional kinds and adds the demo flag.
 */

export const KINDS: Array<{ value: RepositoryKind; label: string }> = [
  { value: 'competition_entry', label: 'Competition entry' },
  { value: 'innovation', label: 'Youth innovation' },
  { value: 'conservation_resource', label: 'Conservation & guides' },
  { value: 'experience', label: 'Travel experience' },
  { value: 'publication', label: 'Publication' },
  { value: 'dataset', label: 'Dataset' },
  { value: 'youth_story', label: 'Youth story' },
  { value: 'statistics', label: 'Statistics' },
]

export const CATEGORIES: Record<RepositoryKind, string[]> = {
  competition_entry: ['Photography', 'Video', 'Storytelling', 'Digital Campaign', 'Innovation Pitch', 'Other'],
  innovation: ['Tourism Tech', 'Sustainable Travel', 'Community Impact', 'Creative Enterprise', 'Other'],
  conservation_resource: ['Sustainable Tourism', 'Digital Tourism', 'Youth Investment', 'Conservation Practice', 'County Guide', 'Other'],
  experience: ['National Parks', 'Coast', 'Culture & Heritage', 'Urban', 'Adventure', 'Other'],
  publication: ['Programme document', 'Training manual', 'Research report', 'Guideline', 'Annual report', 'Policy brief', 'Other'],
  dataset: ['Programme dataset', 'County dataset', 'Tourism dataset', 'Conservation dataset', 'Media catalogue', 'Other'],
  youth_story: ['Conservation', 'Tourism', 'Entrepreneurship', 'Women in tourism', 'Digital creators', 'Community impact', 'Other'],
  statistics: ['Tourism statistics', 'Conservation statistics', 'Programme statistics', 'County statistics', 'Youth statistics', 'Other'],
}

export const STATUSES: Array<{ value: RepositoryStatus; label: string }> = [
  { value: 'draft', label: 'Draft' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'approved', label: 'Approved' },
  { value: 'published', label: 'Published' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'archived', label: 'Archived' },
]

/** Kinds that carry their own metadata section in the entry editor. */
export const METADATA_KINDS: readonly RepositoryKind[] = ['publication', 'dataset', 'youth_story', 'statistics']

export function kindHasMetadata(kind: RepositoryKind | undefined | null): boolean {
  return !!kind && METADATA_KINDS.includes(kind)
}

/**
 * Shape of the metadata form state per kind. All keys are optional so a kind
 * only ever populates its own subset; `metadataPayload` trims the rest before
 * it reaches the API.
 */
export interface EntryMetadataForm {
  // publication
  publisher?: string
  publicationYear?: string
  license?: string
  language?: string
  peerReviewed?: boolean
  doi?: string
  // dataset
  datasetFormat?: string
  temporalStart?: string
  temporalEnd?: string
  spatialCoverage?: string
  rightsHolder?: string
  usageNotes?: string
  // youth_story
  contributorNote?: string
}

const PUBLICATION_METADATA_KEYS = [
  'publisher',
  'publicationYear',
  'license',
  'language',
  'peerReviewed',
  'doi',
] as const

const DATASET_METADATA_KEYS = [
  'datasetFormat',
  'temporalStart',
  'temporalEnd',
  'spatialCoverage',
  'rightsHolder',
  'usageNotes',
  'license',
] as const

const YOUTH_STORY_METADATA_KEYS = ['contributorNote'] as const

function metadataKeysForKind(kind: RepositoryKind): readonly string[] | null {
  switch (kind) {
    case 'publication':
      return PUBLICATION_METADATA_KEYS
    case 'dataset':
      return DATASET_METADATA_KEYS
    case 'youth_story':
      return YOUTH_STORY_METADATA_KEYS
    case 'statistics':
      // Statistics reuses the dataset-style metadata fields (format, temporal
      // + spatial coverage, rights holder, usage notes, license); the admin
      // metadata upsert is kind-agnostic, so these promote to the same columns.
      return DATASET_METADATA_KEYS
    default:
      return null
  }
}

/**
 * Build the wire `metadata` object for a kind. Returns null for kinds without
 * extra metadata (the API treats null as "no metadata"), and drops empty
 * strings so the form never blanks stored values.
 */
export function metadataPayload(
  kind: RepositoryKind | undefined,
  form: EntryMetadataForm,
): Record<string, unknown> | null {
  const keys = kind ? metadataKeysForKind(kind) : null
  if (!keys) return null
  const payload: Record<string, unknown> = {}
  for (const key of keys) {
    const value = form[key as keyof EntryMetadataForm]
    if (value === undefined || value === null || value === '') continue
    if (key === 'publicationYear') {
      const year = Number(value)
      if (Number.isFinite(year)) payload[key] = year
      continue
    }
    payload[key] = value
  }
  return Object.keys(payload).length > 0 ? payload : null
}

/**
 * Read the stored metadata back into the editor form. The admin DTO returns
 * promoted fields as PascalCase (Go struct names) and keeps the original
 * camelCase object in `Extra` (base64-encoded JSON), so both shapes are
 * accepted.
 */
export function metadataFromEntry(entry: RepositoryEntryAdmin): EntryMetadataForm {
  const stored = entry.metadata
  if (!stored) return {}
  const form: EntryMetadataForm = {}

  let extra: Record<string, unknown> = {}
  if (typeof stored.Extra === 'string' && stored.Extra.length > 0) {
    try {
      // Go serialises []byte as base64; decode through TextDecoder so UTF-8
      // values (accents, non-latin contributor notes) survive the round trip.
      const bytes = Uint8Array.from(atob(stored.Extra), (char) => char.charCodeAt(0))
      const decoded = JSON.parse(new TextDecoder().decode(bytes))
      if (decoded && typeof decoded === 'object') extra = decoded as Record<string, unknown>
    } catch {
      // Extra is best-effort; typed columns still prefill the form.
    }
  } else if (stored.Extra && typeof stored.Extra === 'object') {
    extra = stored.Extra as Record<string, unknown>
  }

  const text = (primary: unknown, fallbackKey: string): string | undefined => {
    if (typeof primary === 'string' && primary.length > 0) return primary
    const fallback = extra[fallbackKey]
    if (typeof fallback === 'string' && fallback.length > 0) return fallback
    return undefined
  }
  const bool = (primary: unknown, fallbackKey: string): boolean | undefined => {
    if (typeof primary === 'boolean') return primary
    const fallback = extra[fallbackKey]
    if (typeof fallback === 'boolean') return fallback
    return undefined
  }

  const publisher = text(stored.Publisher, 'publisher')
  if (publisher) form.publisher = publisher
  const year =
    typeof stored.PublicationYear === 'number'
      ? String(stored.PublicationYear)
      : typeof extra.publicationYear === 'number' || typeof extra.publicationYear === 'string'
        ? String(extra.publicationYear)
        : undefined
  if (year) form.publicationYear = year
  const license = text(stored.License, 'license')
  if (license) form.license = license
  const language = text(stored.Language, 'language')
  if (language) form.language = language
  const peerReviewed = bool(stored.PeerReviewed, 'peerReviewed')
  if (peerReviewed !== undefined) form.peerReviewed = peerReviewed
  const doi = text(stored.DOI, 'doi')
  if (doi) form.doi = doi
  const datasetFormat = text(stored.DatasetFormat, 'datasetFormat')
  if (datasetFormat) form.datasetFormat = datasetFormat
  const temporalStart = text(stored.TemporalStart, 'temporalStart')
  if (temporalStart) form.temporalStart = temporalStart.slice(0, 10)
  const temporalEnd = text(stored.TemporalEnd, 'temporalEnd')
  if (temporalEnd) form.temporalEnd = temporalEnd.slice(0, 10)
  const spatialCoverage = text(stored.SpatialCoverage, 'spatialCoverage')
  if (spatialCoverage) form.spatialCoverage = spatialCoverage
  const rightsHolder = text(stored.RightsHolder, 'rightsHolder')
  if (rightsHolder) form.rightsHolder = rightsHolder
  const usageNotes = text(stored.UsageNotes, 'usageNotes')
  if (usageNotes) form.usageNotes = usageNotes
  const contributorNote = text(undefined, 'contributorNote')
  if (contributorNote) form.contributorNote = contributorNote

  return form
}

export const emptyDraft = (): RepositoryEntryInput => ({
  kind: 'experience',
  title: '',
  summary: '',
  bodyMd: '',
  county: null,
  category: null,
  tags: [],
  authorName: 'YTCI Editorial',
  authorOrg: 'YTCI',
  coverMediaId: null,
  documentMediaId: null,
  galleryMediaIds: [],
  externalUrl: null,
  embedUrl: null,
  featured: false,
  isDemo: false,
  status: 'draft',
})

/** Shared client-side validation for the create and edit panel routes. */
export function validateEntryDraft(draft: RepositoryEntryInput): Record<string, string> {
  const nextErrors: Record<string, string> = {}
  if (!draft.title?.trim()) nextErrors.title = 'Title is required'
  if (!draft.kind) nextErrors.kind = 'Kind is required'
  if (!draft.summary?.trim()) nextErrors.summary = 'Summary is required'
  if (!draft.category) nextErrors.category = 'Category is required'
  return nextErrors
}

export function entryToInput(entry: RepositoryEntryAdmin): RepositoryEntryInput {
  return {
    kind: entry.kind,
    slug: entry.slug,
    title: entry.title,
    summary: entry.summary,
    bodyMd: entry.bodyMd,
    county: entry.county,
    category: entry.category,
    tags: entry.tags,
    authorName: entry.authorName,
    authorEmail: entry.authorEmail,
    authorPhone: entry.authorPhone,
    authorAgeBand: entry.authorAgeBand,
    authorOrg: entry.authorOrg,
    competitionName: entry.competitionName,
    competitionCategory: entry.competitionCategory,
    coverMediaId: entry.coverMediaId,
    documentMediaId: entry.documentMediaId,
    galleryMediaIds: entry.gallery.map((item) => item.id).filter(Boolean) as string[],
    externalUrl: entry.externalUrl,
    embedUrl: entry.embedUrl,
    featured: entry.featured,
    isDemo: entry.isDemo,
    status: entry.status === 'published' ? 'published' : 'draft',
  }
}