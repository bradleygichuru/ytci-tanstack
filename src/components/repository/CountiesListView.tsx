import { MagnifyingGlass, PencilSimple } from '@phosphor-icons/react'
import { StatusBadge } from '#/components/shared/StatusBadge'
import { Button } from '#/components/ui/button'
import type { CountiesList } from '#/components/repository/use-counties-list'

/**
 * County profiles table for /repository/counties (ticket #67). Shows all 47
 * Kenyan counties with their profile status, demonstration flag and published
 * entry count. Row clicks hand off to the route so the editor opens as a
 * deep-linkable child overlay, exactly like the entries list.
 */
export function CountiesListView({
  list,
  onOpen,
}: {
  list: CountiesList
  onOpen: (gid: number) => void
}) {
  const { filtered, loading } = list

  return (
    <>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <form
          className="relative min-w-0 flex-1"
          onSubmit={(event) => {
            event.preventDefault()
            list.submitSearch()
          }}
        >
          <MagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={list.search}
            onChange={(event) => list.setSearch(event.target.value)}
            placeholder="Search counties…"
            aria-label="Search counties"
            className="h-9 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm outline-none focus:border-ring"
          />
        </form>
      </div>

      <div className="mt-4 overflow-hidden rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted/50 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-semibold">County</th>
              <th className="px-4 py-3 font-semibold">Profile</th>
              <th className="hidden px-4 py-3 font-semibold sm:table-cell">Demo</th>
              <th className="hidden px-4 py-3 font-semibold md:table-cell">Published entries</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading && !filtered.length ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-muted-foreground">
                  Loading county profiles…
                </td>
              </tr>
            ) : filtered.length > 0 ? (
              filtered.map((county) => (
                <tr key={county.gid} className="align-top hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => onOpen(county.gid)}
                      className="text-left font-semibold text-foreground"
                    >
                      {county.name}
                    </button>
                    {county.slug ? (
                      <span className="mt-0.5 block font-mono text-[10px] text-muted-foreground">
                        {county.slug}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    {county.hasProfile ? (
                      <StatusBadge status={county.status} />
                    ) : (
                      <span className="text-xs text-muted-foreground">No profile yet</span>
                    )}
                  </td>
                  <td className="hidden px-4 py-3 sm:table-cell">
                    {county.isDemo ? (
                      <span className="inline-flex items-center rounded-full border border-[var(--amber)] bg-[var(--amber-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--amber-deep)]">
                        Demo
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="hidden px-4 py-3 text-xs text-muted-foreground md:table-cell">
                    {county.entryCount}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onOpen(county.gid)}
                        aria-label={`Edit profile for ${county.name}`}
                      >
                        <PencilSimple />
                        {county.hasProfile ? 'Edit' : 'Create'}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-muted-foreground">
                  No counties match this search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  )
}