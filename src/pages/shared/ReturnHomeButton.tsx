import React from 'react'

export interface ReturnHomeButtonProps {
  onClick: () => void
  className?: string
}

const DEFAULT_RETURN_HOME_CLASS =
  'fixed top-6 left-6 z-40 font-mono text-xs tracking-widest lowercase text-[var(--theme-primary)] hover:text-[var(--theme-highlight)] transition-colors cursor-pointer'

/**
 * Shared top-left "← home" return navigation button across non-home pages.
 */
export const ReturnHomeButton: React.FC<ReturnHomeButtonProps> = ({
  onClick,
  className = DEFAULT_RETURN_HOME_CLASS,
}) => (
  <button
    type="button"
    onClick={onClick}
    className={className}
    aria-label="Return home"
  >
    ← home
  </button>
)
