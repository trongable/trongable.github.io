import React from 'react'

export type CyberButtonVariant = 'hud' | 'outline' | 'solid'
export type CyberButtonSize = 'xs' | 'sm' | 'md'

export interface CyberButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: CyberButtonVariant
  size?: CyberButtonSize
}

const VARIANT_CLASSES: Record<CyberButtonVariant, string> = {
  hud: 'border border-[var(--theme-primary)]/30 bg-[#14131a]/80 hover:bg-[var(--theme-primary)]/15 hover:border-[var(--theme-highlight)] text-[var(--theme-primary)] hover:text-[var(--theme-highlight)] backdrop-blur-md transition-colors',
  outline:
    'border border-[var(--theme-primary)]/35 hover:bg-[var(--theme-primary)]/15 hover:border-[var(--theme-primary)] text-[var(--theme-primary)] transition-colors',
  solid:
    'border border-transparent bg-[var(--theme-primary)] text-[#1c1b22] font-semibold hover:opacity-90 transition-opacity',
}

const SIZE_CLASSES: Record<CyberButtonSize, string> = {
  xs: 'h-7 px-2 text-[10px] leading-none lowercase',
  sm: 'h-8 px-2.5 text-[11px] leading-none lowercase',
  md: 'h-9 px-3.5 text-xs leading-none lowercase',
}

/**
 * Shared cyber/HUD button primitive used across overlays, panels, and the UI catalog.
 */
export const CyberButton: React.FC<CyberButtonProps> = ({
  variant = 'hud',
  size = 'sm',
  type = 'button',
  className = '',
  children,
  ...props
}) => (
  <button
    type={type}
    className={`inline-flex items-center justify-center rounded font-mono cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`.trim()}
    {...props}
  >
    {children}
  </button>
)
