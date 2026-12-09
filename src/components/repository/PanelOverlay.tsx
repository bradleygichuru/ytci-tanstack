import type { ReactNode } from 'react'
import { X } from '@phosphor-icons/react'
import { Button } from '#/components/ui/button'

/**
 * Fixed side-panel overlay used by the create/edit/review child routes
 * (ticket #80). The list route stays mounted underneath, so the dimmed page
 * behind the panel looks exactly like the old in-page overlay did.
 */
export function PanelOverlay({
  kicker,
  title,
  onClose,
  children,
}: {
  kicker: string
  title: string
  onClose: () => void
  children: ReactNode
}) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30">
      <div className="h-full w-full max-w-2xl overflow-y-auto bg-background p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              {kicker}
            </p>
            <h2 className="mt-1 text-xl font-bold">{title}</h2>
          </div>
          <Button size="icon-sm" variant="ghost" onClick={onClose} aria-label="Close panel">
            <X />
          </Button>
        </div>

        {children}
      </div>
    </div>
  )
}