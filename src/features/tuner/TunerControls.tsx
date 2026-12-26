import React from 'react'

interface TunerSliderProps {
  label: string
  valueDisplay: string
  min: number | string
  max: number | string
  step: number | string
  value: number
  onChange: (value: number) => void
  ariaLabel?: string
  dataTestId?: string
  containerClassName?: string
  integer?: boolean
  headerClassName?: string
  labelClassName?: string
  valueClassName?: string
  inputClassName?: string
  description?: string
}

/**
 * Reusable range slider primitive for Tuner tabs.
 */
export const TunerSlider: React.FC<TunerSliderProps> = ({
  label,
  valueDisplay,
  min,
  max,
  step,
  value,
  onChange,
  ariaLabel,
  dataTestId,
  containerClassName,
  integer = false,
  headerClassName = 'flex justify-between mb-1 text-[11px]',
  labelClassName = 'opacity-100',
  valueClassName = 'font-semibold',
  inputClassName = 'w-full accent-[var(--theme-primary)] cursor-pointer',
  description,
}) => (
  <div className={containerClassName}>
    <div className={headerClassName}>
      <span className={labelClassName}>{label}</span>
      <span className={valueClassName}>{valueDisplay}</span>
    </div>
    <input
      type="range"
      data-testid={dataTestId}
      aria-label={ariaLabel ?? label}
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(integer ? parseInt(e.target.value, 10) : parseFloat(e.target.value))}
      className={inputClassName}
    />
    {description && <span className="text-[9px] opacity-60 block mt-0.5">{description}</span>}
  </div>
)

export interface TunerSliderDescriptor<K extends string> {
  key: K
  label: string
  ariaLabel?: string
  formatValue: (val: number) => string
}

/**
 * Descriptor-driven list of `TunerSlider` controls backed by a param-bounds map.
 */
export function TunerSliderGroup<
  TParams extends object,
  K extends Extract<keyof TParams, string>,
>({
  sliders,
  params,
  bounds,
  onParamChange,
}: {
  sliders: readonly TunerSliderDescriptor<K>[]
  params: TParams
  bounds: Record<K, { min: number; max: number; step: number }>
  onParamChange: (key: K, val: number) => void
}) {
  return (
    <>
      {sliders.map(({ key, label, ariaLabel, formatValue }) => {
        const val = params[key] as number
        const bound = bounds[key]
        return (
          <TunerSlider
            key={key}
            label={label}
            ariaLabel={ariaLabel}
            labelClassName="opacity-80"
            valueDisplay={formatValue(val)}
            min={bound.min}
            max={bound.max}
            step={bound.step}
            value={val}
            onChange={(v) => onParamChange(key, v)}
          />
        )
      })}
    </>
  )
}

interface TunerCheckboxProps {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  ariaLabel?: string
  className?: string
}

/**
 * Reusable checkbox toggle primitive for Tuner tabs.
 */
export const TunerCheckbox: React.FC<TunerCheckboxProps> = ({
  label,
  checked,
  onChange,
  ariaLabel,
  className = 'flex items-center gap-2 cursor-pointer pt-1',
}) => (
  <label className={className}>
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="accent-[var(--theme-primary)]"
      aria-label={ariaLabel ?? label}
    />
    <span>{label}</span>
  </label>
)

interface StyleOption<T extends string> {
  id: T
  label: string
  title?: string
  testId?: string
  ariaLabel?: string
}

interface TunerStyleGridProps<T extends string> {
  label?: string
  options: readonly StyleOption<T>[]
  activeValue: T
  onSelect: (value: T) => void
  columns?: 2 | 3 | 4
  gridClassName?: string
  buttonClassName?: string
  activeClassName?: string
  inactiveClassName?: string
}

/**
 * Reusable segmented style selector grid (2, 3, or 4 columns).
 */
export function TunerStyleGrid<T extends string>({
  label,
  options,
  activeValue,
  onSelect,
  columns = 4,
  gridClassName,
  buttonClassName = 'px-1 py-1 text-[10px] rounded transition-colors cursor-pointer text-center truncate',
  activeClassName = 'bg-[var(--theme-primary)] text-[#1c1b22] font-semibold',
  inactiveClassName = 'border border-[var(--theme-primary)]/30 opacity-70 hover:opacity-100 hover:border-[var(--theme-primary)]',
}: TunerStyleGridProps<T>) {
  const defaultGridClass =
    columns === 2 ? 'grid-cols-2' : columns === 3 ? 'grid-cols-3' : 'grid-cols-4'
  return (
    <div>
      {label && (
        <span className="block text-[10px] uppercase tracking-wider opacity-70 mb-1">{label}</span>
      )}
      <div className={gridClassName ?? `grid ${defaultGridClass} gap-1`}>
        {options.map((st) => (
          <button
            key={st.id}
            type="button"
            data-testid={st.testId}
            title={st.title}
            aria-label={st.ariaLabel}
            onClick={() => onSelect(st.id)}
            className={`${buttonClassName} ${
              activeValue === st.id ? activeClassName : inactiveClassName
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>
    </div>
  )
}
