import React from 'react'
import {
  GalleryChamberParams,
  GalleryWallGridMode,
  GALLERY_CHAMBER_PARAM_BOUNDS,
} from '@/features/gallery/data/galleryTunerConfig'
import {
  TunerCheckbox,
  TunerSlider,
  TunerSliderDescriptor,
  TunerSliderGroup,
  TunerStyleGrid,
} from '@/features/tuner/TunerControls'

const WALL_GRID_OPTIONS: readonly { id: GalleryWallGridMode; label: string }[] = [
  { id: '5x12', label: '5×12 Sym' },
  { id: '6x12', label: '6×12 Eq' },
]

type PrimaryGallerySliderKey = keyof typeof GALLERY_CHAMBER_PARAM_BOUNDS & keyof GalleryChamberParams

const PRIMARY_GALLERY_SLIDERS: readonly TunerSliderDescriptor<PrimaryGallerySliderKey>[] = [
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
  galleryParams: GalleryChamberParams
  onGalleryParamChange: <K extends keyof GalleryChamberParams>(
    key: K,
    val: GalleryChamberParams[K]
  ) => void
  onResetGalleryParams: () => void
}

/**
 * Gallery Chamber 3D Laboratory parameter controls.
 */
export const TunerGalleryTab: React.FC<TunerGalleryTabProps> = ({
  galleryParams,
  onGalleryParamChange,
  onResetGalleryParams,
}) => {
  return (
    <div data-testid="gallery-chamber-tuner-tab" className="space-y-2.5">
      <TunerSliderGroup
        sliders={PRIMARY_GALLERY_SLIDERS}
        params={galleryParams}
        bounds={GALLERY_CHAMBER_PARAM_BOUNDS}
        onParamChange={(key, v) => onGalleryParamChange(key, v)}
      />

      <TunerCheckbox
        label="Free Spin (360°+)"
        checked={galleryParams.freeSpin}
        onChange={(checked) => onGalleryParamChange('freeSpin', checked)}
      />

      <TunerStyleGrid
        label="Wall Grid"
        options={WALL_GRID_OPTIONS}
        activeValue={galleryParams.wallGridMode}
        onSelect={(mode) => onGalleryParamChange('wallGridMode', mode)}
        columns={2}
      />

      <div className="pt-1 border-t border-[var(--theme-primary)]/15">
        <span className="block text-[10px] uppercase tracking-wider opacity-70 mb-1">Chamber Effects</span>
        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px]">
          {GALLERY_EFFECT_CHECKBOXES.map(({ key, label }) => (
            <TunerCheckbox
              key={key}
              label={label}
              checked={galleryParams[key]}
              onChange={(checked) => onGalleryParamChange(key, checked)}
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <TunerSlider
          label="Max Yaw"
          labelClassName="opacity-80"
          valueDisplay={galleryParams.freeSpin || galleryParams.maxYawDeg >= 180 ? '∞ 360°+' : `±${galleryParams.maxYawDeg}°`}
          min={GALLERY_CHAMBER_PARAM_BOUNDS.maxYawDeg.min}
          max={GALLERY_CHAMBER_PARAM_BOUNDS.maxYawDeg.max}
          step={GALLERY_CHAMBER_PARAM_BOUNDS.maxYawDeg.step}
          value={galleryParams.maxYawDeg}
          onChange={(v) => onGalleryParamChange('maxYawDeg', v)}
        />
        <TunerSlider
          label="Max Pitch"
          labelClassName="opacity-80"
          valueDisplay={`±${galleryParams.maxPitchDeg}°`}
          min={GALLERY_CHAMBER_PARAM_BOUNDS.maxPitchDeg.min}
          max={GALLERY_CHAMBER_PARAM_BOUNDS.maxPitchDeg.max}
          step={GALLERY_CHAMBER_PARAM_BOUNDS.maxPitchDeg.step}
          value={galleryParams.maxPitchDeg}
          onChange={(v) => onGalleryParamChange('maxPitchDeg', v)}
        />
      </div>

      <TunerSlider
        label="Flight Transit Speed"
        labelClassName="opacity-80"
        valueDisplay={`${galleryParams.transitSpeed}`}
        min={GALLERY_CHAMBER_PARAM_BOUNDS.transitSpeed.min}
        max={GALLERY_CHAMBER_PARAM_BOUNDS.transitSpeed.max}
        step={GALLERY_CHAMBER_PARAM_BOUNDS.transitSpeed.step}
        value={galleryParams.transitSpeed}
        onChange={(v) => onGalleryParamChange('transitSpeed', v)}
      />

      <TunerSlider
        label="Synaptic Particles"
        labelClassName="opacity-80"
        valueDisplay={`${galleryParams.particleCount}`}
        min={GALLERY_CHAMBER_PARAM_BOUNDS.particleCount.min}
        max={GALLERY_CHAMBER_PARAM_BOUNDS.particleCount.max}
        step={GALLERY_CHAMBER_PARAM_BOUNDS.particleCount.step}
        value={galleryParams.particleCount}
        onChange={(v) => onGalleryParamChange('particleCount', v)}
        integer
      />

      <button
        type="button"
        onClick={onResetGalleryParams}
        className="w-full mt-3 py-1.5 px-3 rounded border border-[var(--theme-primary)]/40 hover:bg-[var(--theme-primary)] hover:text-[#1c1b22] text-xs font-semibold cursor-pointer transition-all active:scale-[0.98] text-center"
      >
        ↺ Reset Gallery Chamber
      </button>
    </div>
  )
}
