import { describe, it, expect, beforeEach, vi } from 'vitest'
import { repositoryApi } from '../repository'

const config = { baseUrl: 'http://localhost:8080', token: 'test-jwt' }

function mockFetch(response: unknown) {
  return vi.mocked(fetch).mockResolvedValue({
    ok: true, status: 200, json: () => Promise.resolve(response),
  } as Response)
}

beforeEach(() => { vi.spyOn(globalThis, 'fetch').mockReset() })

describe('repositoryApi counties (ticket #67)', () => {
  it('counties.list fetches the admin county summaries', async () => {
    mockFetch([
      { gid: 1, slug: 'mombasa', name: 'Mombasa', status: 'published', isDemo: true, entryCount: 2, hasProfile: true },
      { gid: 2, slug: '', name: 'Kwale', status: 'draft', isDemo: false, entryCount: 0, hasProfile: false },
    ])
    const api = repositoryApi(config)
    const result = await api.counties.list()
    expect(result).toHaveLength(2)
    expect(result[1].hasProfile).toBe(false)
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/v1/admin/repository/counties'),
      expect.objectContaining({ method: 'GET' }),
    )
  })

  it('counties.get fetches one profile by gid', async () => {
    mockFetch({ gid: 30, slug: 'narok', name: 'Narok', summary: 'Mara', bodyMd: 'Body', highlights: ['Maasai Mara'] })
    const api = repositoryApi(config)
    const profile = await api.counties.get(30)
    expect(profile.name).toBe('Narok')
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/v1/admin/repository/counties/30'),
      expect.anything(),
    )
  })

  it('counties.create sends POST with the input body', async () => {
    mockFetch({ gid: 30 })
    const api = repositoryApi(config)
    await api.counties.create({
      slug: 'narok',
      summary: 'Summary',
      bodyMd: 'Body',
      highlights: ['A', 'B'],
      status: 'draft',
      isDemo: true,
      featured: false,
    })
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/v1/admin/repository/counties'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          slug: 'narok',
          summary: 'Summary',
          bodyMd: 'Body',
          highlights: ['A', 'B'],
          status: 'draft',
          isDemo: true,
          featured: false,
        }),
      }),
    )
  })

  it('counties.update sends PATCH to the gid endpoint', async () => {
    mockFetch({ gid: 30 })
    const api = repositoryApi(config)
    await api.counties.update(30, { summary: 'New', status: 'published', isDemo: false })
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/v1/admin/repository/counties/30'),
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ summary: 'New', status: 'published', isDemo: false }),
      }),
    )
  })

  it('counties.remove sends DELETE', async () => {
    vi.mocked(fetch).mockResolvedValue({ ok: true, status: 204 } as Response)
    const api = repositoryApi(config)
    await api.counties.remove(30)
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/v1/admin/repository/counties/30'),
      expect.objectContaining({ method: 'DELETE' }),
    )
  })
})

describe('repositoryApi settings demo visibility (tickets #67/#68)', () => {
  it('settings.update can patch demoRecordsVisible', async () => {
    mockFetch({ id: 'default', submissionsOpen: true, demoRecordsVisible: false })
    const api = repositoryApi(config)
    const saved = await api.settings.update({ demoRecordsVisible: false })
    expect(saved.demoRecordsVisible).toBe(false)
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/v1/admin/repository/settings'),
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ demoRecordsVisible: false }),
      }),
    )
  })
})

describe('repositoryApi entry metadata + isDemo (ticket #67)', () => {
  it('entries.create forwards metadata and isDemo in the payload', async () => {
    mockFetch({ id: 'entry-1' })
    const api = repositoryApi(config)
    await api.entries.create({
      kind: 'publication',
      title: 'Guide',
      summary: 'Sum',
      isDemo: true,
      metadata: { publisher: 'YTCI', publicationYear: 2026, doi: '10.1234/abc' },
    })
    const call = vi.mocked(fetch).mock.calls[0][1] as RequestInit
    const body = JSON.parse(call.body as string)
    expect(body.isDemo).toBe(true)
    expect(body.metadata).toEqual({ publisher: 'YTCI', publicationYear: 2026, doi: '10.1234/abc' })
  })

  it('entries.update forwards metadata: null for kinds without metadata', async () => {
    mockFetch({ id: 'entry-1' })
    const api = repositoryApi(config)
    await api.entries.update('entry-1', { title: 'Renamed', metadata: null })
    const call = vi.mocked(fetch).mock.calls[0][1] as RequestInit
    const body = JSON.parse(call.body as string)
    expect(body.title).toBe('Renamed')
    expect(body.metadata).toBeNull()
  })
})