import { ArrowSquareOut, EyeSlash, MagnifyingGlass, PencilSimple, Star } from '@phosphor-icons/react'
import { StatusBadge } from '#/components/shared/StatusBadge'
import { Button } from '#/components/ui/button'
import type { RepositoryEntryAdmin } from '#/lib/api/repository'
import { KINDS, STATUSES } from '#/components/repository/constants'
import type { EntriesList, EntriesListMode } from '#/components/repository/use-entries-list'

/**
 * Filters, entries table, and "load more" shared by the /repository/entries
 * and /repository/submissions routes (ticket #80). Row clicks hand off to the
 * route so the editor/review panel can open as a deep-linkable child route.
 *
 * Ticket #68 adds the bulk "Retire demo records" action for the entries mode:
 * it hides every demonstration record via the settings switch and never
 * deletes rows.
 */
export function EntriesListView({
  mode,
  list,
  onOpen,
  onRetireDemo,
  retiringDemo,
}: {
  mode: EntriesListMode
  list: EntriesList
  onOpen: (entry: RepositoryEntryAdmin) => void
  onRetireDemo?: () => void
  retiringDemo?: boolean
}) {
  const { items, loading, hasMore, nextCursor, load } = list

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
            placeholder="Search title, summary, county…"
            className="h-9 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm outline-none focus:border-ring"
          />
        </form>
        {mode !== 'submissions' ? (
          <select
            value={list.statusFilter}
            onChange={(event) => list.setStatusFilter(event.target.value)}
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        ) : null}
        <select
          value={list.kindFilter}
          onChange={(event) => list.setKindFilter(event.target.value)}
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          aria-label="Filter by collection"
        >
          <option value="">All collections</option>
          {KINDS.map((kind) => (
            <option key={kind.value} value={kind.value}>
              {kind.label}
            </option>
          ))}
        </select>
        {mode === 'entries' && onRetireDemo ? (
          <Button
            variant="outline"
            onClick={onRetireDemo}
            disabled={retiringDemo}
            title="Hides every demonstration record on the public site. Nothing is deleted."
          >
            <EyeSlash /> {retiringDemo ? 'Retiring…' : 'Retire demo records'}
          </Button>
        ) : null}
      </div>

      <div className="mt-4 overflow-hidden rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted/50 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-semibold">Entry</th>
              <th className="hidden px-4 py-3 font-semibold md:table-cell">Collection</th>
              <th className="hidden px-4 py-3 font-semibold lg:table-cell">County</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="hidden px-4 py-3 font-semibold sm:table-cell">Source</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading && !items ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                  Loading repository entries…
                </td>
              </tr>
            ) : items && items.length > 0 ? (
              items.map((entry) => (
                <tr key={entry.id} className="align-top hover:bg-muted/30">
                  <td className="max-w-md px-4 py-3">
                    <button type="button" onClick={() => onOpen(entry)} className="text-left">
                      <span className="block font-semibold text-foreground">{entry.title}</span>
                      <span className="mt-0.5 line-clamp-1 block text-xs text-muted-foreground">
                        {entry.summary}
                      </span>
                      {entry.referenceCode ? (
                        <span className="mt-1 block font-mono text-[10px] text-muted-foreground">
                          {entry.referenceCode}
                        </span>
                      ) : null}
                    </button>
                  </td>
                  <td className="hidden px-4 py-3 md:table-cell">
                    <span className="text-xs font-medium">
                      {KINDS.find((kind) => kind.value === entry.kind)?.label ?? entry.kind}
                    </span>
                  </td>
                  <td className="hidden px-4 py-3 text-xs text-muted-foreground lg:table-cell">
                    {entry.county ?? '—'}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={entry.status} />
                    {entry.featured ? (
                      <span className="ml-1 inline-flex items-center gap-1 text-[10px] font-semibold text-amber-600">
                        <Star className="size-3" weight="fill" /> Featured
                      </span>
                    ) : null}
                    {entry.isDemo ? (
                      <span
                        className="ml-1 inline-flex items-center rounded-full border border-[var(--amber)] bg-[var(--amber-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--amber-deep)]"
                        title="Demonstration record"
                      >
                        Demo
                      </span>
                    ) : null}
                  </td>
                  <td className="hidden px-4 py-3 text-xs text-muted-foreground sm:table-cell">
                    {entry.source === 'public' ? 'Public' : 'Admin'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      {mode === 'submissions' ? (
                        <Button size="sm" variant="outline" onClick={() => onOpen(entry)}>
                          Review
                        </Button>
                      ) : (
                        <>
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            aria-label={`Edit ${entry.title}`}
                            onClick={() => onOpen(entry)}
                          >
                            <PencilSimple />
                          </Button>
                          {entry.status === 'published' ? (
                            <Button
                              size="icon-sm"
                              variant="ghost"
                              aria-label={`Open ${entry.title} on the public site`}
                              asChild
                            >
                              <a
                                href={`https://ytci-repository.vercel.app/entry/${entry.slug}`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <ArrowSquareOut />
                              </a>
                            </Button>
                          ) : null}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                  {mode === 'submissions'
                    ? 'No submissions are waiting for review.'
                    : 'No entries match this view.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {hasMore ? (
        <div className="mt-4 flex justify-center">
          <Button variant="outline" onClick={() => void load(nextCursor, true)} disabled={loading}>
            Load more
          </Button>
        </div>
      ) : null}
    </>
  )
}