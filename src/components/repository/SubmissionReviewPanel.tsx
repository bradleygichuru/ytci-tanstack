import { CheckCircle, XCircle } from '@phosphor-icons/react'
import { StatusBadge } from '#/components/shared/StatusBadge'
import { Button } from '#/components/ui/button'
import type { RepositoryEntryAdmin } from '#/lib/api/repository'

/**
 * Submission review body, extracted verbatim from the old single-file route
 * (ticket #80). Rendered inside the PanelOverlay by the
 * /repository/submissions/$id route.
 */
export function SubmissionReviewPanel({
  entry,
  acting,
  onApprove,
  onApprovePublish,
  onReject,
}: {
  entry: RepositoryEntryAdmin
  acting: boolean
  onApprove: () => void
  onApprovePublish: () => void
  onReject: () => void
}) {
  return (
    <div className="mt-5 space-y-6">
      <div className="rounded-lg border border-border p-4">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={entry.status} />
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            {entry.referenceCode ?? 'No reference'}
          </span>
        </div>
        <h3 className="mt-3 text-lg font-bold">{entry.title}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{entry.summary}</p>
        <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
          <Detail label="Collection" value={entry.kind.replaceAll('_', ' ')} />
          <Detail label="County" value={entry.county ?? '—'} />
          <Detail label="Category" value={entry.category ?? '—'} />
          <Detail label="Submitted" value={new Date(entry.createdAt).toLocaleString()} />
        </div>
      </div>

      <div className="rounded-lg border border-amber-300/50 bg-amber-50/50 p-4 dark:bg-amber-950/20">
        <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
          Submitter details
        </p>
        <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          <Detail label="Name" value={entry.authorName ?? '—'} />
          <Detail label="Email" value={entry.authorEmail ?? '—'} />
          <Detail label="Phone" value={entry.authorPhone ?? '—'} />
          <Detail label="Age band" value={entry.authorAgeBand ?? '—'} />
          <Detail label="Organisation" value={entry.authorOrg ?? '—'} />
          <Detail
            label="Consent"
            value={
              entry.consentAt
                ? `${entry.consentVersion ?? '—'} · ${new Date(entry.consentAt).toLocaleDateString()}`
                : 'Not recorded'
            }
          />
        </div>
      </div>

      {entry.coverImage ? (
        <figure>
          <img
            src={entry.coverImage.url}
            alt={entry.coverImage.alt}
            className="w-full rounded-lg object-cover"
          />
          <figcaption className="mt-1 text-xs text-muted-foreground">
            {entry.coverImage.credit ?? entry.coverImage.alt}
          </figcaption>
        </figure>
      ) : null}

      <div className="prose prose-sm max-w-none whitespace-pre-wrap text-sm leading-relaxed text-foreground">
        {entry.bodyMd}
      </div>

      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <Button onClick={onApprovePublish} disabled={acting}>
          <CheckCircle /> Approve & publish
        </Button>
        <Button variant="outline" onClick={onApprove} disabled={acting}>
          Approve only
        </Button>
        <Button variant="destructive" onClick={onReject} disabled={acting}>
          <XCircle /> Reject
        </Button>
      </div>
    </div>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-0.5 break-words font-medium text-foreground">{value}</dd>
    </div>
  )
}