import type {
  RepositoryEntryAdmin,
  RepositoryEntryInput,
  RepositoryKind,
  RepositoryStatus,
} from '#/lib/api/repository'

/**
 * Shared vocabulary for the repository admin screens. Extracted from the
 * former single-file route so the entries, submissions, and settings pages
 * stay in sync (ticket #80 — route refactor only, no taxonomy changes).
 */

export const KINDS: Array<{ value: RepositoryKind; label: string }> = [
  { value: 'competition_entry', label: 'Competition entry' },
  { value: 'innovation', label: 'Youth innovation' },
  { value: 'conservation_resource', label: 'Conservation & guides' },
  { value: 'experience', label: 'Travel experience' },
]

export const CATEGORIES: Record<RepositoryKind, string[]> = {
  competition_entry: ['Photography', 'Video', 'Storytelling', 'Digital Campaign', 'Innovation Pitch', 'Other'],
  innovation: ['Tourism Tech', 'Sustainable Travel', 'Community Impact', 'Creative Enterprise', 'Other'],
  conservation_resource: ['Sustainable Tourism', 'Digital Tourism', 'Youth Investment', 'Conservation Practice', 'County Guide', 'Other'],
  experience: ['National Parks', 'Coast', 'Culture & Heritage', 'Urban', 'Adventure', 'Other'],
}

export const STATUSES: Array<{ value: RepositoryStatus; label: string }> = [
  { value: 'draft', label: 'Draft' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'approved', label: 'Approved' },
  { value: 'published', label: 'Published' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'archived', label: 'Archived' },
]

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
    status: entry.status === 'published' ? 'published' : 'draft',
  }
}