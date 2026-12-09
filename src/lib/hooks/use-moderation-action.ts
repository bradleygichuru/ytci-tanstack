import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'

export interface ModerationActionConfig {
  apiCall: () => Promise<unknown>
  onOptimistic?: () => void
  onRollback?: () => void
  successMsg: string
}

export function useModerationAction() {
  const [pendingIds, setPendingIds] = useState<Record<string, boolean>>({})
  const [revertedCardId, setRevertedCardId] = useState<string | null>(null)
  const revertTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({})
  const completed = useRef<Record<string, boolean>>({})

  const execute = useCallback((id: string | null, config: ModerationActionConfig) => {
    if (!id) return
    if (pendingIds[id]) return
    // Capture the narrowed id: nested closures do not inherit parameter narrowing.
    const targetId: string = id

    completed.current[targetId] = false
    setPendingIds(prev => ({ ...prev, [targetId]: true }))
    config.onOptimistic?.()

    function handleError(error: unknown) {
      if (completed.current[targetId]) return
      completed.current[targetId] = true
      const msg = extractErrorMessage(error)
      config.onRollback?.()
      setRevertedCardId(targetId)
      if (revertTimers.current[targetId]) clearTimeout(revertTimers.current[targetId])
      revertTimers.current[targetId] = setTimeout(() => setRevertedCardId(null), 800)
      toast.error(msg, {
        action: msg === 'Request timed out. Please try again.'
          ? { label: 'Retry', onClick: () => execute(targetId, config) }
          : undefined,
        duration: 5000,
      })
    }

    const timeoutId = setTimeout(() => {
      if (completed.current[targetId]) return
      toast.warning('Request is taking longer than expected. It may still succeed.', {
        duration: 5000,
      })
    }, 15000)

    config.apiCall()
      .then(() => {
        if (completed.current[targetId]) return
        completed.current[targetId] = true
        clearTimeout(timeoutId)
        toast.success(config.successMsg)
      })
      .catch(handleError)
      .finally(() => {
        clearTimeout(timeoutId)
        setPendingIds(prev => {
          const n = { ...prev }
          delete n[targetId]
          return n
        })
      })
  }, [pendingIds])

  return { execute, pendingIds, revertedCardId }
}

function extractErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'object' && error !== null) {
    const err = error as Record<string, unknown>
    if (err.error && typeof err.error === 'object') {
      const body = err.error as Record<string, unknown>
      if (typeof body.message === 'string') return body.message
    }
    if (typeof err.message === 'string') return err.message
  }
  return 'An unexpected error occurred. Please try again.'
}
