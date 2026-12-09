import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { Archive, CheckCircle, Eye, Star } from '@phosphor-icons/react'
import { cn } from '#/lib/utils'

/**
 * Page chrome shared by the repository Entries, Counties, Submissions, and
 * Settings routes (ticket #80, counties tab in ticket #67): header, stat
 * cards, and the tab navigation. The tabs are real links so every surface is
 * deep-linkable; the visual design is unchanged from the old button tabs.
 */

export type RepositoryTab = 'entries' | 'counties' | 'submissions' | 'settings'

export interface RepositoryStats {
  total: number
  pending: number
  published: number
  featured: number
}

const DEFAULT_STAT_LABELS = {
  total: 'Entries in view',
  pending: 'Awaiting review',
  published: 'Published',
  featured: 'Featured',
}

const TABS: Array<{ key: RepositoryTab; label: string; to: string }> = [
  { key: 'entries', label: 'Entries', to: '/repository/entries' },
  { key: 'counties', label: 'Counties', to: '/repository/counties' },
  { key: 'submissions', label: 'Submissions', to: '/repository/submissions' },
  { key: 'settings', label: 'Settings', to: '/repository/settings' },
]

export function RepositoryShell({
  activeTab,
  stats,
  statLabels,
  actions,
  children,
}: {
  activeTab: RepositoryTab
  stats: RepositoryStats
  statLabels?: Partial<typeof DEFAULT_STAT_LABELS>
  actions?: ReactNode
  children: ReactNode
}) {
  const labels = { ...DEFAULT_STAT_LABELS, ...statLabels }
  return (
    <div className="mx-auto w-full max-w-[1400px] p-6">
      <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            YTCI Digital Repository
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">Repository</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Author entries, review public submissions, and control what appears on the public
            archive.
          </p>
        </div>
        <div className="flex items-center gap-2">{actions}</div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={labels.total} value={stats.total} icon={Archive} />
        <Stat label={labels.pending} value={stats.pending} icon={Eye} />
        <Stat label={labels.published} value={stats.published} icon={CheckCircle} />
        <Stat label={labels.featured} value={stats.featured} icon={Star} />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-1 border-b border-border">
        {TABS.map((item) => (
          <Link
            key={item.key}
            to={item.to}
            aria-current={activeTab === item.key ? 'page' : undefined}
            className={cn(
              'border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors',
              activeTab === item.key
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {item.label}
          </Link>
        ))}
      </div>

      {children}
    </div>
  )
}

function Stat({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: number
  icon: typeof Archive
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
          {label}
        </p>
        <Icon className="size-4 text-muted-foreground" />
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight">{value}</p>
    </div>
  )
}