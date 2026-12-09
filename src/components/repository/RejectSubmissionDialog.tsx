import { Button } from '#/components/ui/button'

/**
 * Rejection-note dialog for the submission review panel, extracted verbatim
 * from the old single-file route (ticket #80).
 */
export function RejectSubmissionDialog({
  open,
  note,
  onNoteChange,
  onClose,
  onConfirm,
  acting,
}: {
  open: boolean
  note: string
  onNoteChange: (note: string) => void
  onClose: () => void
  onConfirm: () => void
  acting: boolean
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-lg border border-border bg-background p-6 shadow-2xl">
        <h2 className="text-lg font-bold">Reject this submission?</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          The note is internal. It helps the team follow up with the submitter.
        </p>
        <textarea
          value={note}
          onChange={(event) => onNoteChange(event.target.value)}
          rows={4}
          className="mt-4 w-full rounded-md border border-input bg-background p-3 text-sm"
          placeholder="Explain what is missing or needs correction…"
        />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={acting}>
            Reject submission
          </Button>
        </div>
      </div>
    </div>
  )
}