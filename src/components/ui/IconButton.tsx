import type { ReactNode } from 'react'

interface Props {
  label: string
  onClick: () => void
  children: ReactNode
  tone?: 'default' | 'danger'
}

// Square icon button with a touch-friendly size on mobile (40px) and a compact one on desktop.
export default function IconButton({ label, onClick, children, tone = 'default' }: Props) {
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onClick() }}
      aria-label={label}
      title={label}
      className="w-10 h-10 lg:w-8 lg:h-8 shrink-0 flex items-center justify-center rounded-lg transition-colors"
      style={{
        color: tone === 'danger' ? '#f87171' : 'var(--color-text-secondary)',
        background: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
      }}
    >
      {children}
    </button>
  )
}
