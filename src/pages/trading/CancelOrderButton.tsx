import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'

import { cancelOrder } from '@/lib/order'

export default function CancelOrderButton({
  orderId,
  onCancelled,
}: {
  orderId: string
  onCancelled?: () => void
}) {
  const [error, setError] = useState<string | null>(null)
  const mutation = useMutation({
    mutationFn: () => cancelOrder(orderId),
    onSuccess: () => onCancelled?.(),
    onError: (e) => setError(e.message),
  })
  const pending = mutation.isPending

  function onCancel() {
    setError(null)
    mutation.mutate()
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={onCancel}
        disabled={pending}
        className="rounded-md border border-line px-2 py-1 text-xs text-ink-muted transition hover:border-down/60 hover:text-down disabled:opacity-50"
      >
        {pending ? '취소 중…' : '취소'}
      </button>
      {error && <span className="text-xs text-down">{error}</span>}
    </span>
  )
}
