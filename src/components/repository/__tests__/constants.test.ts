import { describe, it, expect } from 'vitest'
import {
  CATEGORIES,
  KINDS,
  emptyDraft,
  entryToInput,
  kindHasMetadata,
  metadataFromEntry,
  metadataPayload,
  validateEntryDraft,
} from '../constants'
import type { RepositoryEntryAdmin } from '#/lib/api/repository'

function makeEntry(overrides: Partial<RepositoryEntryAdmin> = {}): RepositoryEntryAdmin {
  return {
    id: 'entry-1',
    kind: 'experience',
    slug: 'test-entry',
    title: 'Test',
    summary: 'Summary',
    bodyMd: 'Body',
    county: null,
    category: null,
    tags: [],
    gallery: [],
    status: 'draft',
    source: 'admin',
    featured: false,
    isDemo: false,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...overrides,
  }
}

describe('repository kind + category taxonomy (ticket #67)', () => {
  it('exposes all eight kinds', () => {
    expect(KINDS.map((kind) => kind.value)).toEqual([
      'competition_entry',
      'innovation',
      'conservation_resource',
      'experience',
      'publication',
      'dataset',
      'youth_story',
      'statistics',
    ])
  })

  it('keeps the original categories for the first four kinds', () => {
    expect(CATEGORIES.competition_entry).toContain('Photography')
    expect(CATEGORIES.innovation).toContain('Tourism Tech')
    expect(CATEGORIES.conservation_resource).toContain('County Guide')
    expect(CATEGORIES.experience).toContain('National Parks')
  })

  it('adds the publication, dataset and youth_story categories', () => {
    expect(CATEGORIES.publication).toEqual([
      'Programme document',
      'Training manual',
      'Research report',
      'Guideline',
      'Annual report',
      'Policy brief',
      'Other',
    ])
    expect(CATEGORIES.dataset).toEqual([
      'Programme dataset',
      'County dataset',
      'Tourism dataset',
      'Conservation dataset',
      'Media catalogue',
      'Other',
    ])
    expect(CATEGORIES.youth_story).toEqual([
      'Conservation',
      'Tourism',
      'Entrepreneurship',
      'Women in tourism',
      'Digital creators',
      'Community impact',
      'Other',
    ])
  })

  it('adds the statistics categories', () => {
    expect(CATEGORIES.statistics).toEqual([
      'Tourism statistics',
      'Conservation statistics',
      'Programme statistics',
      'County statistics',
      'Youth statistics',
      'Other',
    ])
  })

  it('flags only the four metadata kinds', () => {
    expect(kindHasMetadata('publication')).toBe(true)
    expect(kindHasMetadata('dataset')).toBe(true)
    expect(kindHasMetadata('youth_story')).toBe(true)
    expect(kindHasMetadata('statistics')).toBe(true)
    expect(kindHasMetadata('experience')).toBe(false)
    expect(kindHasMetadata('competition_entry')).toBe(false)
    expect(kindHasMetadata(null)).toBe(false)
  })
})

describe('metadataPayload', () => {
  it('returns null for kinds without extra metadata', () => {
    expect(metadataPayload('experience', { publisher: 'YTCI' })).toBeNull()
    expect(metadataPayload('innovation', {})).toBeNull()
    expect(metadataPayload(undefined, {})).toBeNull()
  })

  it('builds the publication metadata map, coercing the year and dropping empties', () => {
    expect(
      metadataPayload('publication', {
        publisher: 'YTCI',
        publicationYear: '2026',
        license: 'CC BY 4.0',
        language: 'en',
        peerReviewed: true,
        doi: '10.1234/abc',
        contributorNote: '',
      }),
    ).toEqual({
      publisher: 'YTCI',
      publicationYear: 2026,
      license: 'CC BY 4.0',
      language: 'en',
      peerReviewed: true,
      doi: '10.1234/abc',
    })
  })

  it('drops a non-numeric publication year', () => {
    expect(metadataPayload('publication', { publicationYear: 'not-a-year' })).toBeNull()
  })

  it('builds the dataset metadata map', () => {
    expect(
      metadataPayload('dataset', {
        datasetFormat: 'CSV',
        temporalStart: '2026-01-01',
        temporalEnd: '2026-12-31',
        spatialCoverage: 'Kenya',
        rightsHolder: 'YTCI',
        usageNotes: 'Aggregated only',
        license: 'CC BY 4.0',
        publisher: 'ignored-for-dataset',
      }),
    ).toEqual({
      datasetFormat: 'CSV',
      temporalStart: '2026-01-01',
      temporalEnd: '2026-12-31',
      spatialCoverage: 'Kenya',
      rightsHolder: 'YTCI',
      usageNotes: 'Aggregated only',
      license: 'CC BY 4.0',
    })
  })

  it('builds the statistics metadata map reusing dataset-style fields', () => {
    expect(
      metadataPayload('statistics', {
        datasetFormat: 'CSV',
        temporalStart: '2026-01-01',
        spatialCoverage: 'Kenya',
        rightsHolder: 'YTCI',
        usageNotes: 'Aggregated',
        publisher: 'ignored-for-statistics',
      }),
    ).toEqual({
      datasetFormat: 'CSV',
      temporalStart: '2026-01-01',
      spatialCoverage: 'Kenya',
      rightsHolder: 'YTCI',
      usageNotes: 'Aggregated',
    })
  })

  it('builds the youth_story metadata map from the contributor note only', () => {
    expect(metadataPayload('youth_story', { contributorNote: 'Amina wrote this' })).toEqual({
      contributorNote: 'Amina wrote this',
    })
    expect(metadataPayload('youth_story', {})).toBeNull()
  })
})

describe('metadataFromEntry', () => {
  it('reads promoted PascalCase columns from the admin DTO', () => {
    const form = metadataFromEntry(
      makeEntry({
        kind: 'publication',
        metadata: {
          Publisher: 'YTCI',
          PublicationYear: 2026,
          License: 'CC BY 4.0',
          Language: 'en',
          PeerReviewed: true,
        },
      }),
    )
    expect(form).toEqual({
      publisher: 'YTCI',
      publicationYear: '2026',
      license: 'CC BY 4.0',
      language: 'en',
      peerReviewed: true,
    })
  })

  it('decodes the base64 Extra blob for values without typed columns', () => {
    const extra = btoa(JSON.stringify({ doi: '10.1234/xyz', contributorNote: 'By Amina' }))
    const form = metadataFromEntry(
      makeEntry({ kind: 'youth_story', metadata: { Extra: extra } }),
    )
    expect(form.doi).toBe('10.1234/xyz')
    expect(form.contributorNote).toBe('By Amina')
  })

  it('returns an empty form when there is no metadata', () => {
    expect(metadataFromEntry(makeEntry())).toEqual({})
  })
})

describe('entry draft helpers with isDemo', () => {
  it('emptyDraft defaults isDemo to false', () => {
    expect(emptyDraft().isDemo).toBe(false)
  })

  it('entryToInput carries isDemo through', () => {
    const input = entryToInput(makeEntry({ isDemo: true }))
    expect(input.isDemo).toBe(true)
  })

  it('validateEntryDraft is unchanged: title, kind, summary and category required', () => {
    expect(validateEntryDraft(emptyDraft())).toEqual({
      title: 'Title is required',
      summary: 'Summary is required',
      category: 'Category is required',
    })
    expect(validateEntryDraft({ ...emptyDraft(), title: 'T', summary: 'S', category: 'C' })).toEqual({})
  })
})