import { useEffect, useState } from 'react'

interface ConfirmButtonProps {
  label: string
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void | Promise<void>
  className?: string
  confirmClassName?: string
  disabled?: boolean
  title?: string
}

/**
 * Two-step inline confirm button: the first tap asks "Yakin?", the second runs
 * the action. Avoids stacked browser popups on the cashier dashboard.
 */
export function ConfirmButton({
  label,
  confirmLabel = 'Ya, yakin',
  cancelLabel = 'Batal',
  onConfirm,
  className = 'btn-secondary',
  confirmClassName = 'btn-danger',
  disabled = false,
  title,
}: ConfirmButtonProps) {
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!asking) return
    const timer = window.setTimeout(() => setAsking(false), 5000)
    return () => window.clearTimeout(timer)
  }, [asking])

  if (!asking) {
    return (
      <button
        type="button"
        className={className}
        disabled={disabled || busy}
        title={title}
        onClick={() => setAsking(true)}
      >
        {label}
      </button>
    )
  }

  return (
    <span className="inline-flex items-center gap-1.5">
      <button
        type="button"
        className={confirmClassName}
        disabled={disabled || busy}
        onClick={async () => {
          setBusy(true)
          try {
            await onConfirm()
          } finally {
            setBusy(false)
            setAsking(false)
          }
        }}
      >
        {busy ? 'Memproses...' : confirmLabel}
      </button>
      <button
        type="button"
        className="btn-ghost px-2.5"
        disabled={busy}
        onClick={() => setAsking(false)}
      >
        {cancelLabel}
      </button>
    </span>
  )
}
