import React from 'react'
import {
  GalleryChamberParams,
  GalleryWallGridMode,
  GALLERY_CHAMBER_PARAM_BOUNDS,
} from '@/features/gallery/data/galleryTunerConfig'
import { TunerCheckbox, TunerSlider, TunerStyleGrid } from '@/features/tuner/TunerControls'

const WALL_GRID_OPTIONS: readonly { id: GalleryWallGridMode; label: string }[] = [
  { id: '5x12', label: '5×12 Sym' },
  { id: '6x12', label: '6×12 Eq' },
]

interface GallerySliderDescriptor {
  key: keyof typeof GALLERY_CHAMBER_PARAM_BOUNDS & keyof GalleryChamberParams
  label: string
  formatValue: (val: number) => string
}

const PRIMARY_GALLERY_SLIDERS: readonly GallerySliderDescriptor[] = [
  { key: 'sphereRadius', label: 'Sphere Radius', formatValue: (v) => v.toFixed(1) },
  { key: 'thumbnailScale', label: 'Thumbnail Scale', formatValue: (v) => `${v.toFixed(2)}x` },
  { key: 'arcDegrees', label: 'Horizontal Wrap Arc', formatValue: (v) => `${v}°` },
  { key: 'rowSeparation', label: 'Row Separation', formatValue: (v) => v.toFixed(2) },
  { key: 'panSensitivity', label: 'Pan Sensitivity', formatValue: (v) => `${v.toFixed(1)}x` },
  { key: 'dragMultiplier', label: 'Drag Multiplier', formatValue: (v) => `${v.toFixed(1)}x` },
  { key: 'flingInertia', label: 'Fling Inertia', formatValue: (v) => `${v.toFixed(1)}x` },
]

type GalleryEffectKey =
  | 'introCollapse'
  | 'scatterOnSelect'
  | 'centerZoom'
  | 'vignette'
  | 'ambientFloat'
  | 'focusReticles'
  | 'motionBlur'

const GALLERY_EFFECT_CHECKBOXES: readonly { key: GalleryEffectKey; label: string }[] = [
  { key: 'introCollapse', label: 'Intro Collapse' },
  { key: 'scatterOnSelect', label: 'Scatter on Select' },
  { key: 'centerZoom', label: 'Center Gaze Zoom' },
  { key: 'vignette', label: 'Vignette' },
  { key: 'ambientFloat', label: 'Ambient Float' },
  { key: 'focusReticles', label: 'Corner Reticles' },
  { key: 'motionBlur', label: 'Motion Blur' },
]

interface TunerGalleryTabProps {
  videoParams: GalleryChamberParams
  onVideoParamChange: <K extends keyof GalleryChamberParams>(
    key: K,
    val: GalleryChamberParams[K]
  ) => void
  onResetVideoParams: () => void
}

/**
 * Gallery Chamber 3D Laboratory parameter controls.
 */
export const TunerGalleryTab: React.FC<TunerGalleryTabProps> = ({
  videoParams,
  onVideoParamChange,
  onResetVideoParams,
}) => {
  return (
    <div data-testid="gallery-chamber-tuner-tab" className="space-y-2.5">
      {PRIMARY_GALLERY_SLIDERS.map(({ key, label, formatValue }) => {
        const val = videoParams[key] as number
        const bounds = GALLERY_CHAMBER_PARAM_BOUNDS[key]
        return (
          <TunerSlider
            key={key}
            label={label}
            labelClassName="opacity-80"
            valueDisplay={formatValue(val)}
            min={bounds.min}
            max={bounds.max}
            step={bounds.step}
            value={val}
            onChange={(v) => onVideoParamChange(key, v)}
          />
        )
      })}

      <TunerCheckbox
        label="Free Spin (360°+)"
        checked={videoParams.freeSpin}
        onChange={(checked) => onVideoParamChange('freeSpin', checked)}
      />

      <TunerStyleGrid
        label="Wall Grid"
        options={WALL_GRID_OPTIONS}
        activeValue={videoParams.wallGridMode}
        onSelect={(mode) => onVideoParamChange('wallGridMode', mode)}
        columns={2}
      />

      <div className="pt-1 border-t border-[var(--theme-primary)]/15">
        <span className="block text-[10px] uppercase tracking-wider opacity-70 mb-1">Chamber Effects</span>
        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px]">
          {GALLERY_EFFECT_CHECKBOXES.map(({ key, label }) => (
            <TunerCheckbox
              key={key}
              label={label}
              checked={videoParams[key]}
              onChange={(checked) => onVideoParamChange(key, checked)}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <TunerSlider
          label="Max Yaw"
          labelClassName="opacity-80"
          valueDisplay={videoParams.freeSpin || videoParams.maxYawDeg >= 180 ? '∞ 360°+' : `±${videoParams.maxYawDeg}°`}
          min={GALLERY_CHAMBER_PARAM_BOUNDS.maxYawDeg.min}
          max={GALLERY_CHAMBER_PARAM_BOUNDS.maxYawDeg.max}
          step={GALLERY_CHAMBER_PARAM_BOUNDS.maxYawDeg.step}
          value={videoParams.maxYawDeg}
          onChange={(v) => onVideoParamChange('maxYawDeg', v)}
        />
        <TunerSlider
          label="Max Pitch"
          labelClassName="opacity-80"
          valueDisplay={`±${videoParams.maxPitchDeg}°`}
          min={GALLERY_CHAMBER_PARAM_BOUNDS.maxPitchDeg.min}
          max={GALLERY_CHAMBER_PARAM_BOUNDS.maxPitchDeg.max}
          step={GALLERY_CHAMBER_PARAM_BOUNDS.maxPitchDeg.step}
          value={videoParams.maxPitchDeg}
          onChange={(v) => onVideoParamChange('maxPitchDeg', v)}
        />
      </div>

      <TunerSlider
        label="Flight Transit Speed"
        labelClassName="opacity-80"
        valueDisplay={`${videoParams.transitSpeed}`}
        min={GALLERY_CHAMBER_PARAM_BOUNDS.transitSpeed.min}
        max={GALLERY_CHAMBER_PARAM_BOUNDS.transitSpeed.max}
        step={GALLERY_CHAMBER_PARAM_BOUNDS.transitSpeed.step}
        value={videoParams.transitSpeed}
        onChange={(v) => onVideoParamChange('transitSpeed', v)}
      />

      <TunerSlider
        label="Synaptic Particles"
        labelClassName="opacity-80"
        valueDisplay={`${videoParams.particleCount}`}
        min={GALLERY_CHAMBER_PARAM_BOUNDS.particleCount.min}
        max={GALLERY_CHAMBER_PARAM_BOUNDS.particleCount.max}
        step={GALLERY_CHAMBER_PARAM_BOUNDS.particleCount.step}
        value={videoParams.particleCount}
        onChange={(v) => onVideoParamChange('particleCount', v)}
        integer
      />

      <button
        type="button"
        onClick={onResetVideoParams}
        className="w-full mt-3 py-1.5 px-3 rounded border border-[var(--theme-primary)]/40 hover:bg-[var(--theme-primary)] hover:text-[#1c1b22] text-xs font-semibold cursor-pointer transition-all active:scale-[0.98] text-center"
      >
        ↺ Reset Gallery Chamber
      </button>
    </div>
  )
}
