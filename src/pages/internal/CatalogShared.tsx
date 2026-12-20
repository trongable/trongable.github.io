import React from 'react'

export interface CatalogPillOption<T extends string> {
  id: T
  label: string
  swatchColor?: string
  title?: string
}

export function CatalogPillSelector<T extends string>({
  options,
  activeId,
  onSelect,
  className = 'flex flex-wrap gap-2',
  buttonPadding = 'px-3 py-1.5 text-xs',
}: {
  options: readonly CatalogPillOption<T>[]
  activeId: string
  onSelect: (id: T) => void
  className?: string
  buttonPadding?: string
}) {
  return (
    <div className={className}>
      {options.map((opt) => {
        const isActive = activeId === opt.id
        return (
          <button
            key={opt.id}
            type="button"
            title={opt.title}
            onClick={() => onSelect(opt.id)}
            className={`${opt.swatchColor ? 'flex items-center gap-2 ' : ''}rounded border ${buttonPadding} font-mono cursor-pointer transition-colors ${
              isActive
                ? 'border-neutral-300 bg-neutral-800 text-neutral-100'
                : 'border-neutral-800 text-neutral-400 hover:border-neutral-600'
            }`}
          >
            {opt.swatchColor && (
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: opt.swatchColor }}
              />
            )}
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

export const CatalogSection: React.FC<{
  id: string
  title: string
  subtitle?: string
  children: React.ReactNode
}> = ({ id, title, subtitle, children }) => (
  <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-10 space-y-4">
    <div>
      <h2
        id={`${id}-heading`}
        className="font-mono text-xs uppercase tracking-wider text-neutral-400"
      >
        {title}
      </h2>
      {subtitle && <p className="text-[11px] text-neutral-500 mt-1">{subtitle}</p>}
    </div>
    {children}
  </section>
)

export const CatalogCard: React.FC<{
  className?: string
  children: React.ReactNode
}> = ({ className = 'space-y-4', children }) => (
  <div className={`rounded-lg border border-neutral-800 bg-[#19191d] p-5 ${className}`}>
    {children}
  </div>
)

export const CatalogSubLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="block font-mono text-[10px] uppercase tracking-wider text-neutral-500">
    {children}
  </span>
)
